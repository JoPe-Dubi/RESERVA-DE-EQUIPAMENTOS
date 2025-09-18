/**
 * Reports Component
 * Manages analytics and reporting functionality
 */

class ReportsManager {
    constructor() {
        this.charts = {};
        this.reportData = {};
        this.dateRange = {
            start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
            end: new Date()
        };
        this.init();
    }

    async init() {
        this.bindEvents();
        await this.loadReportData();
        this.initializeDatePickers();
    }

    bindEvents() {
        // Date range controls
        document.getElementById('date-range-start')?.addEventListener('change', (e) => {
            this.dateRange.start = new Date(e.target.value);
            this.loadReportData();
        });

        document.getElementById('date-range-end')?.addEventListener('change', (e) => {
            this.dateRange.end = new Date(e.target.value);
            this.loadReportData();
        });

        // Quick date range buttons
        document.querySelectorAll('.quick-range-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const range = e.target.dataset.range;
                this.setQuickDateRange(range);
            });
        });

        // Export buttons
        document.getElementById('export-pdf')?.addEventListener('click', () => {
            this.exportToPDF();
        });

        document.getElementById('export-excel')?.addEventListener('click', () => {
            this.exportToExcel();
        });

        // Refresh button
        document.getElementById('refresh-reports')?.addEventListener('click', () => {
            this.loadReportData();
        });

        // Chart type toggles
        document.querySelectorAll('.chart-type-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const chartId = e.target.dataset.chart;
                const chartType = e.target.dataset.type;
                this.changeChartType(chartId, chartType);
            });
        });
    }

    initializeDatePickers() {
        const startInput = document.getElementById('date-range-start');
        const endInput = document.getElementById('date-range-end');
        
        if (startInput) {
            startInput.value = this.dateRange.start.toISOString().split('T')[0];
        }
        
        if (endInput) {
            endInput.value = this.dateRange.end.toISOString().split('T')[0];
        }
    }

    setQuickDateRange(range) {
        const now = new Date();
        let start;
        
        switch (range) {
            case '7d':
                start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                break;
            case '30d':
                start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                break;
            case '90d':
                start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
                break;
            case '1y':
                start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
                break;
            default:
                return;
        }
        
        this.dateRange.start = start;
        this.dateRange.end = now;
        
        this.initializeDatePickers();
        this.loadReportData();
    }

    async loadReportData() {
        try {
            window.uiManager.showLoading('Carregando relatórios...');
            
            // Load all report data in parallel
            const [reservationsData, equipmentData, usersData, statisticsData] = await Promise.all([
                this.loadReservationsReport(),
                this.loadEquipmentReport(),
                this.loadUsersReport(),
                this.loadStatistics()
            ]);
            
            this.reportData = {
                reservations: reservationsData,
                equipment: equipmentData,
                users: usersData,
                statistics: statisticsData
            };
            
            this.renderReports();
            
        } catch (error) {
            console.error('Error loading report data:', error);
            window.uiManager.showToast('Erro ao carregar relatórios', 'error');
        } finally {
            window.uiManager.hideLoading();
        }
    }

    async loadReservationsReport() {
        try {
            const params = {
                start_date: this.dateRange.start.toISOString().split('T')[0],
                end_date: this.dateRange.end.toISOString().split('T')[0]
            };
            
            return await window.apiClient.reservationsAPI.getReports(params);
        } catch (error) {
            console.error('Error loading reservations report:', error);
            return { daily: [], by_status: [], by_equipment: [], by_user: [] };
        }
    }

    async loadEquipmentReport() {
        try {
            const params = {
                start_date: this.dateRange.start.toISOString().split('T')[0],
                end_date: this.dateRange.end.toISOString().split('T')[0]
            };
            
            return await window.apiClient.equipmentAPI.getReports(params);
        } catch (error) {
            console.error('Error loading equipment report:', error);
            return { usage: [], by_type: [], availability: [] };
        }
    }

    async loadUsersReport() {
        try {
            return await window.apiClient.usersAPI.getStatistics();
        } catch (error) {
            console.error('Error loading users report:', error);
            return { by_role: [], activity: [], registrations: [] };
        }
    }

    async loadStatistics() {
        try {
            const params = {
                start_date: this.dateRange.start.toISOString().split('T')[0],
                end_date: this.dateRange.end.toISOString().split('T')[0]
            };
            
            return await window.apiClient.get('/reports/statistics', params);
        } catch (error) {
            console.error('Error loading statistics:', error);
            return {
                total_reservations: 0,
                total_equipment: 0,
                total_users: 0,
                utilization_rate: 0,
                popular_equipment: [],
                peak_hours: []
            };
        }
    }

    renderReports() {
        this.renderOverviewStats();
        this.renderReservationsCharts();
        this.renderEquipmentCharts();
        this.renderUsersCharts();
        this.renderTables();
    }

    renderOverviewStats() {
        const stats = this.reportData.statistics;
        
        // Update stat cards
        document.getElementById('total-reservations-stat').textContent = stats.total_reservations || 0;
        document.getElementById('total-equipment-stat').textContent = stats.total_equipment || 0;
        document.getElementById('total-users-stat').textContent = stats.total_users || 0;
        document.getElementById('utilization-rate-stat').textContent = `${(stats.utilization_rate || 0).toFixed(1)}%`;
        
        // Render popular equipment list
        const popularList = document.getElementById('popular-equipment-list');
        if (popularList && stats.popular_equipment) {
            popularList.innerHTML = stats.popular_equipment.slice(0, 5).map((item, index) => `
                <div class="popular-item">
                    <span class="rank">${index + 1}</span>
                    <span class="name">${item.name}</span>
                    <span class="count">${item.reservations} reservas</span>
                </div>
            `).join('');
        }
        
        // Render peak hours
        const peakHoursList = document.getElementById('peak-hours-list');
        if (peakHoursList && stats.peak_hours) {
            peakHoursList.innerHTML = stats.peak_hours.slice(0, 3).map(hour => `
                <div class="peak-hour">
                    <span class="time">${hour.hour}:00</span>
                    <span class="count">${hour.reservations} reservas</span>
                </div>
            `).join('');
        }
    }

    renderReservationsCharts() {
        // Daily reservations chart
        this.renderChart('reservations-daily-chart', {
            type: 'line',
            data: {
                labels: this.reportData.reservations.daily?.map(d => d.date) || [],
                datasets: [{
                    label: 'Reservas por Dia',
                    data: this.reportData.reservations.daily?.map(d => d.count) || [],
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Reservas por Dia'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
        
        // Reservations by status chart
        this.renderChart('reservations-status-chart', {
            type: 'doughnut',
            data: {
                labels: this.reportData.reservations.by_status?.map(s => s.status) || [],
                datasets: [{
                    data: this.reportData.reservations.by_status?.map(s => s.count) || [],
                    backgroundColor: [
                        '#10b981', // confirmed - green
                        '#f59e0b', // pending - yellow
                        '#ef4444', // cancelled - red
                        '#6b7280'  // completed - gray
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Reservas por Status'
                    },
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    renderEquipmentCharts() {
        // Equipment usage chart
        this.renderChart('equipment-usage-chart', {
            type: 'bar',
            data: {
                labels: this.reportData.equipment.usage?.map(e => e.name) || [],
                datasets: [{
                    label: 'Horas de Uso',
                    data: this.reportData.equipment.usage?.map(e => e.hours) || [],
                    backgroundColor: '#8b5cf6'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Uso de Equipamentos (Horas)'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
        
        // Equipment by type chart
        this.renderChart('equipment-type-chart', {
            type: 'pie',
            data: {
                labels: this.reportData.equipment.by_type?.map(t => t.type) || [],
                datasets: [{
                    data: this.reportData.equipment.by_type?.map(t => t.count) || [],
                    backgroundColor: [
                        '#3b82f6',
                        '#10b981',
                        '#f59e0b',
                        '#ef4444',
                        '#8b5cf6',
                        '#06b6d4'
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Equipamentos por Tipo'
                    },
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    renderUsersCharts() {
        // Users by role chart
        this.renderChart('users-role-chart', {
            type: 'doughnut',
            data: {
                labels: this.reportData.users.by_role?.map(r => r.role) || [],
                datasets: [{
                    data: this.reportData.users.by_role?.map(r => r.count) || [],
                    backgroundColor: ['#3b82f6', '#10b981']
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Usuários por Função'
                    },
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
        
        // User registrations over time
        this.renderChart('users-registrations-chart', {
            type: 'line',
            data: {
                labels: this.reportData.users.registrations?.map(r => r.date) || [],
                datasets: [{
                    label: 'Novos Usuários',
                    data: this.reportData.users.registrations?.map(r => r.count) || [],
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Registros de Usuários'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    renderTables() {
        // Top users table
        const topUsersTable = document.getElementById('top-users-table');
        if (topUsersTable && this.reportData.reservations.by_user) {
            topUsersTable.innerHTML = window.uiManager.createTable({
                headers: [
                    { key: 'user_name', label: 'Usuário' },
                    { key: 'total_reservations', label: 'Total de Reservas' },
                    { key: 'confirmed_reservations', label: 'Confirmadas' },
                    { key: 'cancelled_reservations', label: 'Canceladas' }
                ],
                data: this.reportData.reservations.by_user.slice(0, 10)
            });
        }
        
        // Equipment availability table
        const availabilityTable = document.getElementById('equipment-availability-table');
        if (availabilityTable && this.reportData.equipment.availability) {
            availabilityTable.innerHTML = window.uiManager.createTable({
                headers: [
                    { key: 'equipment_name', label: 'Equipamento' },
                    { key: 'total_hours', label: 'Horas Totais' },
                    { key: 'reserved_hours', label: 'Horas Reservadas' },
                    { key: 'availability_rate', label: 'Taxa de Disponibilidade' }
                ],
                data: this.reportData.equipment.availability.map(item => ({
                    ...item,
                    availability_rate: `${((1 - item.reserved_hours / item.total_hours) * 100).toFixed(1)}%`
                }))
            });
        }
    }

    renderChart(canvasId, config) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        
        // Destroy existing chart if it exists
        if (this.charts[canvasId]) {
            this.charts[canvasId].destroy();
        }
        
        // Create new chart (assuming Chart.js is loaded)
        if (typeof Chart !== 'undefined') {
            this.charts[canvasId] = new Chart(canvas, config);
        } else {
            // Fallback if Chart.js is not available
            canvas.parentElement.innerHTML = `
                <div class="chart-placeholder">
                    <i class="fas fa-chart-bar"></i>
                    <p>Gráfico não disponível</p>
                    <small>Chart.js não foi carregado</small>
                </div>
            `;
        }
    }

    changeChartType(chartId, newType) {
        if (this.charts[chartId]) {
            this.charts[chartId].config.type = newType;
            this.charts[chartId].update();
        }
    }

    async exportToPDF() {
        try {
            window.uiManager.showLoading('Gerando PDF...');
            
            // Create PDF content
            const content = this.generatePDFContent();
            
            // Use jsPDF if available
            if (typeof jsPDF !== 'undefined') {
                const doc = new jsPDF();
                
                // Add title
                doc.setFontSize(20);
                doc.text('Relatório de Sistema', 20, 30);
                
                // Add date range
                doc.setFontSize(12);
                doc.text(`Período: ${this.formatDate(this.dateRange.start)} - ${this.formatDate(this.dateRange.end)}`, 20, 45);
                
                // Add content
                let yPosition = 60;
                content.forEach(section => {
                    doc.setFontSize(14);
                    doc.text(section.title, 20, yPosition);
                    yPosition += 10;
                    
                    doc.setFontSize(10);
                    section.content.forEach(line => {
                        doc.text(line, 25, yPosition);
                        yPosition += 7;
                    });
                    
                    yPosition += 10;
                });
                
                // Save PDF
                doc.save(`relatorio_${new Date().toISOString().split('T')[0]}.pdf`);
                
            } else {
                // Fallback: open print dialog
                window.print();
            }
            
            window.uiManager.showToast('PDF gerado com sucesso!', 'success');
            
        } catch (error) {
            console.error('Error exporting PDF:', error);
            window.uiManager.showToast('Erro ao gerar PDF', 'error');
        } finally {
            window.uiManager.hideLoading();
        }
    }

    async exportToExcel() {
        try {
            window.uiManager.showLoading('Gerando Excel...');
            
            const data = this.generateExcelData();
            const csvContent = this.convertToCSV(data);
            
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `relatorio_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            window.uiManager.showToast('Excel gerado com sucesso!', 'success');
            
        } catch (error) {
            console.error('Error exporting Excel:', error);
            window.uiManager.showToast('Erro ao gerar Excel', 'error');
        } finally {
            window.uiManager.hideLoading();
        }
    }

    generatePDFContent() {
        const stats = this.reportData.statistics;
        
        return [
            {
                title: 'Estatísticas Gerais',
                content: [
                    `Total de Reservas: ${stats.total_reservations || 0}`,
                    `Total de Equipamentos: ${stats.total_equipment || 0}`,
                    `Total de Usuários: ${stats.total_users || 0}`,
                    `Taxa de Utilização: ${(stats.utilization_rate || 0).toFixed(1)}%`
                ]
            },
            {
                title: 'Equipamentos Mais Populares',
                content: (stats.popular_equipment || []).slice(0, 5).map((item, index) => 
                    `${index + 1}. ${item.name} - ${item.reservations} reservas`
                )
            },
            {
                title: 'Horários de Pico',
                content: (stats.peak_hours || []).slice(0, 3).map(hour => 
                    `${hour.hour}:00 - ${hour.reservations} reservas`
                )
            }
        ];
    }

    generateExcelData() {
        const data = [];
        
        // Add headers
        data.push(['Relatório do Sistema']);
        data.push([`Período: ${this.formatDate(this.dateRange.start)} - ${this.formatDate(this.dateRange.end)}`]);
        data.push([]);
        
        // Add statistics
        data.push(['Estatísticas Gerais']);
        data.push(['Métrica', 'Valor']);
        data.push(['Total de Reservas', this.reportData.statistics.total_reservations || 0]);
        data.push(['Total de Equipamentos', this.reportData.statistics.total_equipment || 0]);
        data.push(['Total de Usuários', this.reportData.statistics.total_users || 0]);
        data.push(['Taxa de Utilização (%)', (this.reportData.statistics.utilization_rate || 0).toFixed(1)]);
        data.push([]);
        
        // Add reservations by status
        if (this.reportData.reservations.by_status) {
            data.push(['Reservas por Status']);
            data.push(['Status', 'Quantidade']);
            this.reportData.reservations.by_status.forEach(item => {
                data.push([item.status, item.count]);
            });
            data.push([]);
        }
        
        // Add top users
        if (this.reportData.reservations.by_user) {
            data.push(['Top Usuários']);
            data.push(['Usuário', 'Total de Reservas', 'Confirmadas', 'Canceladas']);
            this.reportData.reservations.by_user.slice(0, 10).forEach(user => {
                data.push([
                    user.user_name,
                    user.total_reservations,
                    user.confirmed_reservations,
                    user.cancelled_reservations
                ]);
            });
        }
        
        return data;
    }

    convertToCSV(data) {
        return data.map(row => 
            row.map(field => `"${field}"`).join(',')
        ).join('\n');
    }

    formatDate(date) {
        return date.toLocaleDateString('pt-BR');
    }

    // Print current report
    printReport() {
        const printWindow = window.open('', '_blank');
        const printContent = this.generatePrintContent();
        
        printWindow.document.write(`
            <html>
                <head>
                    <title>Relatório do Sistema</title>
                    <style>
                        body { font-family: Arial, sans-serif; margin: 20px; }
                        h1, h2 { color: #333; }
                        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        th { background-color: #f5f5f5; }
                        .stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; }
                        .stat-item { padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
                        @media print { .no-print { display: none; } }
                    </style>
                </head>
                <body>
                    ${printContent}
                </body>
            </html>
        `);
        
        printWindow.document.close();
        printWindow.print();
    }

    generatePrintContent() {
        const stats = this.reportData.statistics;
        
        return `
            <h1>Relatório do Sistema</h1>
            <p><strong>Período:</strong> ${this.formatDate(this.dateRange.start)} - ${this.formatDate(this.dateRange.end)}</p>
            
            <h2>Estatísticas Gerais</h2>
            <div class="stats">
                <div class="stat-item">
                    <h3>Total de Reservas</h3>
                    <p>${stats.total_reservations || 0}</p>
                </div>
                <div class="stat-item">
                    <h3>Total de Equipamentos</h3>
                    <p>${stats.total_equipment || 0}</p>
                </div>
                <div class="stat-item">
                    <h3>Total de Usuários</h3>
                    <p>${stats.total_users || 0}</p>
                </div>
                <div class="stat-item">
                    <h3>Taxa de Utilização</h3>
                    <p>${(stats.utilization_rate || 0).toFixed(1)}%</p>
                </div>
            </div>
            
            ${this.generatePrintTables()}
        `;
    }

    generatePrintTables() {
        let content = '';
        
        // Top users table
        if (this.reportData.reservations.by_user) {
            content += `
                <h2>Top Usuários</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Usuário</th>
                            <th>Total de Reservas</th>
                            <th>Confirmadas</th>
                            <th>Canceladas</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.reportData.reservations.by_user.slice(0, 10).map(user => `
                            <tr>
                                <td>${user.user_name}</td>
                                <td>${user.total_reservations}</td>
                                <td>${user.confirmed_reservations}</td>
                                <td>${user.cancelled_reservations}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        }
        
        // Equipment availability table
        if (this.reportData.equipment.availability) {
            content += `
                <h2>Disponibilidade de Equipamentos</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Equipamento</th>
                            <th>Horas Totais</th>
                            <th>Horas Reservadas</th>
                            <th>Taxa de Disponibilidade</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.reportData.equipment.availability.map(item => `
                            <tr>
                                <td>${item.equipment_name}</td>
                                <td>${item.total_hours}</td>
                                <td>${item.reserved_hours}</td>
                                <td>${((1 - item.reserved_hours / item.total_hours) * 100).toFixed(1)}%</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        }
        
        return content;
    }
}

// Initialize reports manager when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.reportsManager = new ReportsManager();
    });
} else {
    window.reportsManager = new ReportsManager();
}