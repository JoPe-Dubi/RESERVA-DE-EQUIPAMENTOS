/**
 * Equipment Component
 * Manages equipment functionality including CRUD operations and inventory management
 */

class EquipmentManager {
    constructor() {
        this.equipment = [];
        this.filteredEquipment = [];
        this.currentFilters = {
            type: 'all',
            status: 'all',
            location: 'all'
        };
        this.currentPage = 1;
        this.itemsPerPage = 12;
        this.sortBy = 'name';
        this.sortOrder = 'asc';
        this.viewMode = 'grid'; // grid or list
        this.init();
    }

    async init() {
        this.bindEvents();
        await this.loadEquipment();
        await this.loadFilterOptions();
    }

    bindEvents() {
        // New equipment button (admin only)
        document.getElementById('new-equipment-btn')?.addEventListener('click', () => {
            this.showCreateModal();
        });

        // View mode toggle
        document.getElementById('grid-view-btn')?.addEventListener('click', () => {
            this.setViewMode('grid');
        });

        document.getElementById('list-view-btn')?.addEventListener('click', () => {
            this.setViewMode('list');
        });

        // Filter controls
        document.getElementById('type-filter')?.addEventListener('change', (e) => {
            this.currentFilters.type = e.target.value;
            this.applyFilters();
        });

        document.getElementById('status-filter')?.addEventListener('change', (e) => {
            this.currentFilters.status = e.target.value;
            this.applyFilters();
        });

        document.getElementById('location-filter')?.addEventListener('change', (e) => {
            this.currentFilters.location = e.target.value;
            this.applyFilters();
        });

        // Search input
        const searchInput = document.getElementById('equipment-search');
        if (searchInput) {
            searchInput.addEventListener('input', window.uiManager.debounce((e) => {
                this.searchEquipment(e.target.value);
            }, 300));
        }

        // Sort controls
        document.getElementById('sort-select')?.addEventListener('change', (e) => {
            const [sortBy, sortOrder] = e.target.value.split('-');
            this.sortBy = sortBy;
            this.sortOrder = sortOrder;
            this.sortEquipment();
        });

        // Refresh button
        document.getElementById('refresh-equipment')?.addEventListener('click', () => {
            this.refreshEquipment();
        });
        


        // Modal events
        this.bindModalEvents();
    }

