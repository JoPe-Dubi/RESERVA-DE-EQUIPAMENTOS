/**
 * Dashboard Component
 * Manages the main dashboard functionality including statistics and quick actions
 */

class DashboardManager {
    constructor() {
        this.stats = {
            totalReservations: 0,
            activeReservations: 0,
            totalEquipment: 0,
            availableEquipment: 0,
            totalUsers: 0,
            pendingReservations: 0
        };
        this.charts = {};
        this.refreshInterval = null;
        this.init();
    }

    async init() {
        this.bindEvents();
        await this.loadDashboardData();
        this.startAutoRefresh();
    }

    bindEvents() {
        // Quick action buttons
        document.getElementById('quick-new-reservation')?.addEventListener('click', () => {
            window.uiManager.showSection('reservations');
            window.reservationsManager.showCreateModal();
        });

        document.getElementById('quick-view-equipment')?.addEventListener('click', () => {
            window.uiManager.showSection('equipment');
        });

        document.getElementById('quick-view-reports')?.addEventListener('click', () => {
            window.uiManager.showSection('reports');
        });

        // Refresh button
        document.getElementById('refresh-dashboard')?.addEventListener('click', () => {
            this.loadDashboardData();
        });
    }

    async loadDashboardData() {
        try {
            window.uiManager.showLoading('Carregando dados do dashboard...');

            // Load statistics
            await Promise.all([
                this.loadReservationStats(),
                this.loadEquipmentStats(),
                this.loadUserStats(),
                this.loadRecentActivity()
            ]);

            this.updateStatsDisplay();
            this.loadCharts();

        } catch (error) {
            console.error('Error loading dashboard data:', error);
            window.uiManager.showToast('Erro ao carregar dados do dashboard', 'error');
        } finally {
            window.uiManager.hideLoading();
        }
    }

    async loadReservationStats() {
        try {
            const reservations = await window.apiClient.reservationsAPI.getAll();
            const now = new Date();
            
            this.stats.totalReservations = reservations.length;
            this.stats.activeReservations = reservations.filter(r => 
                r.status === 'confirmed' && new Date(r.end_time) > now
            ).length;
            this.stats.pendingReservations = reservations.filter(r => 
                r.status === 'pending'
            ).length;

        } catch (error) {
            console.error('Error loading reservation stats:', error);
        }
    }

    async loadEquipmentStats() {
        try {
            const equipment = await window.apiClient.equipmentAPI.getAll();
            
            this.stats.totalEquipment = equipment.length;
            this.stats.availableEquipment = equipment.filter(e => 
                e.status === 'available'
            ).length;

        } catch (error) {
            console.error('Error loading equipment stats:', error);
        }
    }

    async loadUserStats() {
        try {
            if (window.authManager.isAdmin()) {
                const users = await window.apiClient.usersAPI.getAll();
                this.stats.totalUsers = users.length;
            }
        } catch (error) {
            console.error('Error loading user stats:', error);
        }
    }

