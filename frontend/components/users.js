/**
 * Users Component
 * Manages user functionality including CRUD operations and role management (Admin only)
 */

class UsersManager {
    constructor() {
        this.users = [];
        this.filteredUsers = [];
        this.currentFilters = {
            role: 'all',
            status: 'all'
        };
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.sortBy = 'name';
        this.sortOrder = 'asc';
        this.init();
    }

    async init() {
        // Only initialize if user is admin
        if (!window.authManager.isAdmin()) {
            this.showAccessDenied();
            return;
        }

        this.bindEvents();
        await this.loadUsers();
    }

    showAccessDenied() {
        const container = document.getElementById('users-content');
        if (container) {
            container.innerHTML = `
                <div class="access-denied">
                    <i class="fas fa-lock"></i>
                    <h2>Acesso Negado</h2>
                    <p>Apenas administradores podem acessar o gerenciamento de usuários.</p>
                </div>
            `;
        }
    }

    bindEvents() {
        // New user button
        document.getElementById('new-user-btn')?.addEventListener('click', () => {
            this.showCreateModal();
        });

        // Filter controls
        document.getElementById('role-filter')?.addEventListener('change', (e) => {
            this.currentFilters.role = e.target.value;
            this.applyFilters();
        });

        document.getElementById('status-filter')?.addEventListener('change', (e) => {
            this.currentFilters.status = e.target.value;
            this.applyFilters();
        });

        // Search input
        const searchInput = document.getElementById('user-search');
        if (searchInput) {
            searchInput.addEventListener('input', window.uiManager.debounce((e) => {
                this.searchUsers(e.target.value);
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
                this.sortUsers();
            });
        });

        // Refresh button
        document.getElementById('refresh-users')?.addEventListener('click', () => {
            this.loadUsers();
        });

        // Modal events
        this.bindModalEvents();
    }

