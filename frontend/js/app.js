/**
 * Main Application Script
 * Initializes and manages the overall application state
 */

class App {
    constructor() {
        this.currentSection = 'dashboard';
        this.isInitialized = false;
        this.components = {};
        this.init();
    }

    async init() {
        try {
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                await new Promise(resolve => {
                    document.addEventListener('DOMContentLoaded', resolve);
                });
            }

            // Initialize core managers first
            await this.initializeCoreManagers();
            
            // Check authentication status
            await this.checkAuthStatus();
            
            // Initialize UI components
            this.initializeUI();
            
            // Initialize section managers
            await this.initializeSectionManagers();
            
            // Set up global event listeners
            this.setupGlobalEventListeners();
            
            // Show initial section
            this.showSection(this.currentSection);
            
            this.isInitialized = true;
            console.log('Application initialized successfully');
            
        } catch (error) {
            console.error('Error initializing application:', error);
            this.showErrorState('Erro ao inicializar aplicação');
        }
    }

    async initializeCoreManagers() {
        // Initialize API client
        if (typeof ApiClient !== 'undefined') {
            window.apiClient = new ApiClient();
        } else {
            throw new Error('ApiClient not found');
        }

        // Initialize UI manager
        if (typeof UIManager !== 'undefined') {
            window.uiManager = new UIManager();
        } else {
            throw new Error('UIManager not found');
        }

        // Initialize Auth manager
        if (typeof AuthManager !== 'undefined') {
            window.authManager = new AuthManager();
        } else {
            throw new Error('AuthManager not found');
        }
    }

    async checkAuthStatus() {
        const isAuthenticated = await window.authManager.checkAuthStatus();
        
        if (!isAuthenticated) {
            this.showLoginScreen();
            return false;
        }
        
        return true;
    }

    initializeUI() {
        // Set up theme
        window.uiManager.initializeTheme();
        
        // Set up navigation
        this.setupNavigation();
        
        // Set up mobile menu
        this.setupMobileMenu();
        
        // Set up keyboard shortcuts
        this.setupKeyboardShortcuts();
        
        // Set up window resize handler
        window.addEventListener('resize', () => {
            window.uiManager.handleResize();
        });
    }

    async initializeSectionManagers() {
        // Initialize Dashboard Manager
        if (typeof DashboardManager !== 'undefined') {
            this.components.dashboard = new DashboardManager();
        }

        // Initialize Reservations Manager
        if (typeof ReservationsManager !== 'undefined') {
            this.components.reservations = new ReservationsManager();
        }

        // Initialize Equipment Manager
        if (typeof EquipmentManager !== 'undefined') {
            this.components.equipment = new EquipmentManager();
        }

        // Initialize Users Manager (Admin only)
        if (window.authManager.isAdmin() && typeof UsersManager !== 'undefined') {
            this.components.users = new UsersManager();
        }

        // Initialize Reports Manager (Admin only)
        if (window.authManager.isAdmin() && typeof ReportsManager !== 'undefined') {
            this.components.reports = new ReportsManager();
        }
    }

    setupNavigation() {
        // Main navigation links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.dataset.section;
                if (section) {
                    this.showSection(section);
                }
            });
        });

        // Breadcrumb navigation
        document.querySelectorAll('.breadcrumb-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.dataset.section;
                if (section) {
                    this.showSection(section);
                }
            });
        });
    }

    setupMobileMenu() {
        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        const sidebar = document.querySelector('.sidebar');
        const overlay = document.querySelector('.mobile-overlay');

        if (mobileMenuBtn && sidebar) {
            mobileMenuBtn.addEventListener('click', () => {
                sidebar.classList.toggle('active');
                if (overlay) {
                    overlay.classList.toggle('active');
                }
            });
        }

        if (overlay) {
            overlay.addEventListener('click', () => {
                sidebar?.classList.remove('active');
                overlay.classList.remove('active');
            });
        }
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Only handle shortcuts when not in input fields
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }

            // Ctrl/Cmd + key shortcuts
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case '1':
                        e.preventDefault();
                        this.showSection('dashboard');
                        break;
                    case '2':
                        e.preventDefault();
                        this.showSection('reservations');
                        break;
                    case '3':
                        e.preventDefault();
                        this.showSection('equipment');
                        break;
                    case '4':
                        if (window.authManager.isAdmin()) {
                            e.preventDefault();
                            this.showSection('users');
                        }
                        break;
                    case '5':
                        if (window.authManager.isAdmin()) {
                            e.preventDefault();
                            this.showSection('reports');
                        }
                        break;
                    case 'k':
                        e.preventDefault();
                        this.showSearchModal();
                        break;
                }
            }

            // Escape key
            if (e.key === 'Escape') {
                window.uiManager.closeAllModals();
            }
        });
    }

    setupGlobalEventListeners() {
        // Handle authentication state changes
        document.addEventListener('authStateChanged', (e) => {
            if (e.detail.isAuthenticated) {
                this.handleLogin();
            } else {
                this.handleLogout();
            }
        });

        // Handle network status changes
        window.addEventListener('online', () => {
            window.uiManager.showToast('Conexão restaurada', 'success');
            this.refreshCurrentSection();
        });

        window.addEventListener('offline', () => {
            window.uiManager.showToast('Conexão perdida', 'warning');
        });

        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (e) => {
            console.error('Unhandled promise rejection:', e.reason);
            window.uiManager.showToast('Erro inesperado', 'error');
        });

        // Handle global errors
        window.addEventListener('error', (e) => {
            console.error('Global error:', e.error);
            if (!this.isInitialized) {
                this.showErrorState('Erro ao carregar aplicação');
            }
        });
    }

    showSection(sectionName) {
        // Check if user has permission to access section
        if (!this.canAccessSection(sectionName)) {
            window.uiManager.showToast('Acesso negado', 'error');
            return;
        }

        // Hide all sections
        document.querySelectorAll('.main-section').forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(`${sectionName}-section`);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        // Update navigation state
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        const activeNavLink = document.querySelector(`[data-section="${sectionName}"]`);
        if (activeNavLink) {
            activeNavLink.classList.add('active');
        }

        // Update current section
        this.currentSection = sectionName;

        // Update page title
        this.updatePageTitle(sectionName);

        // Update breadcrumb
        this.updateBreadcrumb(sectionName);

        // Trigger section-specific initialization if needed
        this.initializeSection(sectionName);

        // Update URL without page reload
        if (history.pushState) {
            history.pushState({ section: sectionName }, '', `#${sectionName}`);
        }
    }

    canAccessSection(sectionName) {
        // Check if user is authenticated
        if (!window.authManager.isAuthenticated()) {
            return false;
        }

        // Check admin-only sections
        const adminSections = ['users', 'reports'];
        if (adminSections.includes(sectionName) && !window.authManager.isAdmin()) {
            return false;
        }

        return true;
    }

    updatePageTitle(sectionName) {
        const titles = {
            dashboard: 'Dashboard',
            reservations: 'Reservas',
            equipment: 'Equipamentos',
            users: 'Usuários',
            reports: 'Relatórios'
        };

        const title = titles[sectionName] || 'Sistema';
        document.title = `${title} - Sistema de Reservas`;
    }

    updateBreadcrumb(sectionName) {
        const breadcrumb = document.querySelector('.breadcrumb');
        if (!breadcrumb) return;

        const breadcrumbs = {
            dashboard: [{ text: 'Dashboard', section: 'dashboard' }],
            reservations: [{ text: 'Reservas', section: 'reservations' }],
            equipment: [{ text: 'Equipamentos', section: 'equipment' }],
            users: [{ text: 'Usuários', section: 'users' }],
            reports: [{ text: 'Relatórios', section: 'reports' }]
        };

        const items = breadcrumbs[sectionName] || [];
        breadcrumb.innerHTML = items.map((item, index) => {
            if (index === items.length - 1) {
                return `<span class="breadcrumb-current">${item.text}</span>`;
            } else {
                return `<a href="#" class="breadcrumb-link" data-section="${item.section}">${item.text}</a>`;
            }
        }).join(' <i class="fas fa-chevron-right"></i> ');
    }

    initializeSection(sectionName) {
        // Trigger section-specific initialization
        const component = this.components[sectionName];
        if (component && typeof component.refresh === 'function') {
            component.refresh();
        }
    }

    refreshCurrentSection() {
        this.initializeSection(this.currentSection);
    }

    showLoginScreen() {
        // Hide main app
        const mainApp = document.getElementById('main-app');
        if (mainApp) {
            mainApp.style.display = 'none';
        }

        // Show login modal
        const loginModal = document.getElementById('login-modal');
        if (loginModal) {
            window.uiManager.showModal(loginModal);
        }
    }

    handleLogin() {
        // Show main app
        const mainApp = document.getElementById('main-app');
        if (mainApp) {
            mainApp.style.display = 'block';
        }

        // Hide login modal
        const loginModal = document.getElementById('login-modal');
        if (loginModal) {
            window.uiManager.hideModal(loginModal);
        }

        // Reinitialize section managers if needed
        this.initializeSectionManagers();

        // Show welcome message
        const user = window.authManager.getCurrentUser();
        if (user) {
            window.uiManager.showToast(`Bem-vindo, ${user.name}!`, 'success');
        }

        // Show dashboard
        this.showSection('dashboard');
    }

    handleLogout() {
        // Clear components
        this.components = {};

        // Show login screen
        this.showLoginScreen();

        // Show logout message
        window.uiManager.showToast('Sessão encerrada', 'info');
    }

    showSearchModal() {
        const searchModal = document.getElementById('search-modal');
        if (searchModal) {
            window.uiManager.showModal(searchModal);
            const searchInput = searchModal.querySelector('input[type="search"]');
            if (searchInput) {
                searchInput.focus();
            }
        }
    }

    showErrorState(message) {
        const errorContainer = document.getElementById('error-container');
        if (errorContainer) {
            errorContainer.innerHTML = `
                <div class="error-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h2>Erro na Aplicação</h2>
                    <p>${message}</p>
                    <button class="btn btn-primary" onclick="location.reload()">
                        <i class="fas fa-refresh"></i> Recarregar Página
                    </button>
                </div>
            `;
            errorContainer.style.display = 'flex';
        }
    }

    // Public methods for external use
    getCurrentSection() {
        return this.currentSection;
    }

    getComponent(name) {
        return this.components[name];
    }

    isReady() {
        return this.isInitialized;
    }

    // Handle browser back/forward buttons
    handlePopState(event) {
        if (event.state && event.state.section) {
            this.showSection(event.state.section);
        } else {
            // Parse hash from URL
            const hash = window.location.hash.substring(1);
            if (hash && this.canAccessSection(hash)) {
                this.showSection(hash);
            } else {
                this.showSection('dashboard');
            }
        }
    }
}

// Handle browser navigation
window.addEventListener('popstate', (event) => {
    if (window.app) {
        window.app.handlePopState(event);
    }
});

// Initialize application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.app = new App();
    });
} else {
    window.app = new App();
}

// Global error handlers
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    if (window.uiManager) {
        window.uiManager.showToast('Erro inesperado na aplicação', 'error');
    }
});

// Service Worker registration (if available)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}

// Export for global access
window.App = App;