    async loadRecentActivity() {
        try {
            const activityContainer = document.getElementById('recent-activity');
            if (!activityContainer) return;

            // Get recent reservations
            const reservations = await window.apiClient.reservationsAPI.getAll();
            const recentReservations = reservations
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, 5);

            activityContainer.innerHTML = recentReservations.length > 0 
                ? recentReservations.map(reservation => `
                    <div class="activity-item">
                        <div class="activity-icon">
                            <i class="fas fa-calendar-plus"></i>
                        </div>
                        <div class="activity-content">
                            <div class="activity-title">
                                Nova reserva: ${reservation.equipment_name}
                            </div>
                            <div class="activity-time">
                                ${window.uiManager.formatDateTime(reservation.created_at)}
                            </div>
                        </div>
                        <div class="activity-status">
                            ${window.uiManager.createStatusBadge(reservation.status)}
                        </div>
                    </div>
                `).join('')
                : '<div class="empty-state"><i class="fas fa-inbox"></i><p>Nenhuma atividade recente</p></div>';

        } catch (error) {
            console.error('Error loading recent activity:', error);
        }
    }

    updateStatsDisplay() {
        // Update stat cards
        const statElements = {
            'total-reservations': this.stats.totalReservations,
            'active-reservations': this.stats.activeReservations,
            'total-equipment': this.stats.totalEquipment,
            'available-equipment': this.stats.availableEquipment,
            'total-users': this.stats.totalUsers,
            'pending-reservations': this.stats.pendingReservations
        };

        Object.entries(statElements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
                // Add animation
                element.style.transform = 'scale(1.1)';
                setTimeout(() => {
                    element.style.transform = 'scale(1)';
                }, 200);
            }
        });

        // Update progress bars
        this.updateProgressBars();
    }

    updateProgressBars() {
        // Equipment availability progress
        const equipmentProgress = document.getElementById('equipment-availability-progress');
        if (equipmentProgress && this.stats.totalEquipment > 0) {
            const percentage = (this.stats.availableEquipment / this.stats.totalEquipment) * 100;
            equipmentProgress.style.width = `${percentage}%`;
            equipmentProgress.setAttribute('data-percentage', Math.round(percentage));
        }

        // Reservation status progress
        const reservationProgress = document.getElementById('reservation-status-progress');
        if (reservationProgress && this.stats.totalReservations > 0) {
            const percentage = (this.stats.activeReservations / this.stats.totalReservations) * 100;
            reservationProgress.style.width = `${percentage}%`;
            reservationProgress.setAttribute('data-percentage', Math.round(percentage));
        }
    }

    loadCharts() {
        this.loadReservationChart();
        this.loadEquipmentChart();
    }

    async loadReservationChart() {
        try {
            const chartContainer = document.getElementById('reservations-chart');
            if (!chartContainer) return;

            // Get reservation data for the last 7 days
            const reservations = await window.apiClient.reservationsAPI.getAll();
            const last7Days = Array.from({length: 7}, (_, i) => {
                const date = new Date();
                date.setDate(date.getDate() - i);
                return date.toISOString().split('T')[0];
            }).reverse();

            const chartData = last7Days.map(date => {
                const count = reservations.filter(r => 
                    r.created_at.split('T')[0] === date
                ).length;
                return { date, count };
            });

            // Simple bar chart representation
            const maxCount = Math.max(...chartData.map(d => d.count), 1);
            chartContainer.innerHTML = `
                <div class="chart-bars">
                    ${chartData.map(data => `
                        <div class="chart-bar-container">
                            <div class="chart-bar" style="height: ${(data.count / maxCount) * 100}%" title="${data.count} reservas"></div>
                            <div class="chart-label">${new Date(data.date).toLocaleDateString('pt-BR', {weekday: 'short'})}</div>
                        </div>
                    `).join('')}
                </div>
            `;

        } catch (error) {
            console.error('Error loading reservation chart:', error);
        }
    }

    async loadEquipmentChart() {
        try {
            const chartContainer = document.getElementById('equipment-chart');
            if (!chartContainer) return;

            const equipment = await window.apiClient.equipmentAPI.getAll();
            const typeStats = equipment.reduce((acc, item) => {
                acc[item.type] = (acc[item.type] || 0) + 1;
                return acc;
            }, {});

            const total = Object.values(typeStats).reduce((sum, count) => sum + count, 0);
            
            chartContainer.innerHTML = `
                <div class="pie-chart">
                    ${Object.entries(typeStats).map(([type, count], index) => {
                        const percentage = (count / total) * 100;
                        const color = `hsl(${index * 60}, 70%, 60%)`;
                        return `
                            <div class="pie-segment" style="--percentage: ${percentage}%; --color: ${color};" title="${type}: ${count} itens (${percentage.toFixed(1)}%)"></div>
                        `;
                    }).join('')}
                </div>
                <div class="chart-legend">
                    ${Object.entries(typeStats).map(([type, count], index) => {
                        const color = `hsl(${index * 60}, 70%, 60%)`;
                        return `
                            <div class="legend-item">
                                <div class="legend-color" style="background-color: ${color};"></div>
                                <span>${type} (${count})</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;

        } catch (error) {
            console.error('Error loading equipment chart:', error);
        }
    }

    startAutoRefresh() {
        // Refresh dashboard every 5 minutes
        this.refreshInterval = setInterval(() => {
            this.loadDashboardData();
        }, 5 * 60 * 1000);
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    destroy() {
        this.stopAutoRefresh();
    }
}

// Initialize dashboard manager when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.dashboardManager = new DashboardManager();
    });
} else {
    window.dashboardManager = new DashboardManager();
}