    bindModalEvents() {
        // Create user modal
        const createForm = document.getElementById('create-user-form');
        if (createForm) {
            createForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleCreateUser(new FormData(createForm));
            });
        }

        // Edit user modal
        const editForm = document.getElementById('edit-user-form');
        if (editForm) {
            editForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleEditUser(new FormData(editForm));
            });
        }

        // Password validation
        document.getElementById('password')?.addEventListener('input', (e) => {
            this.validatePassword(e.target);
        });

        document.getElementById('confirm-password')?.addEventListener('input', (e) => {
            this.validatePasswordConfirmation(e.target);
        });

        // Email validation
        document.getElementById('email')?.addEventListener('input', (e) => {
            this.validateEmail(e.target);
        });
    }

    async loadUsers() {
        try {
            window.uiManager.showLoading('Carregando usuários...');
            
            this.users = await window.apiClient.usersAPI.getAll();
            this.filteredUsers = [...this.users];
            this.sortUsers();
            this.renderUsers();
            this.updateStats();
            
        } catch (error) {
            console.error('Error loading users:', error);
            window.uiManager.showToast('Erro ao carregar usuários', 'error');
        } finally {
            window.uiManager.hideLoading();
        }
    }

    applyFilters() {
        this.filteredUsers = this.users.filter(user => {
            // Role filter
            if (this.currentFilters.role !== 'all' && user.role !== this.currentFilters.role) {
                return false;
            }

            // Status filter (active/inactive based on last_login)
            if (this.currentFilters.status !== 'all') {
                const isActive = user.last_login && new Date(user.last_login) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
                if (this.currentFilters.status === 'active' && !isActive) return false;
                if (this.currentFilters.status === 'inactive' && isActive) return false;
            }

            return true;
        });

        this.currentPage = 1;
        this.sortUsers();
        this.renderUsers();
    }

    searchUsers(query) {
        if (!query.trim()) {
            this.applyFilters();
            return;
        }

        const searchTerm = query.toLowerCase();
        this.filteredUsers = this.users.filter(user => {
            return (
                user.name?.toLowerCase().includes(searchTerm) ||
                user.email?.toLowerCase().includes(searchTerm) ||
                user.role?.toLowerCase().includes(searchTerm)
            );
        });

        this.currentPage = 1;
        this.renderUsers();
    }

    sortUsers() {
        this.filteredUsers.sort((a, b) => {
            let aValue = a[this.sortBy];
            let bValue = b[this.sortBy];

            // Handle date sorting
            if (this.sortBy.includes('date') || this.sortBy === 'last_login' || this.sortBy === 'created_at') {
                aValue = new Date(aValue || 0);
                bValue = new Date(bValue || 0);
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

        this.renderUsers();
    }

    renderUsers() {
        const container = document.getElementById('users-list');
        if (!container) return;

        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedUsers = this.filteredUsers.slice(startIndex, endIndex);

        if (paginatedUsers.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <h3>Nenhum usuário encontrado</h3>
                    <p>Não há usuários que correspondam aos filtros selecionados.</p>
                    <button class="btn btn-primary" onclick="window.usersManager.showCreateModal()">
                        <i class="fas fa-plus"></i> Novo Usuário
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = window.uiManager.createTable({
            headers: [
                { key: 'name', label: 'Nome', sortable: true },
                { key: 'email', label: 'Email', sortable: true },
                { key: 'role', label: 'Função', sortable: true },
                { key: 'last_login', label: 'Último Acesso', sortable: true },
                { key: 'created_at', label: 'Criado em', sortable: true },
                { key: 'status', label: 'Status', sortable: false },
                { key: 'actions', label: 'Ações', sortable: false }
            ],
            data: paginatedUsers.map(user => ({
                ...user,
                role: this.createRoleBadge(user.role),
                last_login: user.last_login ? window.uiManager.formatDateTime(user.last_login) : 'Nunca',
                created_at: window.uiManager.formatDateTime(user.created_at),
                status: this.createStatusBadge(user),
                actions: this.createActionButtons(user)
            }))
        });

        this.renderPagination();
    }

    createRoleBadge(role) {
        const roleConfig = {
            admin: { class: 'danger', icon: 'crown', label: 'Administrador' },
            user: { class: 'primary', icon: 'user', label: 'Usuário' }
        };
        
        const config = roleConfig[role] || { class: 'secondary', icon: 'question', label: role };
        
        return `<span class="badge badge-${config.class}"><i class="fas fa-${config.icon}"></i> ${config.label}</span>`;
    }

    createStatusBadge(user) {
        const isActive = user.last_login && new Date(user.last_login) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        
        return isActive 
            ? '<span class="badge badge-success"><i class="fas fa-check-circle"></i> Ativo</span>'
            : '<span class="badge badge-secondary"><i class="fas fa-clock"></i> Inativo</span>';
    }

    createActionButtons(user) {
        const currentUser = window.authManager.getCurrentUser();
        const canDelete = user.id !== currentUser?.id; // Can't delete self
        
        return `
            <div class="action-buttons">
                <button class="btn btn-sm btn-outline" onclick="window.usersManager.viewUser(${user.id})" title="Ver detalhes">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-outline" onclick="window.usersManager.editUser(${user.id})" title="Editar">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-outline btn-warning" onclick="window.usersManager.resetPassword(${user.id})" title="Redefinir senha">
                    <i class="fas fa-key"></i>
                </button>
                ${canDelete ? `
                    <button class="btn btn-sm btn-outline btn-danger" onclick="window.usersManager.deleteUser(${user.id})" title="Excluir">
                        <i class="fas fa-trash"></i>
                    </button>
                ` : ''}
            </div>
        `;
    }

    renderPagination() {
        const totalPages = Math.ceil(this.filteredUsers.length / this.itemsPerPage);
        const paginationContainer = document.getElementById('users-pagination');
        
        if (paginationContainer && totalPages > 1) {
            paginationContainer.innerHTML = window.uiManager.createPagination({
                currentPage: this.currentPage,
                totalPages,
                onPageChange: (page) => {
                    this.currentPage = page;
                    this.renderUsers();
                }
            });
        }
    }

    updateStats() {
        const totalUsers = this.users.length;
        const adminUsers = this.users.filter(u => u.role === 'admin').length;
        const activeUsers = this.users.filter(u => 
            u.last_login && new Date(u.last_login) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        ).length;

        // Update stat elements
        document.getElementById('total-users-stat').textContent = totalUsers;
        document.getElementById('admin-users-stat').textContent = adminUsers;
        document.getElementById('active-users-stat').textContent = activeUsers;
        document.getElementById('inactive-users-stat').textContent = totalUsers - activeUsers;
    }

    showCreateModal() {
        const modal = document.getElementById('create-user-modal');
        if (modal) {
            // Reset form
            document.getElementById('create-user-form')?.reset();
            window.uiManager.showModal(modal);
        }
    }

    async handleCreateUser(formData) {
        try {
            const userData = {
                name: formData.get('name'),
                email: formData.get('email'),
                password: formData.get('password'),
                role: formData.get('role')
            };

            // Validate password confirmation
            if (userData.password !== formData.get('confirm_password')) {
                throw new Error('As senhas não coincidem');
            }

            await window.apiClient.usersAPI.create(userData);
            
            window.uiManager.showToast('Usuário criado com sucesso!', 'success');
            window.uiManager.hideModal(document.getElementById('create-user-modal'));
            
            await this.loadUsers();
            
        } catch (error) {
            console.error('Error creating user:', error);
            window.uiManager.showToast(error.message || 'Erro ao criar usuário', 'error');
        }
    }

    async editUser(id) {
        try {
            const user = await window.apiClient.usersAPI.getById(id);
            
            // Populate edit form
            const form = document.getElementById('edit-user-form');
            if (form) {
                form.querySelector('[name="user_id"]').value = user.id;
                form.querySelector('[name="name"]').value = user.name;
                form.querySelector('[name="email"]').value = user.email;
                form.querySelector('[name="role"]').value = user.role;
            }
            
            window.uiManager.showModal(document.getElementById('edit-user-modal'));
            
        } catch (error) {
            console.error('Error loading user for edit:', error);
            window.uiManager.showToast('Erro ao carregar usuário', 'error');
        }
    }

    async handleEditUser(formData) {
        try {
            const userId = parseInt(formData.get('user_id'));
            const userData = {
                name: formData.get('name'),
                email: formData.get('email'),
                role: formData.get('role')
            };

            await window.apiClient.usersAPI.update(userId, userData);
            
            window.uiManager.showToast('Usuário atualizado com sucesso!', 'success');
            window.uiManager.hideModal(document.getElementById('edit-user-modal'));
            
            await this.loadUsers();
            
        } catch (error) {
            console.error('Error updating user:', error);
            window.uiManager.showToast(error.message || 'Erro ao atualizar usuário', 'error');
        }
    }

    async deleteUser(id) {
        const user = this.users.find(u => u.id === id);
        if (!user) return;

        const confirmMessage = `Tem certeza que deseja excluir o usuário "${user.name}"? Esta ação não pode ser desfeita.`;
        
        if (await window.uiManager.showConfirmDialog(confirmMessage)) {
            try {
                await window.apiClient.usersAPI.delete(id);
                window.uiManager.showToast('Usuário excluído com sucesso!', 'success');
                await this.loadUsers();
            } catch (error) {
                console.error('Error deleting user:', error);
                window.uiManager.showToast(error.message || 'Erro ao excluir usuário', 'error');
            }
        }
    }

    async viewUser(id) {
        try {
            const user = await window.apiClient.usersAPI.getById(id);
            
            const modal = document.getElementById('view-user-modal');
            const content = modal?.querySelector('.modal-body');
            
            if (content) {
                content.innerHTML = `
                    <div class="user-details">
                        <div class="user-header">
                            <div class="user-avatar">
                                <i class="fas fa-user-circle"></i>
                            </div>
                            <div class="user-info">
                                <h2>${user.name}</h2>
                                <p class="user-email">${user.email}</p>
                                ${this.createRoleBadge(user.role)}
                                ${this.createStatusBadge(user)}
                            </div>
                        </div>
                        
                        <div class="detail-sections">
                            <div class="detail-section">
                                <h3>Informações da Conta</h3>
                                <div class="detail-grid">
                                    <div class="detail-item">
                                        <label>ID:</label>
                                        <span>${user.id}</span>
                                    </div>
                                    <div class="detail-item">
                                        <label>Criado em:</label>
                                        <span>${window.uiManager.formatDateTime(user.created_at)}</span>
                                    </div>
                                    <div class="detail-item">
                                        <label>Último acesso:</label>
                                        <span>${user.last_login ? window.uiManager.formatDateTime(user.last_login) : 'Nunca'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <label>Atualizado em:</label>
                                        <span>${user.updated_at ? window.uiManager.formatDateTime(user.updated_at) : 'Nunca'}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="detail-section">
                                <h3>Estatísticas de Reservas</h3>
                                <div class="stats-grid">
                                    <div class="stat-item">
                                        <div class="stat-value">${user.total_reservations || 0}</div>
                                        <div class="stat-label">Total de Reservas</div>
                                    </div>
                                    <div class="stat-item">
                                        <div class="stat-value">${user.active_reservations || 0}</div>
                                        <div class="stat-label">Reservas Ativas</div>
                                    </div>
                                    <div class="stat-item">
                                        <div class="stat-value">${user.cancelled_reservations || 0}</div>
                                        <div class="stat-label">Reservas Canceladas</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            }
            
            window.uiManager.showModal(modal);
            
        } catch (error) {
            console.error('Error loading user details:', error);
            window.uiManager.showToast('Erro ao carregar detalhes do usuário', 'error');
        }
    }

    async resetPassword(id) {
        const user = this.users.find(u => u.id === id);
        if (!user) return;

        const confirmMessage = `Tem certeza que deseja redefinir a senha do usuário "${user.name}"? Uma nova senha temporária será gerada.`;
        
        if (await window.uiManager.showConfirmDialog(confirmMessage)) {
            try {
                const result = await window.apiClient.usersAPI.resetPassword(id);
                
                // Show the temporary password to admin
                const modal = document.getElementById('password-reset-modal');
                const content = modal?.querySelector('.modal-body');
                
                if (content) {
                    content.innerHTML = `
                        <div class="password-reset-info">
                            <h3>Senha Redefinida</h3>
                            <p>A senha do usuário <strong>${user.name}</strong> foi redefinida com sucesso.</p>
                            <div class="temp-password">
                                <label>Nova senha temporária:</label>
                                <div class="password-display">
                                    <code id="temp-password">${result.temporary_password}</code>
                                    <button class="btn btn-sm btn-outline" onclick="navigator.clipboard.writeText('${result.temporary_password}')" title="Copiar senha">
                                        <i class="fas fa-copy"></i>
                                    </button>
                                </div>
                            </div>
                            <div class="alert alert-warning">
                                <i class="fas fa-exclamation-triangle"></i>
                                <strong>Importante:</strong> Informe esta senha ao usuário e oriente-o a alterá-la no primeiro acesso.
                            </div>
                        </div>
                    `;
                }
                
                window.uiManager.showModal(modal);
                window.uiManager.showToast('Senha redefinida com sucesso!', 'success');
                
            } catch (error) {
                console.error('Error resetting password:', error);
                window.uiManager.showToast(error.message || 'Erro ao redefinir senha', 'error');
            }
        }
    }

    validateEmail(input) {
        const email = input.value;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (email && !emailRegex.test(email)) {
            input.setCustomValidity('Por favor, insira um email válido');
        } else {
            input.setCustomValidity('');
        }
    }

    validatePassword(input) {
        const password = input.value;
        const minLength = 6;
        
        if (password.length < minLength) {
            input.setCustomValidity(`A senha deve ter pelo menos ${minLength} caracteres`);
        } else {
            input.setCustomValidity('');
        }
        
        // Also validate confirmation if it exists
        const confirmInput = document.getElementById('confirm-password');
        if (confirmInput && confirmInput.value) {
            this.validatePasswordConfirmation(confirmInput);
        }
    }

    validatePasswordConfirmation(input) {
        const password = document.getElementById('password')?.value;
        const confirmation = input.value;
        
        if (password !== confirmation) {
            input.setCustomValidity('As senhas não coincidem');
        } else {
            input.setCustomValidity('');
        }
    }

    // Export users data
    async exportUsers() {
        try {
            const csvData = this.convertToCSV(this.users);
            const blob = new Blob([csvData], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `usuarios_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            window.uiManager.showToast('Dados exportados com sucesso!', 'success');
            
        } catch (error) {
            console.error('Error exporting users:', error);
            window.uiManager.showToast('Erro ao exportar dados', 'error');
        }
    }

    convertToCSV(data) {
        const headers = ['ID', 'Nome', 'Email', 'Função', 'Criado em', 'Último acesso'];
        const rows = data.map(user => [
            user.id,
            user.name,
            user.email,
            user.role,
            user.created_at,
            user.last_login || 'Nunca'
        ]);
        
        return [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');
    }
}

// Initialize users manager when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.usersManager = new UsersManager();
    });
} else {
    window.usersManager = new UsersManager();
}