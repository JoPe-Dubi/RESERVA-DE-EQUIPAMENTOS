// API Configuration and HTTP Client
class ApiClient {
    constructor() {
        this.baseURL = 'http://localhost:3000/api';
        this.token = localStorage.getItem('authToken');
        this.refreshToken = localStorage.getItem('refreshToken');
    }

    // Set authentication token
    setToken(token) {
        this.token = token;
        localStorage.setItem('authToken', token);
    }

    // Remove authentication token
    removeToken() {
        this.token = null;
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
    }

    // Get default headers
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        return headers;
    }

    // Handle API response
    async handleResponse(response) {
        const contentType = response.headers.get('content-type');
        let data;

        if (contentType && contentType.includes('application/json')) {
            data = await response.json();
        } else {
            data = await response.text();
        }

        if (!response.ok) {
            // Handle authentication errors
            if (response.status === 401) {
                this.removeToken();
                window.location.reload();
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            // Handle other errors
            const errorMessage = data.message || data.error || `Erro ${response.status}: ${response.statusText}`;
            throw new Error(errorMessage);
        }

        return data;
    }

    // Generic request method
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: this.getHeaders(),
            ...options,
        };

        try {
            const response = await fetch(url, config);
            return await this.handleResponse(response);
        } catch (error) {
            console.error('API Request Error:', error);
            throw error;
        }
    }

    // GET request
    async get(endpoint, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = queryString ? `${endpoint}?${queryString}` : endpoint;
        
        return this.request(url, {
            method: 'GET',
        });
    }

    // POST request
    async post(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    // PUT request
    async put(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    // PATCH request
    async patch(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    }

    // DELETE request
    async delete(endpoint) {
        return this.request(endpoint, {
            method: 'DELETE',
        });
    }
}

// API Service Classes
class AuthAPI {
    constructor(client) {
        this.client = client;
    }

    async login(email, password) {
        const response = await this.client.post('/auth/login', { email, password });
        if (response.token) {
            this.client.setToken(response.token);
        }
        return response;
    }

    async register(userData) {
        return this.client.post('/auth/register', userData);
    }

    async logout() {
        try {
            await this.client.post('/auth/logout');
        } finally {
            this.client.removeToken();
        }
    }

    async getProfile() {
        return this.client.get('/auth/profile');
    }

    async updateProfile(userData) {
        return this.client.put('/auth/profile', userData);
    }

    async changePassword(currentPassword, newPassword) {
        return this.client.post('/auth/change-password', {
            currentPassword,
            newPassword
        });
    }

    async verifyToken() {
        return this.client.get('/auth/verify');
    }
}

class ReservationsAPI {
    constructor(client) {
        this.client = client;
    }

    async getAll(filters = {}) {
        return this.client.get('/reservations', filters);
    }

    async getById(id) {
        return this.client.get(`/reservations/${id}`);
    }

    async getUserReservations(userId = null, filters = {}) {
        const endpoint = userId ? `/reservations/user/${userId}` : '/reservations/my';
        return this.client.get(endpoint, filters);
    }

    async create(reservationData) {
        return this.client.post('/reservations', reservationData);
    }

    async update(id, reservationData) {
        return this.client.put(`/reservations/${id}`, reservationData);
    }

    async updateStatus(id, status) {
        return this.client.patch(`/reservations/${id}/status`, { status });
    }

    async delete(id) {
        return this.client.delete(`/reservations/${id}`);
    }

    async checkAvailability(equipmentId, date, startTime, endTime) {
        return this.client.post('/reservations/check-availability', {
            equipmentId,
            date,
            startTime,
            endTime
        });
    }

    async getStats() {
        return this.client.get('/reservations/stats');
    }
}

class EquipmentAPI {
    constructor(client) {
        this.client = client;
    }

    async getAll(filters = {}) {
        return this.client.get('/equipment', filters);
    }



    async getById(id) {
        return this.client.get(`/equipment/${id}`);
    }

    // Obter apenas equipamentos disponíveis (não emprestados)
    async getAvailable() {
        return this.client.get('/equipment/available');
    }

    async getByType(type) {
        return this.client.get(`/equipment/type/${type}`);
    }

    async create(equipmentData) {
        return this.client.post('/equipment', equipmentData);
    }

    async update(id, equipmentData) {
        return this.client.put(`/equipment/${id}`, equipmentData);
    }

    async delete(id) {
        return this.client.delete(`/equipment/${id}`);
    }

    async checkAvailability(id, quantity, date, startTime, endTime) {
        return this.client.post(`/equipment/${id}/availability`, {
            quantity,
            date,
            startTime,
            endTime
        });
    }

    async getUsageStats(id) {
        return this.client.get(`/equipment/${id}/stats`);
    }

    async getTypes() {
        return this.client.get('/equipment/types');
    }

    async updateAvailability(id, available) {
        return this.client.patch(`/equipment/${id}/availability`, { available });
    }
}

class UsersAPI {
    constructor(client) {
        this.client = client;
    }

    async getAll(filters = {}) {
        return this.client.get('/users', filters);
    }

    async getById(id) {
        return this.client.get(`/users/${id}`);
    }

    async create(userData) {
        return this.client.post('/users', userData);
    }

    async update(id, userData) {
        return this.client.put(`/users/${id}`, userData);
    }

    async delete(id) {
        return this.client.delete(`/users/${id}`);
    }

    async getStats() {
        return this.client.get('/users/stats');
    }

    async getRoles() {
        return this.client.get('/users/roles');
    }
}

// Initialize API client and services
const apiClient = new ApiClient();
const authAPI = new AuthAPI(apiClient);
const reservationsAPI = new ReservationsAPI(apiClient);
const equipmentAPI = new EquipmentAPI(apiClient);
const usersAPI = new UsersAPI(apiClient);

// Export for use in other modules
window.API = {
    client: apiClient,
    auth: authAPI,
    reservations: reservationsAPI,
    equipment: equipmentAPI,
    users: usersAPI
};

// Utility functions for API calls
window.APIUtils = {
    // Handle API errors with user-friendly messages
    handleError(error, defaultMessage = 'Ocorreu um erro inesperado') {
        console.error('API Error:', error);
        
        let message = defaultMessage;
        
        if (error.message) {
            message = error.message;
        } else if (typeof error === 'string') {
            message = error;
        }
        
        // Show toast notification
        if (window.UI && window.UI.showToast) {
            window.UI.showToast(message, 'error');
        } else {
            alert(message);
        }
        
        return message;
    },

    // Show loading state
    showLoading(show = true) {
        if (window.UI && window.UI.showLoading) {
            window.UI.showLoading(show);
        }
    },

    // Format date for API
    formatDate(date) {
        if (date instanceof Date) {
            return date.toISOString().split('T')[0];
        }
        return date;
    },

    // Format time for API
    formatTime(time) {
        if (time instanceof Date) {
            return time.toTimeString().split(' ')[0].substring(0, 5);
        }
        return time;
    },

    // Parse API date
    parseDate(dateString) {
        return new Date(dateString);
    },

    // Validate required fields
    validateRequired(data, requiredFields) {
        const missing = [];
        
        for (const field of requiredFields) {
            if (!data[field] || (typeof data[field] === 'string' && data[field].trim() === '')) {
                missing.push(field);
            }
        }
        
        if (missing.length > 0) {
            throw new Error(`Campos obrigatórios não preenchidos: ${missing.join(', ')}`);
        }
        
        return true;
    },

    // Debounce function for search inputs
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
    },

    // Format error messages for forms
    formatValidationErrors(errors) {
        if (Array.isArray(errors)) {
            return errors.join('\n');
        }
        
        if (typeof errors === 'object') {
            return Object.values(errors).flat().join('\n');
        }
        
        return errors.toString();
    }
};

// Global error handler for unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    
    if (event.reason && event.reason.message) {
        window.APIUtils.handleError(event.reason, 'Erro de conexão com o servidor');
    }
    
    event.preventDefault();
});

// Network status monitoring
window.addEventListener('online', () => {
    if (window.UI && window.UI.showToast) {
        window.UI.showToast('Conexão restaurada', 'success');
    }
});

window.addEventListener('offline', () => {
    if (window.UI && window.UI.showToast) {
        window.UI.showToast('Conexão perdida. Verifique sua internet.', 'warning');
    }
});

console.log('API Client initialized successfully');