    bindModalEvents() {
        // Create equipment modal
        const createForm = document.getElementById('create-equipment-form');
        if (createForm) {
            createForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleCreateEquipment(new FormData(createForm));
            });
        }

        // Edit equipment modal
        const editForm = document.getElementById('edit-equipment-form');
        if (editForm) {
            editForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleEditEquipment(new FormData(editForm));
            });
        }

        // Maintenance modal
        const maintenanceForm = document.getElementById('maintenance-form');
        if (maintenanceForm) {
            maintenanceForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleMaintenanceUpdate(new FormData(maintenanceForm));
            });
        }

        // Numbers input validation
        document.getElementById('equipment-numbers-input')?.addEventListener('input', (e) => {
            this.validateNumbersInput(e.target);
        });
    }

    async loadEquipment() {
        try {
            window.uiManager.showLoading('Carregando equipamentos...');
            
            this.equipment = await window.apiClient.equipmentAPI.getAll();
            
            this.filteredEquipment = [...this.equipment];
            this.sortEquipment();
            this.renderEquipment();
            await this.loadFilterOptions();
            
        } catch (error) {
            console.error('Error loading equipment:', error);
            window.uiManager.showToast('Erro ao carregar equipamentos', 'error');
        } finally {
            window.uiManager.hideLoading();
        }
    }



    async loadFilterOptions() {
        try {
            // Load equipment types
            const types = [...new Set(this.equipment.map(e => e.type))];
            const typeFilter = document.getElementById('type-filter');
            if (typeFilter) {
                typeFilter.innerHTML = `
                    <option value="all">Todos os tipos</option>
                    ${types.map(type => `<option value="${type}">${type}</option>`).join('')}
                `;
            }

            // Load locations
            const locations = [...new Set(this.equipment.map(e => e.location).filter(l => l))];
            const locationFilter = document.getElementById('location-filter');
            if (locationFilter) {
                locationFilter.innerHTML = `
                    <option value="all">Todos os locais</option>
                    ${locations.map(location => `<option value="${location}">${location}</option>`).join('')}
                `;
            }
            
        } catch (error) {
            console.error('Error loading filter options:', error);
        }
    }

    applyFilters() {
        this.filteredEquipment = this.equipment.filter(equipment => {
            // Type filter
            if (this.currentFilters.type !== 'all' && equipment.type !== this.currentFilters.type) {
                return false;
            }

            // Status filter
            if (this.currentFilters.status !== 'all' && equipment.status !== this.currentFilters.status) {
                return false;
            }

            // Location filter
            if (this.currentFilters.location !== 'all' && equipment.location !== this.currentFilters.location) {
                return false;
            }

            return true;
        });

        this.currentPage = 1;
        this.sortEquipment();
        this.renderEquipment();
    }

    searchEquipment(query) {
        if (!query.trim()) {
            this.applyFilters();
            return;
        }

        const searchTerm = query.toLowerCase();
        this.filteredEquipment = this.equipment.filter(equipment => {
            return (
                equipment.name?.toLowerCase().includes(searchTerm) ||
                equipment.type?.toLowerCase().includes(searchTerm) ||
                equipment.description?.toLowerCase().includes(searchTerm) ||
                equipment.location?.toLowerCase().includes(searchTerm) ||
                equipment.brand?.toLowerCase().includes(searchTerm) ||
                equipment.model?.toLowerCase().includes(searchTerm)
            );
        });

        this.currentPage = 1;
        this.renderEquipment();
    }

    sortEquipment() {
        this.filteredEquipment.sort((a, b) => {
            let aValue = a[this.sortBy];
            let bValue = b[this.sortBy];

            // Handle string sorting
            if (typeof aValue === 'string') {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
            }

            // Handle number sorting
            if (this.sortBy === 'quantity' || this.sortBy === 'available_quantity') {
                aValue = parseInt(aValue) || 0;
                bValue = parseInt(bValue) || 0;
            }

            if (this.sortOrder === 'asc') {
                return aValue > bValue ? 1 : -1;
            } else {
                return aValue < bValue ? 1 : -1;
            }
        });

        this.renderEquipment();
    }

    setViewMode(mode) {
        this.viewMode = mode;
        
        // Update button states
        document.getElementById('grid-view-btn')?.classList.toggle('active', mode === 'grid');
        document.getElementById('list-view-btn')?.classList.toggle('active', mode === 'list');
        
        this.renderEquipment();
    }

    renderEquipment() {
        const container = document.getElementById('equipment-list');
        if (!container) return;

        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedEquipment = this.filteredEquipment.slice(startIndex, endIndex);

        if (paginatedEquipment.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-box-open"></i>
                    <h3>Nenhum equipamento encontrado</h3>
                    <p>Não há equipamentos que correspondam aos filtros selecionados.</p>
                    ${window.authManager.isAdmin() ? `
                        <button class="btn btn-primary" onclick="window.equipmentManager.showCreateModal()">
                            <i class="fas fa-plus"></i> Novo Equipamento
                        </button>
                    ` : ''}
                </div>
            `;
            return;
        }

        if (this.viewMode === 'grid') {
            container.innerHTML = `
                <div class="equipment-grid">
                    ${paginatedEquipment.map(equipment => this.createEquipmentCard(equipment)).join('')}
                </div>
            `;
        } else {
            container.innerHTML = window.uiManager.createTable({
                headers: [
                    { key: 'name', label: 'Nome', sortable: true },
                    { key: 'type', label: 'Tipo', sortable: true },
                    { key: 'quantity', label: 'Quantidade', sortable: true },
                    { key: 'available_quantity', label: 'Disponível', sortable: true },
                    { key: 'status', label: 'Status', sortable: true },
                    { key: 'location', label: 'Local', sortable: true },
                    { key: 'actions', label: 'Ações', sortable: false }
                ],
                data: paginatedEquipment.map(equipment => ({
                    ...equipment,
                    status: window.uiManager.createStatusBadge(equipment.status),
                    actions: this.createActionButtons(equipment)
                }))
            });
        }

        this.renderPagination();
    }

    createEquipmentCard(equipment) {
        // Usar disponibilidade real se disponível, senão usar available
        const realAvailable = equipment.real_available !== undefined ? equipment.real_available : equipment.available;
        const borrowedCount = equipment.borrowed_count || 0;
        const availabilityPercentage = equipment.quantity > 0 ? (realAvailable / equipment.quantity) * 100 : 0;
        
        // Determinar status baseado na disponibilidade real
        let statusClass = 'success';
        let statusText = 'Disponível';
        
        if (realAvailable === 0) {
            statusClass = 'danger';
            statusText = 'Indisponível';
        } else if (realAvailable < equipment.quantity * 0.3) {
            statusClass = 'warning';
            statusText = 'Pouco disponível';
        }
        
        return `
            <div class="equipment-card" data-id="${equipment.id}">
                <div class="equipment-image">
                    ${equipment.image_url ? 
                        `<img src="${equipment.image_url}" alt="${equipment.name}" onerror="this.src='/assets/images/equipment-placeholder.svg'">` :
                        `<div class="equipment-placeholder"><i class="fas fa-box"></i></div>`
                    }
                    <div class="equipment-status status-${statusClass}">
                        <span class="status-badge status-${statusClass}">${statusText}</span>
                    </div>
                </div>
                <div class="equipment-info">
                    <h3 class="equipment-name">${equipment.name}</h3>
                    <p class="equipment-type">${equipment.type}</p>
                    <p class="equipment-description">${equipment.description || 'Sem descrição'}</p>
                    
                    <div class="equipment-details">
                        <div class="detail-item">
                            <i class="fas fa-map-marker-alt"></i>
                            <span>${equipment.location || 'Local não informado'}</span>
                        </div>
                        <div class="detail-item">
                            <i class="fas fa-boxes"></i>
                            <span>${realAvailable}/${equipment.quantity} disponível</span>
                        </div>
                        ${borrowedCount > 0 ? `
                            <div class="detail-item">
                                <i class="fas fa-hand-holding"></i>
                                <span>${borrowedCount} emprestado(s)</span>
                            </div>
                        ` : ''}
                        ${equipment.brand ? `
                            <div class="detail-item">
                                <i class="fas fa-tag"></i>
                                <span>${equipment.brand} ${equipment.model || ''}</span>
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="availability-bar">
                        <div class="availability-progress status-${statusClass}" style="width: ${availabilityPercentage}%"></div>
                        <span class="availability-text">${Math.round(availabilityPercentage)}% disponível</span>
                    </div>
                    
                    <div class="equipment-actions">
                        <button class="btn btn-sm btn-outline" onclick="window.equipmentManager.viewEquipment(${equipment.id})" title="Ver detalhes">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="window.reservationsManager.showCreateModal(); window.reservationsManager.selectEquipment(${equipment.id})" title="Reservar">
                            <i class="fas fa-calendar-plus"></i>
                        </button>
                        ${window.authManager.isAdmin() ? `
                            <button class="btn btn-sm btn-outline" onclick="window.equipmentManager.editEquipment(${equipment.id})" title="Editar">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-sm btn-outline btn-warning" onclick="window.equipmentManager.showMaintenanceModal(${equipment.id})" title="Manutenção">
                                <i class="fas fa-wrench"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    createActionButtons(equipment) {
        return `
            <div class="action-buttons">
                <button class="btn btn-sm btn-outline" onclick="window.equipmentManager.viewEquipment(${equipment.id})" title="Ver detalhes">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-primary" onclick="window.reservationsManager.showCreateModal(); window.reservationsManager.selectEquipment(${equipment.id})" title="Reservar">
                    <i class="fas fa-calendar-plus"></i>
                </button>
                ${window.authManager.isAdmin() ? `
                    <button class="btn btn-sm btn-outline" onclick="window.equipmentManager.editEquipment(${equipment.id})" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline btn-warning" onclick="window.equipmentManager.showMaintenanceModal(${equipment.id})" title="Manutenção">
                        <i class="fas fa-wrench"></i>
                    </button>
                    <button class="btn btn-sm btn-outline btn-danger" onclick="window.equipmentManager.deleteEquipment(${equipment.id})" title="Excluir">
                        <i class="fas fa-trash"></i>
                    </button>
                ` : ''}
            </div>
        `;
    }

    renderPagination() {
        const totalPages = Math.ceil(this.filteredEquipment.length / this.itemsPerPage);
        const paginationContainer = document.getElementById('equipment-pagination');
        
        if (paginationContainer && totalPages > 1) {
            paginationContainer.innerHTML = window.uiManager.createPagination({
                currentPage: this.currentPage,
                totalPages,
                onPageChange: (page) => {
                    this.currentPage = page;
                    this.renderEquipment();
                }
            });
        }
    }

    showCreateModal() {
        if (!window.authManager.isAdmin()) {
            window.uiManager.showToast('Acesso negado. Apenas administradores podem criar equipamentos.', 'error');
            return;
        }

        const modal = document.getElementById('create-equipment-modal');
        if (modal) {
            // Reset form
            document.getElementById('create-equipment-form')?.reset();
            window.uiManager.showModal(modal);
        }
    }

    async handleCreateEquipment(formData) {
        try {
            const equipmentData = {
                name: formData.get('name'),
                type: formData.get('type'),
                description: formData.get('description'),
                quantity: parseInt(formData.get('quantity')),
                available_numbers: this.parseNumbers(formData.get('available_numbers')),
                location: formData.get('location'),
                brand: formData.get('brand'),
                model: formData.get('model'),
                specifications: formData.get('specifications'),
                purchase_date: formData.get('purchase_date'),
                warranty_expiry: formData.get('warranty_expiry'),
                image_url: formData.get('image_url')
            };

            await window.apiClient.equipmentAPI.create(equipmentData);
            
            window.uiManager.showToast('Equipamento criado com sucesso!', 'success');
            window.uiManager.hideModal(document.getElementById('create-equipment-modal'));
            
            await this.loadEquipment();
            
        } catch (error) {
            console.error('Error creating equipment:', error);
            window.uiManager.showToast(error.message || 'Erro ao criar equipamento', 'error');
        }
    }

    async editEquipment(id) {
        if (!window.authManager.isAdmin()) {
            window.uiManager.showToast('Acesso negado. Apenas administradores podem editar equipamentos.', 'error');
            return;
        }

        try {
            const equipment = await window.apiClient.equipmentAPI.getById(id);
            
            // Populate edit form
            const form = document.getElementById('edit-equipment-form');
            if (form) {
                form.querySelector('[name="equipment_id"]').value = equipment.id;
                form.querySelector('[name="name"]').value = equipment.name;
                form.querySelector('[name="type"]').value = equipment.type;
                form.querySelector('[name="description"]').value = equipment.description || '';
                form.querySelector('[name="quantity"]').value = equipment.quantity;
                form.querySelector('[name="available_numbers"]').value = equipment.available_numbers?.join(', ') || '';
                form.querySelector('[name="location"]').value = equipment.location || '';
                form.querySelector('[name="brand"]').value = equipment.brand || '';
                form.querySelector('[name="model"]').value = equipment.model || '';
                form.querySelector('[name="specifications"]').value = equipment.specifications || '';
                form.querySelector('[name="purchase_date"]').value = equipment.purchase_date || '';
                form.querySelector('[name="warranty_expiry"]').value = equipment.warranty_expiry || '';
                form.querySelector('[name="image_url"]').value = equipment.image_url || '';
            }
            
            window.uiManager.showModal(document.getElementById('edit-equipment-modal'));
            
        } catch (error) {
            console.error('Error loading equipment for edit:', error);
            window.uiManager.showToast('Erro ao carregar equipamento', 'error');
        }
    }

    async handleEditEquipment(formData) {
        try {
            const equipmentId = parseInt(formData.get('equipment_id'));
            const equipmentData = {
                name: formData.get('name'),
                type: formData.get('type'),
                description: formData.get('description'),
                quantity: parseInt(formData.get('quantity')),
                available_numbers: this.parseNumbers(formData.get('available_numbers')),
                location: formData.get('location'),
                brand: formData.get('brand'),
                model: formData.get('model'),
                specifications: formData.get('specifications'),
                purchase_date: formData.get('purchase_date'),
                warranty_expiry: formData.get('warranty_expiry'),
                image_url: formData.get('image_url')
            };

            await window.apiClient.equipmentAPI.update(equipmentId, equipmentData);
            
            window.uiManager.showToast('Equipamento atualizado com sucesso!', 'success');
            window.uiManager.hideModal(document.getElementById('edit-equipment-modal'));
            
            await this.loadEquipment();
            
        } catch (error) {
            console.error('Error updating equipment:', error);
            window.uiManager.showToast(error.message || 'Erro ao atualizar equipamento', 'error');
        }
    }

    async showMaintenanceModal(id) {
        if (!window.authManager.isAdmin()) {
            window.uiManager.showToast('Acesso negado. Apenas administradores podem gerenciar manutenção.', 'error');
            return;
        }

        try {
            const equipment = await window.apiClient.equipmentAPI.getById(id);
            
            const form = document.getElementById('maintenance-form');
            if (form) {
                form.querySelector('[name="equipment_id"]').value = equipment.id;
                form.querySelector('[name="current_status"]').value = equipment.status;
                
                // Show current equipment info
                const infoDiv = form.querySelector('.equipment-info');
                if (infoDiv) {
                    infoDiv.innerHTML = `
                        <h4>${equipment.name}</h4>
                        <p>Status atual: ${window.uiManager.createStatusBadge(equipment.status)}</p>
                        <p>Disponível: ${equipment.available_quantity}/${equipment.quantity}</p>
                    `;
                }
            }
            
            window.uiManager.showModal(document.getElementById('maintenance-modal'));
            
        } catch (error) {
            console.error('Error loading equipment for maintenance:', error);
            window.uiManager.showToast('Erro ao carregar equipamento', 'error');
        }
    }

    async handleMaintenanceUpdate(formData) {
        try {
            const equipmentId = parseInt(formData.get('equipment_id'));
            const newStatus = formData.get('new_status');
            const unavailableNumbers = this.parseNumbers(formData.get('unavailable_numbers'));
            const notes = formData.get('notes');

            await window.apiClient.equipmentAPI.updateAvailability(equipmentId, {
                status: newStatus,
                unavailable_numbers: unavailableNumbers,
                maintenance_notes: notes
            });
            
            window.uiManager.showToast('Status de manutenção atualizado com sucesso!', 'success');
            window.uiManager.hideModal(document.getElementById('maintenance-modal'));
            
            await this.loadEquipment();
            
        } catch (error) {
            console.error('Error updating maintenance status:', error);
            window.uiManager.showToast(error.message || 'Erro ao atualizar status de manutenção', 'error');
        }
    }

    async deleteEquipment(id) {
        if (!window.authManager.isAdmin()) {
            window.uiManager.showToast('Acesso negado. Apenas administradores podem excluir equipamentos.', 'error');
            return;
        }

        if (await window.uiManager.showConfirmDialog('Tem certeza que deseja excluir este equipamento? Esta ação não pode ser desfeita.')) {
            try {
                await window.apiClient.equipmentAPI.delete(id);
                window.uiManager.showToast('Equipamento excluído com sucesso!', 'success');
                await this.loadEquipment();
            } catch (error) {
                console.error('Error deleting equipment:', error);
                window.uiManager.showToast(error.message || 'Erro ao excluir equipamento', 'error');
            }
        }
    }

    async viewEquipment(id) {
        try {
            const equipment = await window.apiClient.equipmentAPI.getById(id);
            const usage = await window.apiClient.equipmentAPI.getUsageStats(id);
            
            const modal = document.getElementById('view-equipment-modal');
            const content = modal?.querySelector('.modal-body');
            
            if (content) {
                content.innerHTML = `
                    <div class="equipment-details">
                        <div class="equipment-header">
                            ${equipment.image_url ? 
                                `<img src="${equipment.image_url}" alt="${equipment.name}" class="equipment-image-large">` :
                                `<div class="equipment-placeholder-large"><i class="fas fa-box"></i></div>`
                            }
                            <div class="equipment-title">
                                <h2>${equipment.name}</h2>
                                <p class="equipment-type">${equipment.type}</p>
                                ${window.uiManager.createStatusBadge(equipment.status)}
                            </div>
                        </div>
                        
                        <div class="detail-sections">
                            <div class="detail-section">
                                <h3>Informações Básicas</h3>
                                <div class="detail-grid">
                                    <div class="detail-item">
                                        <label>Descrição:</label>
                                        <span>${equipment.description || 'Não informado'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <label>Quantidade Total:</label>
                                        <span>${equipment.quantity}</span>
                                    </div>
                                    <div class="detail-item">
                                        <label>Disponível:</label>
                                        <span>${equipment.available_quantity}</span>
                                    </div>
                                    <div class="detail-item">
                                        <label>Local:</label>
                                        <span>${equipment.location || 'Não informado'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <label>Marca:</label>
                                        <span>${equipment.brand || 'Não informado'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <label>Modelo:</label>
                                        <span>${equipment.model || 'Não informado'}</span>
                                    </div>
                                </div>
                            </div>
                            
                            ${equipment.available_numbers?.length ? `
                                <div class="detail-section">
                                    <h3>Números Disponíveis</h3>
                                    <div class="numbers-grid">
                                        ${equipment.available_numbers.map(num => `<span class="number-badge available">${num}</span>`).join('')}
                                    </div>
                                </div>
                            ` : ''}
                            
                            ${equipment.specifications ? `
                                <div class="detail-section">
                                    <h3>Especificações</h3>
                                    <p>${equipment.specifications}</p>
                                </div>
                            ` : ''}
                            
                            <div class="detail-section">
                                <h3>Informações de Compra</h3>
                                <div class="detail-grid">
                                    <div class="detail-item">
                                        <label>Data de Compra:</label>
                                        <span>${equipment.purchase_date ? window.uiManager.formatDate(equipment.purchase_date) : 'Não informado'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <label>Garantia até:</label>
                                        <span>${equipment.warranty_expiry ? window.uiManager.formatDate(equipment.warranty_expiry) : 'Não informado'}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="detail-section">
                                <h3>Estatísticas de Uso</h3>
                                <div class="stats-grid">
                                    <div class="stat-item">
                                        <div class="stat-value">${usage.total_reservations || 0}</div>
                                        <div class="stat-label">Total de Reservas</div>
                                    </div>
                                    <div class="stat-item">
                                        <div class="stat-value">${usage.active_reservations || 0}</div>
                                        <div class="stat-label">Reservas Ativas</div>
                                    </div>
                                    <div class="stat-item">
                                        <div class="stat-value">${Math.round(usage.utilization_rate || 0)}%</div>
                                        <div class="stat-label">Taxa de Utilização</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            }
            
            window.uiManager.showModal(modal);
            
        } catch (error) {
            console.error('Error loading equipment details:', error);
            window.uiManager.showToast('Erro ao carregar detalhes do equipamento', 'error');
        }
    }

    parseNumbers(numbersString) {
        if (!numbersString) return [];
        
        return numbersString
            .split(',')
            .map(n => n.trim())
            .filter(n => n)
            .map(n => isNaN(n) ? n : parseInt(n));
    }

    validateNumbersInput(input) {
        const value = input.value;
        const numbers = this.parseNumbers(value);
        const quantity = parseInt(document.getElementById('quantity')?.value) || 0;
        
        if (numbers.length > quantity) {
            input.setCustomValidity(`Número de itens (${numbers.length}) não pode ser maior que a quantidade total (${quantity})`);
        } else {
            input.setCustomValidity('');
        }
    }

    selectEquipment(equipmentId) {
        // This method can be called from reservations component
        const equipmentSelect = document.getElementById('equipment-select');
        if (equipmentSelect) {
            equipmentSelect.value = equipmentId;
            equipmentSelect.dispatchEvent(new Event('change'));
        }
    }
}

// Initialize equipment manager when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.equipmentManager = new EquipmentManager();
    });
} else {
    window.equipmentManager = new EquipmentManager();
}