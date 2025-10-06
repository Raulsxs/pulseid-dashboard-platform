// Pulse Dashboard Platform - API Client

class APIClient {
    constructor(baseURL = '/api') {
        this.baseURL = baseURL;
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        
        const config = {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            credentials: 'include', // Para incluir cookies de sessão
            ...options
        };

        try {
            const response = await fetch(url, config);
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
            }

            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                return await response.json();
            }
            
            return await response.text();
        } catch (error) {
            console.error('API Request Error:', error);
            throw error;
        }
    }

    // Métodos HTTP genéricos
    async get(endpoint, options = {}) {
        return this.request(endpoint, { ...options, method: 'GET' });
    }

    async post(endpoint, data, options = {}) {
        return this.request(endpoint, {
            ...options,
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async put(endpoint, data, options = {}) {
        return this.request(endpoint, {
            ...options,
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async delete(endpoint, options = {}) {
        return this.request(endpoint, { ...options, method: 'DELETE' });
    }

    // Métodos de autenticação
    async login(email, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    }

    async logout() {
        return this.request('/auth/logout', {
            method: 'POST'
        });
    }

    async getCurrentUser() {
        return this.request('/auth/me');
    }

    // Métodos de dashboards
    async getDashboards() {
        return this.request('/dashboards');
    }

    async getDashboardEmbed(dashboardId) {
        return this.request(`/dashboards/${dashboardId}/embed`);
    }

    async createDashboard(dashboardData) {
        return this.request('/dashboards', {
            method: 'POST',
            body: JSON.stringify(dashboardData)
        });
    }

    async updateDashboard(dashboardId, dashboardData) {
        return this.request(`/dashboards/${dashboardId}`, {
            method: 'PUT',
            body: JSON.stringify(dashboardData)
        });
    }

    async deleteDashboard(dashboardId) {
        return this.request(`/dashboards/${dashboardId}`, {
            method: 'DELETE'
        });
    }

    // Métodos de usuários
    async getUsers() {
        return this.request('/users');
    }

    async createUser(userData) {
        return this.request('/users', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    }

    async updateUser(userId, userData) {
        return this.request(`/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(userData)
        });
    }

    async deleteUser(userId) {
        return this.request(`/users/${userId}`, {
            method: 'DELETE'
        });
    }

    // Métodos de clientes
    async getClients() {
        return this.request('/clients');
    }

    async createClient(clientData) {
        return this.request('/clients', {
            method: 'POST',
            body: JSON.stringify(clientData)
        });
    }

    async updateClient(clientId, clientData) {
        return this.request(`/clients/${clientId}`, {
            method: 'PUT',
            body: JSON.stringify(clientData)
        });
    }

     async deleteClient(clientId) {
        return this.request(`/clients/${clientId}`, {
            method: 'DELETE'
        });
    }

    // Métodos de permissões de dashboards
    async getDashboard(dashboardId) {
        return this.request(`/dashboards/${dashboardId}`);
    }

    async getDashboardPermissions(dashboardId) {
        return this.request(`/dashboards/${dashboardId}/permissions`);
    }

    async updateDashboardPermissions(dashboardId, userIds) {
        return this.request(`/dashboards/${dashboardId}/permissions`, {
            method: 'POST',
            body: JSON.stringify({ user_ids: userIds })
        });
    }
}

// Instância global do cliente API
const apiClient = new APIClient();
