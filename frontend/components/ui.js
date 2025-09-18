// UI Manager - Handles user interface interactions and components
class UIManager {
    constructor() {
        this.currentPage = 'dashboard';
        this.theme = localStorage.getItem('theme') || 'light';
        this.toastContainer = null;
        this.loadingOverlay = null;
        this.mobileMenuOpen = false;
        
        this.init();
    }

    init() {
        this.setupTheme();
        this.setupNavigation();
        this.setupMobileMenu();
        this.setupToastContainer();
        this.setupLoadingOverlay();
        this.setupThemeToggle();
        this.setupGlobalEventListeners();
        
        // Initialize current page
        this.showPage(this.currentPage);
    }

    setupTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
        
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            const icon = themeToggle.querySelector('i');
            if (icon) {
                icon.className = this.theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
            }
        }
    }

    setupNavigation() {
        const navLinks = document.querySelectorAll('.nav-link');
        
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.getAttribute('data-page');
                if (page) {
                    this.showPage(page);
                    this.closeMobileMenu();
                }
            });
        });

        // Quick action buttons
        const quickActionBtns = document.querySelectorAll('[data-action]');
        quickActionBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = btn.getAttribute('data-action');
                this.handleQuickAction(action);
            });
        });
    }

    setupMobileMenu() {
        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        const nav = document.getElementById('main-nav');
        
        if (mobileMenuBtn && nav) {
            mobileMenuBtn.addEventListener('click', () => {
                this.toggleMobileMenu();
            });
            
            // Close mobile menu when clicking outside
            document.addEventListener('click', (e) => {
                if (!nav.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                    this.closeMobileMenu();
                }
            });
        }
    }

    setupToastContainer() {
        this.toastContainer = document.getElementById('toast-container');
        if (!this.toastContainer) {
            this.toastContainer = document.createElement('div');
            this.toastContainer.id = 'toast-container';
            this.toastContainer.className = 'toast-container';
            document.body.appendChild(this.toastContainer);
        }
    }

    setupLoadingOverlay() {
        this.loadingOverlay = document.getElementById('loading-spinner');
        if (!this.loadingOverlay) {
            this.loadingOverlay = document.createElement('div');
            this.loadingOverlay.id = 'loading-spinner';
            this.loadingOverlay.className = 'loading-overlay';
            this.loadingOverlay.innerHTML = `
                <div class="spinner">
                    <div class="spinner-ring"></div>
                    <div class="spinner-text">Carregando...</div>
                </div>
            `;
            document.body.appendChild(this.loadingOverlay);
        }
    }

    setupThemeToggle() {
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                this.toggleTheme();
            });
        }
    }

    setupGlobalEventListeners() {
        // Handle form submissions globally
        document.addEventListener('submit', (e) => {
            const form = e.target;
            if (form.classList.contains('ajax-form')) {
                e.preventDefault();
                this.handleFormSubmission(form);
            }
        });

        // Handle keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcuts(e);
        });

        // Handle window resize
        window.addEventListener('resize', () => {
            this.handleResize();
        });
    }

    // Page Management
    showPage(pageId) {
        // Hide all pages
        const pages = document.querySelectorAll('.page');
        pages.forEach(page => {
            page.classList.remove('active');
        });

        // Show target page
        const targetPage = document.getElementById(`${pageId}-page`);
        if (targetPage) {
            targetPage.classList.add('active');
            this.currentPage = pageId;
            
            // Update navigation
            this.updateNavigation(pageId);
            
            // Load page data
            this.loadPageData(pageId);
            
            // Update URL without page reload
            history.pushState({ page: pageId }, '', `#${pageId}`);
        }
    }

    updateNavigation(activePageId) {
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            const page = link.getAttribute('data-page');
            if (page === activePageId) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    loadPageData(pageId) {
        switch (pageId) {
            case 'dashboard':
                if (window.Dashboard && window.Dashboard.loadData) {
                    window.Dashboard.loadData();
                }
                break;
            case 'reservations':
                if (window.Reservations && window.Reservations.loadData) {
                    window.Reservations.loadData();
                }
                break;
            case 'equipment':
                if (window.Equipment && window.Equipment.loadData) {
                    window.Equipment.loadData();
                }
                break;
            case 'users':
                if (window.Users && window.Users.loadData) {
                    window.Users.loadData();
                }
                break;
            case 'reports':
                if (window.Reports && window.Reports.loadData) {
                    window.Reports.loadData();
                }
                break;
        }
    }

    // Theme Management
    toggleTheme() {
        this.theme = this.theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('theme', this.theme);
        this.setupTheme();
        
        this.showToast(`Tema ${this.theme === 'dark' ? 'escuro' : 'claro'} ativado`, 'info');
    }

    // Mobile Menu
    toggleMobileMenu() {
        const nav = document.getElementById('main-nav');
        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        
        if (nav) {
            this.mobileMenuOpen = !this.mobileMenuOpen;
            nav.classList.toggle('show', this.mobileMenuOpen);
            
            if (mobileMenuBtn) {
                const icon = mobileMenuBtn.querySelector('i');
                if (icon) {
                    icon.className = this.mobileMenuOpen ? 'fas fa-times' : 'fas fa-bars';
                }
            }
        }
    }

    closeMobileMenu() {
        const nav = document.getElementById('main-nav');
        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        
        if (nav && this.mobileMenuOpen) {
            this.mobileMenuOpen = false;
            nav.classList.remove('show');
            
            if (mobileMenuBtn) {
                const icon = mobileMenuBtn.querySelector('i');
                if (icon) {
                    icon.className = 'fas fa-bars';
                }
            }
        }
    }

    // Toast Notifications
    showToast(message, type = 'info', duration = 5000) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const iconMap = {
            success: 'fas fa-check',
            error: 'fas fa-exclamation-triangle',
            warning: 'fas fa-exclamation-circle',
            info: 'fas fa-info-circle'
        };
        
        const titleMap = {
            success: 'Sucesso',
            error: 'Erro',
            warning: 'Atenção',
            info: 'Informação'
        };
        
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="${iconMap[type] || iconMap.info}"></i>
            </div>
            <div class="toast-content">
                <div class="toast-title">${titleMap[type] || titleMap.info}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        // Add close functionality
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => {
            this.removeToast(toast);
        });
        
        // Add to container
        this.toastContainer.appendChild(toast);
        
        // Show toast
        setTimeout(() => {
            toast.classList.add('show');
        }, 100);
        
        // Auto remove
        if (duration > 0) {
            setTimeout(() => {
                this.removeToast(toast);
            }, duration);
        }
        
        return toast;
    }

    removeToast(toast) {
        if (toast && toast.parentNode) {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }
    }

    // Loading Overlay
    showLoading(show = true, message = 'Carregando...') {
        if (this.loadingOverlay) {
            const textElement = this.loadingOverlay.querySelector('.spinner-text');
            if (textElement) {
                textElement.textContent = message;
            }
            
            this.loadingOverlay.classList.toggle('show', show);
        }
    }

    // Quick Actions
    handleQuickAction(action) {
        switch (action) {
            case 'new-reservation':
                this.showPage('reservations');
                if (window.Reservations && window.Reservations.showCreateModal) {
                    setTimeout(() => window.Reservations.showCreateModal(), 100);
                }
                break;
            case 'view-equipment':
                this.showPage('equipment');
                break;
            case 'manage-users':
                if (window.Auth && window.Auth.requireAdmin()) {
                    this.showPage('users');
                }
                break;
        }
    }

    // Form Handling
    handleFormSubmission(form) {
        const formData = new FormData(form);
        const action = form.getAttribute('data-action');
        const method = form.getAttribute('data-method') || 'POST';
        
        // Handle different form actions
        console.log('Form submission:', { action, method, formData });
    }

    // Keyboard Shortcuts
    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + K for search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            const searchInput = document.querySelector('.search-input');
            if (searchInput) {
                searchInput.focus();
            }
        }
        
        // Escape to close modals
        if (e.key === 'Escape') {
            this.closeAllModals();
        }
    }

    // Window Resize Handler
    handleResize() {
        // Close mobile menu on resize to desktop
        if (window.innerWidth >= 768) {
            this.closeMobileMenu();
        }
    }

    // Modal Management
    closeAllModals() {
        const modals = document.querySelectorAll('.modal.show');
        modals.forEach(modal => {
            modal.classList.remove('show');
        });
        document.body.style.overflow = '';
    }

    // Utility Methods
    formatDate(date, options = {}) {
        const defaultOptions = {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        };
        
        return new Intl.DateTimeFormat('pt-BR', { ...defaultOptions, ...options }).format(new Date(date));
    }

    formatTime(time) {
        if (typeof time === 'string' && time.includes(':')) {
            return time.substring(0, 5); // HH:MM
        }
        return new Intl.DateTimeFormat('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(time));
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(amount);
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Table Utilities
    createTable(data, columns, options = {}) {
        const table = document.createElement('table');
        table.className = 'table';
        
        // Create header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        
        columns.forEach(column => {
            const th = document.createElement('th');
            th.textContent = column.label;
            if (column.sortable) {
                th.style.cursor = 'pointer';
                th.addEventListener('click', () => {
                    if (options.onSort) {
                        options.onSort(column.key);
                    }
                });
            }
            headerRow.appendChild(th);
        });
        
        thead.appendChild(headerRow);
        table.appendChild(thead);
        
        // Create body
        const tbody = document.createElement('tbody');
        
        if (data.length === 0) {
            const emptyRow = document.createElement('tr');
            const emptyCell = document.createElement('td');
            emptyCell.colSpan = columns.length;
            emptyCell.className = 'text-center text-muted';
            emptyCell.textContent = options.emptyMessage || 'Nenhum dado encontrado';
            emptyRow.appendChild(emptyCell);
            tbody.appendChild(emptyRow);
        } else {
            data.forEach(item => {
                const row = document.createElement('tr');
                
                columns.forEach(column => {
                    const cell = document.createElement('td');
                    
                    if (column.render) {
                        cell.innerHTML = column.render(item[column.key], item);
                    } else {
                        cell.textContent = item[column.key] || '';
                    }
                    
                    row.appendChild(cell);
                });
                
                tbody.appendChild(row);
            });
        }
        
        table.appendChild(tbody);
        return table;
    }

    // Status Badge Helper
    createStatusBadge(status) {
        const badge = document.createElement('span');
        badge.className = `status-badge status-${status}`;
        
        const statusLabels = {
            pending: 'Pendente',
            approved: 'Aprovado',
            borrowed: 'Emprestado',
            returned: 'Devolvido',
            cancelled: 'Cancelado'
        };
        
        badge.textContent = statusLabels[status] || status;
        return badge;
    }

    // Confirmation Dialog
    showConfirmDialog(message, onConfirm, onCancel = null) {
        const confirmed = confirm(message);
        if (confirmed && onConfirm) {
            onConfirm();
        } else if (!confirmed && onCancel) {
            onCancel();
        }
        return confirmed;
    }
}

// Initialize UI Manager
const uiManager = new UIManager();

// Export for global access
window.UI = uiManager;

// Handle browser back/forward buttons
window.addEventListener('popstate', (e) => {
    if (e.state && e.state.page) {
        window.UI.showPage(e.state.page);
    } else {
        // Parse hash from URL
        const hash = window.location.hash.substring(1);
        if (hash) {
            window.UI.showPage(hash);
        }
    }
});

// Initialize page from URL hash on load
window.addEventListener('load', () => {
    const hash = window.location.hash.substring(1);
    if (hash && hash !== 'dashboard') {
        window.UI.showPage(hash);
    }
});

console.log('UI Manager initialized');