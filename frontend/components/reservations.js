/**
 * Reservations Component
 * Manages reservation functionality including CRUD operations and calendar view
 */

class ReservationsManager {
    constructor() {
        this.reservations = [];
        this.filteredReservations = [];
        this.currentFilters = {
            status: 'all',
            equipment_type: 'all',
            date_range: 'all'
        };
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.sortBy = 'start_time';
        this.sortOrder = 'desc';
        this.init();
    }

    async init() {
        this.bindEvents();
        await this.loadReservations();
        await this.loadEquipmentTypes();
    }

    bindEvents() {
        // New reservation button
        document.getElementById('new-reservation-btn')?.addEventListener('click', () => {
            this.showCreateModal();
        });

        // Filter controls
        document.getElementById('status-filter')?.addEventListener('change', (e) => {
            this.currentFilters.status = e.target.value;
            this.applyFilters();
        });

        document.getElementById('equipment-type-filter')?.addEventListener('change', (e) => {
            this.currentFilters.equipment_type = e.target.value;
            this.applyFilters();
        });

        document.getElementById('date-range-filter')?.addEventListener('change', (e) => {
            this.currentFilters.date_range = e.target.value;
            this.applyFilters();
        });

        // Search input
        const searchInput = document.getElementById('reservation-search');
        if (searchInput) {
            searchInput.addEventListener('input', window.uiManager.debounce((e) => {
                this.searchReservations(e.target.value);
            }, 300));
        }

        // Sort controls
        document.querySelectorAll('.sort-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const sortBy = e.target.dataset.sort;
                if (this.sortBy === sortBy) {
                    this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
                } else {
                    this.sortBy = sortBy;
                    this.sortOrder = 'asc';
                }
                this.sortReservations();
            });
        });

        // Refresh button
        document.getElementById('refresh-reservations')?.addEventListener('click', () => {
            this.loadReservations();
        });

        // Modal events
        this.bindModalEvents();
    }

    bindModalEvents() {
        // Create reservation modal
        const createForm = document.getElementById('create-reservation-form');
        if (createForm) {
            createForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleCreateReservation(new FormData(createForm));
            });
        }

        // Edit reservation modal
        const editForm = document.getElementById('edit-reservation-form');
        if (editForm) {
            editForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleEditReservation(new FormData(editForm));
            });
        }

        // Equipment selection change
        document.getElementById('equipment-select')?.addEventListener('change', (e) => {
            this.updateAvailableNumbers(e.target.value);
        });

        // Date/time change for availability check
        ['start-date', 'start-time', 'end-date', 'end-time'].forEach(id => {
            document.getElementById(id)?.addEventListener('change', () => {
                this.checkAvailability();
            });
        });
    }

    async loadReservations() {
        try {
            window.uiManager.showLoading('Carregando reservas...');
            
            if (window.authManager.isAdmin()) {
                this.reservations = await window.apiClient.reservationsAPI.getAll();
            } else {
                this.reservations = await window.apiClient.reservationsAPI.getUserReservations();
            }
            
            this.filteredReservations = [...this.reservations];
            this.sortReservations();
            this.renderReservations();
            
        } catch (error) {
            console.error('Error loading reservations:', error);
            window.uiManager.showToast('Erro ao carregar reservas', 'error');
        } finally {
            window.uiManager.hideLoading();
        }
    }

    async loadEquipmentTypes() {
        try {
            // Carregar apenas equipamentos disponíveis (não emprestados)
            const equipment = await window.apiClient.equipmentAPI.getAvailable();
            const types = [...new Set(equipment.map(e => e.type))];
            
            const typeFilter = document.getElementById('equipment-type-filter');
            if (typeFilter) {
                typeFilter.innerHTML = `
                    <option value="all">Todos os tipos</option>
                    ${types.map(type => `<option value="${type}">${type}</option>`).join('')}
                `;
            }

            const equipmentSelect = document.getElementById('equipment-select');
            if (equipmentSelect) {
                const groupedEquipment = equipment.reduce((acc, item) => {
                    if (!acc[item.type]) acc[item.type] = [];
                    acc[item.type].push(item);
                    return acc;
                }, {});

                equipmentSelect.innerHTML = `
                    <option value="">Selecione um equipamento</option>
                    ${Object.entries(groupedEquipment).map(([type, items]) => `
                        <optgroup label="${type}">
                            ${items.map(item => `<option value="${item.id}">${item.name} (Disponível: ${item.real_available})</option>`).join('')}
                        </optgroup>
                    `).join('')}
                `;
            }
            
        } catch (error) {
            console.error('Error loading equipment types:', error);
        }
    }

    applyFilters() {
        this.filteredReservations = this.reservations.filter(reservation => {
            // Status filter
            if (this.currentFilters.status !== 'all' && reservation.status !== this.currentFilters.status) {
                return false;
            }

            // Equipment type filter
            if (this.currentFilters.equipment_type !== 'all' && reservation.equipment_type !== this.currentFilters.equipment_type) {
                return false;
            }

            // Date range filter
            if (this.currentFilters.date_range !== 'all') {
                const reservationDate = new Date(reservation.start_time);
                const now = new Date();
                
                switch (this.currentFilters.date_range) {
                    case 'today':
                        if (reservationDate.toDateString() !== now.toDateString()) return false;
                        break;
                    case 'week':
                        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                        if (reservationDate < weekAgo) return false;
                        break;
                    case 'month':
                        const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
                        if (reservationDate < monthAgo) return false;
                        break;
                }
            }

            return true;
        });

        this.currentPage = 1;
        this.sortReservations();
        this.renderReservations();
    }

    searchReservations(query) {
        if (!query.trim()) {
            this.applyFilters();
            return;
        }

        const searchTerm = query.toLowerCase();
        this.filteredReservations = this.reservations.filter(reservation => {
            return (
                reservation.equipment_name?.toLowerCase().includes(searchTerm) ||
                reservation.user_name?.toLowerCase().includes(searchTerm) ||
                reservation.purpose?.toLowerCase().includes(searchTerm) ||
                reservation.location?.toLowerCase().includes(searchTerm)
            );
        });

        this.currentPage = 1;
        this.renderReservations();
    }

    sortReservations() {
        this.filteredReservations.sort((a, b) => {
            let aValue = a[this.sortBy];
            let bValue = b[this.sortBy];

            // Handle date sorting
            if (this.sortBy.includes('time') || this.sortBy.includes('date')) {
                aValue = new Date(aValue);
                bValue = new Date(bValue);
            }

            // Handle string sorting
            if (typeof aValue === 'string') {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
            }

            if (this.sortOrder === 'asc') {
                return aValue > bValue ? 1 : -1;
            } else {
                return aValue < bValue ? 1 : -1;
            }
        });

        this.renderReservations();
    }

    renderReservations() {
        const container = document.getElementById('reservations-list');
        if (!container) return;

        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedReservations = this.filteredReservations.slice(startIndex, endIndex);

        if (paginatedReservations.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-times"></i>
                    <h3>Nenhuma reserva encontrada</h3>
                    <p>Não há reservas que correspondam aos filtros selecionados.</p>
                    <button class="btn btn-primary" onclick="window.reservationsManager.showCreateModal()">
                        <i class="fas fa-plus"></i> Nova Reserva
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = window.uiManager.createTable({
            headers: [
                { key: 'equipment_name', label: 'Equipamento', sortable: true },
                { key: 'user_name', label: 'Usuário', sortable: true },
                { key: 'start_time', label: 'Início', sortable: true },
                { key: 'end_time', label: 'Fim', sortable: true },
                { key: 'status', label: 'Status', sortable: true },
                { key: 'actions', label: 'Ações', sortable: false }
            ],
            data: paginatedReservations.map(reservation => ({
                ...reservation,
                start_time: window.uiManager.formatDateTime(reservation.start_time),
                end_time: window.uiManager.formatDateTime(reservation.end_time),
                status: window.uiManager.createStatusBadge(reservation.status),
                actions: this.createActionButtons(reservation)
            }))
        });

        this.renderPagination();
    }

    createActionButtons(reservation) {
        const canEdit = window.authManager.isAdmin() || reservation.user_id === window.authManager.getCurrentUser()?.id;
        const canCancel = reservation.status === 'pending' || reservation.status === 'confirmed';
        
        return `
            <div class="action-buttons">
                <button class="btn btn-sm btn-outline" onclick="window.reservationsManager.viewReservation(${reservation.id})" title="Ver detalhes">
                    <i class="fas fa-eye"></i>
                </button>
                ${canEdit ? `
                    <button class="btn btn-sm btn-outline" onclick="window.reservationsManager.editReservation(${reservation.id})" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                ` : ''}
                ${canCancel ? `
                    <button class="btn btn-sm btn-outline btn-danger" onclick="window.reservationsManager.cancelReservation(${reservation.id})" title="Cancelar">
                        <i class="fas fa-times"></i>
                    </button>
                ` : ''}
                ${window.authManager.isAdmin() ? `
                    <button class="btn btn-sm btn-outline btn-danger" onclick="window.reservationsManager.deleteReservation(${reservation.id})" title="Excluir">
                        <i class="fas fa-trash"></i>
                    </button>
                ` : ''}
            </div>
        `;
    }

    renderPagination() {
        const totalPages = Math.ceil(this.filteredReservations.length / this.itemsPerPage);
        const paginationContainer = document.getElementById('reservations-pagination');
        
        if (paginationContainer && totalPages > 1) {
            paginationContainer.innerHTML = window.uiManager.createPagination({
                currentPage: this.currentPage,
                totalPages,
                onPageChange: (page) => {
                    this.currentPage = page;
                    this.renderReservations();
                }
            });
        }
    }

    showCreateModal() {
        const modal = document.getElementById('create-reservation-modal');
        if (modal) {
            // Reset form
            document.getElementById('create-reservation-form')?.reset();
            
            // Set default dates
            const now = new Date();
            const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
            
            document.getElementById('start-date').value = tomorrow.toISOString().split('T')[0];
            document.getElementById('end-date').value = tomorrow.toISOString().split('T')[0];
            document.getElementById('start-time').value = '08:00';
            document.getElementById('end-time').value = '10:00';
            
            window.uiManager.showModal(modal);
        }
    }

    async handleCreateReservation(formData) {
        try {
            const reservationData = {
                equipment_id: parseInt(formData.get('equipment_id')),
                equipment_numbers: formData.get('equipment_numbers').split(',').map(n => n.trim()).filter(n => n),
                start_time: `${formData.get('start_date')}T${formData.get('start_time')}:00`,
                end_time: `${formData.get('end_date')}T${formData.get('end_time')}:00`,
                purpose: formData.get('purpose'),
                location: formData.get('location'),
                course: formData.get('course'),
                requester_name: formData.get('requester_name'),
                requester_email: formData.get('requester_email')
            };

            await window.apiClient.reservationsAPI.create(reservationData);
            
            window.uiManager.showToast('Reserva criada com sucesso!', 'success');
            window.uiManager.hideModal(document.getElementById('create-reservation-modal'));
            
            await this.loadReservations();
            
        } catch (error) {
            console.error('Error creating reservation:', error);
            window.uiManager.showToast(error.message || 'Erro ao criar reserva', 'error');
        }
    }

    async editReservation(id) {
        try {
            const reservation = await window.apiClient.reservationsAPI.getById(id);
            
            // Populate edit form
            const form = document.getElementById('edit-reservation-form');
            if (form) {
                form.querySelector('[name="reservation_id"]').value = reservation.id;
                form.querySelector('[name="equipment_id"]').value = reservation.equipment_id;
                form.querySelector('[name="equipment_numbers"]').value = reservation.equipment_numbers.join(', ');
                
                const startDateTime = new Date(reservation.start_time);
                const endDateTime = new Date(reservation.end_time);
                
                form.querySelector('[name="start_date"]').value = startDateTime.toISOString().split('T')[0];
                form.querySelector('[name="start_time"]').value = startDateTime.toTimeString().slice(0, 5);
                form.querySelector('[name="end_date"]').value = endDateTime.toISOString().split('T')[0];
                form.querySelector('[name="end_time"]').value = endDateTime.toTimeString().slice(0, 5);
                
                form.querySelector('[name="purpose"]').value = reservation.purpose || '';
                form.querySelector('[name="location"]').value = reservation.location || '';
                form.querySelector('[name="course"]').value = reservation.course || '';
                form.querySelector('[name="requester_name"]').value = reservation.requester_name || '';
                form.querySelector('[name="requester_email"]').value = reservation.requester_email || '';
            }
            
            window.uiManager.showModal(document.getElementById('edit-reservation-modal'));
            
        } catch (error) {
            console.error('Error loading reservation for edit:', error);
            window.uiManager.showToast('Erro ao carregar reserva', 'error');
        }
    }

    async handleEditReservation(formData) {
        try {
            const reservationId = parseInt(formData.get('reservation_id'));
            const reservationData = {
                equipment_id: parseInt(formData.get('equipment_id')),
                equipment_numbers: formData.get('equipment_numbers').split(',').map(n => n.trim()).filter(n => n),
                start_time: `${formData.get('start_date')}T${formData.get('start_time')}:00`,
                end_time: `${formData.get('end_date')}T${formData.get('end_time')}:00`,
                purpose: formData.get('purpose'),
                location: formData.get('location'),
                course: formData.get('course'),
                requester_name: formData.get('requester_name'),
                requester_email: formData.get('requester_email')
            };

            await window.apiClient.reservationsAPI.update(reservationId, reservationData);
            
            window.uiManager.showToast('Reserva atualizada com sucesso!', 'success');
            window.uiManager.hideModal(document.getElementById('edit-reservation-modal'));
            
            await this.loadReservations();
            
        } catch (error) {
            console.error('Error updating reservation:', error);
            window.uiManager.showToast(error.message || 'Erro ao atualizar reserva', 'error');
        }
    }

    async cancelReservation(id) {
        if (await window.uiManager.showConfirmDialog('Tem certeza que deseja cancelar esta reserva?')) {
            try {
                await window.apiClient.reservationsAPI.updateStatus(id, 'cancelled');
                window.uiManager.showToast('Reserva cancelada com sucesso!', 'success');
                await this.loadReservations();
            } catch (error) {
                console.error('Error cancelling reservation:', error);
                window.uiManager.showToast('Erro ao cancelar reserva', 'error');
            }
        }
    }

    async deleteReservation(id) {
        if (await window.uiManager.showConfirmDialog('Tem certeza que deseja excluir esta reserva? Esta ação não pode ser desfeita.')) {
            try {
                await window.apiClient.reservationsAPI.delete(id);
                window.uiManager.showToast('Reserva excluída com sucesso!', 'success');
                await this.loadReservations();
            } catch (error) {
                console.error('Error deleting reservation:', error);
                window.uiManager.showToast('Erro ao excluir reserva', 'error');
            }
        }
    }

    async viewReservation(id) {
        try {
            const reservation = await window.apiClient.reservationsAPI.getById(id);
            
            const modal = document.getElementById('view-reservation-modal');
            const content = modal?.querySelector('.modal-body');
            
            if (content) {
                content.innerHTML = `
                    <div class="reservation-details">
                        <div class="detail-group">
                            <label>Equipamento:</label>
                            <span>${reservation.equipment_name}</span>
                        </div>
                        <div class="detail-group">
                            <label>Números:</label>
                            <span>${reservation.equipment_numbers.join(', ')}</span>
                        </div>
                        <div class="detail-group">
                            <label>Usuário:</label>
                            <span>${reservation.user_name}</span>
                        </div>
                        <div class="detail-group">
                            <label>Período:</label>
                            <span>${window.uiManager.formatDateTime(reservation.start_time)} - ${window.uiManager.formatDateTime(reservation.end_time)}</span>
                        </div>
                        <div class="detail-group">
                            <label>Status:</label>
                            ${window.uiManager.createStatusBadge(reservation.status)}
                        </div>
                        <div class="detail-group">
                            <label>Finalidade:</label>
                            <span>${reservation.purpose || 'Não informado'}</span>
                        </div>
                        <div class="detail-group">
                            <label>Local:</label>
                            <span>${reservation.location || 'Não informado'}</span>
                        </div>
                        <div class="detail-group">
                            <label>Curso:</label>
                            <span>${reservation.course || 'Não informado'}</span>
                        </div>
                        <div class="detail-group">
                            <label>Solicitante:</label>
                            <span>${reservation.requester_name || 'Não informado'}</span>
                        </div>
                        <div class="detail-group">
                            <label>Email do Solicitante:</label>
                            <span>${reservation.requester_email || 'Não informado'}</span>
                        </div>
                        <div class="detail-group">
                            <label>Criado em:</label>
                            <span>${window.uiManager.formatDateTime(reservation.created_at)}</span>
                        </div>
                    </div>
                `;
            }
            
            window.uiManager.showModal(modal);
            
        } catch (error) {
            console.error('Error loading reservation details:', error);
            window.uiManager.showToast('Erro ao carregar detalhes da reserva', 'error');
        }
    }

    async updateAvailableNumbers(equipmentId) {
        if (!equipmentId) return;
        
        try {
            const equipment = await window.apiClient.equipmentAPI.getById(equipmentId);
            const numbersInput = document.getElementById('equipment-numbers');
            
            if (numbersInput && equipment.available_numbers) {
                numbersInput.placeholder = `Números disponíveis: ${equipment.available_numbers.join(', ')}`;
            }
            
        } catch (error) {
            console.error('Error loading equipment numbers:', error);
        }
    }

    async checkAvailability() {
        const equipmentId = document.getElementById('equipment-select')?.value;
        const startDate = document.getElementById('start-date')?.value;
        const startTime = document.getElementById('start-time')?.value;
        const endDate = document.getElementById('end-date')?.value;
        const endTime = document.getElementById('end-time')?.value;
        const numbers = document.getElementById('equipment-numbers')?.value;
        
        if (!equipmentId || !startDate || !startTime || !endDate || !endTime || !numbers) {
            return;
        }
        
        try {
            const availability = await window.apiClient.reservationsAPI.checkAvailability({
                equipment_id: parseInt(equipmentId),
                equipment_numbers: numbers.split(',').map(n => n.trim()).filter(n => n),
                start_time: `${startDate}T${startTime}:00`,
                end_time: `${endDate}T${endTime}:00`
            });
            
            const indicator = document.getElementById('availability-indicator');
            if (indicator) {
                if (availability.available) {
                    indicator.innerHTML = '<i class="fas fa-check-circle text-success"></i> Disponível';
                    indicator.className = 'availability-indicator available';
                } else {
                    indicator.innerHTML = '<i class="fas fa-times-circle text-danger"></i> Não disponível';
                    indicator.className = 'availability-indicator unavailable';
                }
            }
            
        } catch (error) {
            console.error('Error checking availability:', error);
        }
    }
}

// Initialize reservations manager when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.reservationsManager = new ReservationsManager();
    });
} else {
    window.reservationsManager = new ReservationsManager();
}