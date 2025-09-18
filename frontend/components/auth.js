// Authentication Manager
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.isAuthenticated = false;
        this.userRole = null;
        this.loginModal = null;
        this.registerModal = null;
        
        this.init();
    }

    init() {
        this.setupModals();
        this.setupEventListeners();
        this.checkAuthStatus();
    }

    setupModals() {
        this.loginModal = document.getElementById('login-modal');
        this.registerModal = document.getElementById('register-modal');
        
        // Setup modal close handlers
        this.setupModalCloseHandlers();
        
        // Setup form submissions
        this.setupFormHandlers();
        
        // Setup modal switching
        this.setupModalSwitching();
    }

    setupModalCloseHandlers() {
        // Close modals when clicking outside
        [this.loginModal, this.registerModal].forEach(modal => {
            if (modal) {
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) {
                        this.hideModal(modal);
                    }
                });
            }
        });

        // Close modals with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideAllModals();
            }
        });
    }

    setupFormHandlers() {
        // Login form
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Register form
        const registerForm = document.getElementById('register-form');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        }
    }

    setupModalSwitching() {
        // Switch to register modal
        const showRegisterBtn = document.getElementById('show-register');
        if (showRegisterBtn) {
            showRegisterBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.hideModal(this.loginModal);
                this.showModal(this.registerModal);
            });
        }

        // Switch to login modal
        const showLoginBtn = document.getElementById('show-login');
        if (showLoginBtn) {
            showLoginBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.hideModal(this.registerModal);
                this.showModal(this.loginModal);
            });
        }
    }

    setupEventListeners() {
        // Logout button
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.logout();
            });
        }

        // User menu toggle
        const userMenuBtn = document.getElementById('user-menu-btn');
        const userDropdown = document.getElementById('user-dropdown');
        
        if (userMenuBtn && userDropdown) {
            userMenuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                userDropdown.classList.toggle('show');
            });

            // Close dropdown when clicking outside
            document.addEventListener('click', () => {
                userDropdown.classList.remove('show');
            });
        }
    }

    async checkAuthStatus() {
        const token = localStorage.getItem('authToken');
        
        if (!token) {
            this.showLoginModal();
            return;
        }

        try {
            window.APIUtils.showLoading(true);
            const response = await window.API.auth.verifyToken();
            
            if (response.valid && response.user) {
                this.setUser(response.user);
                this.updateUI();
            } else {
                this.showLoginModal();
            }
        } catch (error) {
            console.error('Token verification failed:', error);
            this.showLoginModal();
        } finally {
            window.APIUtils.showLoading(false);
        }
    }

    async handleLogin(event) {
        event.preventDefault();
        
        const form = event.target;
        const formData = new FormData(form);
        const email = formData.get('email') || document.getElementById('login-email').value;
        const password = formData.get('password') || document.getElementById('login-password').value;

        // Validate inputs
        if (!email || !password) {
            window.UI.showToast('Por favor, preencha todos os campos', 'error');
            return;
        }

        try {
            window.APIUtils.showLoading(true);
            
            const response = await window.API.auth.login(email, password);
            
            if (response.user) {
                this.setUser(response.user);
                this.hideModal(this.loginModal);
                this.updateUI();
                
                window.UI.showToast(`Bem-vindo, ${response.user.name}!`, 'success');
                
                // Reset form
                form.reset();
            }
        } catch (error) {
            window.APIUtils.handleError(error, 'Erro ao fazer login');
        } finally {
            window.APIUtils.showLoading(false);
        }
    }

    async handleRegister(event) {
        event.preventDefault();
        
        const form = event.target;
        const formData = new FormData(form);
        
        const userData = {
            name: formData.get('name') || document.getElementById('register-name').value,
            email: formData.get('email') || document.getElementById('register-email').value,
            password: formData.get('password') || document.getElementById('register-password').value,
        };
        
        const confirmPassword = formData.get('confirmPassword') || document.getElementById('register-confirm-password').value;

        // Validate inputs
        if (!userData.name || !userData.email || !userData.password || !confirmPassword) {
            window.UI.showToast('Por favor, preencha todos os campos', 'error');
            return;
        }

        if (userData.password !== confirmPassword) {
            window.UI.showToast('As senhas não coincidem', 'error');
            return;
        }

        if (userData.password.length < 6) {
            window.UI.showToast('A senha deve ter pelo menos 6 caracteres', 'error');
            return;
        }

        try {
            window.APIUtils.showLoading(true);
            
            const response = await window.API.auth.register(userData);
            
            window.UI.showToast('Conta criada com sucesso! Faça login para continuar.', 'success');
            
            // Switch to login modal
            this.hideModal(this.registerModal);
            this.showModal(this.loginModal);
            
            // Reset form
            form.reset();
            
        } catch (error) {
            window.APIUtils.handleError(error, 'Erro ao criar conta');
        } finally {
            window.APIUtils.showLoading(false);
        }
    }

    async logout() {
        try {
            window.APIUtils.showLoading(true);
            await window.API.auth.logout();
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            this.clearUser();
            this.showLoginModal();
            window.APIUtils.showLoading(false);
            window.UI.showToast('Logout realizado com sucesso', 'info');
        }
    }

    setUser(user) {
        this.currentUser = user;
        this.isAuthenticated = true;
        this.userRole = user.role;
        
        // Store user data
        localStorage.setItem('currentUser', JSON.stringify(user));
    }

    clearUser() {
        this.currentUser = null;
        this.isAuthenticated = false;
        this.userRole = null;
        
        // Clear stored data
        localStorage.removeItem('currentUser');
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
    }

    updateUI() {
        if (!this.isAuthenticated) {
            this.showLoginModal();
            return;
        }

        // Update user name in header
        const userNameElement = document.getElementById('user-name');
        if (userNameElement && this.currentUser) {
            userNameElement.textContent = this.currentUser.name;
        }

        // Show/hide admin elements
        this.updateAdminElements();
        
        // Hide login modal if shown
        this.hideAllModals();
        
        // Initialize dashboard if not already done
        if (window.Dashboard && typeof window.Dashboard.init === 'function') {
            window.Dashboard.init();
        }
    }

    updateAdminElements() {
        const adminElements = document.querySelectorAll('.admin-only');
        const isAdmin = this.userRole === 'admin';
        
        adminElements.forEach(element => {
            if (isAdmin) {
                element.classList.add('show');
                
                // Handle different display types
                const computedStyle = window.getComputedStyle(element);
                if (computedStyle.display === 'none') {
                    if (element.classList.contains('flex')) {
                        element.style.display = 'flex';
                    } else if (element.classList.contains('grid')) {
                        element.style.display = 'grid';
                    } else {
                        element.style.display = 'block';
                    }
                }
            } else {
                element.classList.remove('show');
                element.style.display = 'none';
            }
        });
    }

    showModal(modal) {
        if (modal) {
            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
            
            // Focus first input
            const firstInput = modal.querySelector('input');
            if (firstInput) {
                setTimeout(() => firstInput.focus(), 100);
            }
        }
    }

    hideModal(modal) {
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = '';
        }
    }

    hideAllModals() {
        this.hideModal(this.loginModal);
        this.hideModal(this.registerModal);
    }

    showLoginModal() {
        this.showModal(this.loginModal);
    }

    showRegisterModal() {
        this.showModal(this.registerModal);
    }

    // Utility methods
    isAdmin() {
        return this.userRole === 'admin';
    }

    getCurrentUser() {
        return this.currentUser;
    }

    getUserId() {
        return this.currentUser ? this.currentUser.id : null;
    }

    getUserRole() {
        return this.userRole;
    }

    requireAuth() {
        if (!this.isAuthenticated) {
            this.showLoginModal();
            return false;
        }
        return true;
    }

    requireAdmin() {
        if (!this.requireAuth()) {
            return false;
        }
        
        if (!this.isAdmin()) {
            window.UI.showToast('Acesso negado. Apenas administradores podem realizar esta ação.', 'error');
            return false;
        }
        
        return true;
    }
}

// Initialize authentication manager
const authManager = new AuthManager();

// Export for global access
window.Auth = authManager;

console.log('Authentication manager initialized');