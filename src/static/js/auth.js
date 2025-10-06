// Pulse Dashboard Platform - Auth Manager

class AuthManager {
    constructor() {
        this.currentUser = null;
    }

    async login(email, password) {
        try {
            const response = await apiClient.login(email, password);
            this.currentUser = response.user;
            return response;
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    }

    async logout() {
        try {
            await apiClient.logout();
            this.currentUser = null;
            window.location.href = '/';
        } catch (error) {
            console.error('Logout error:', error);
            // Mesmo com erro, limpa a sessão local
            this.currentUser = null;
            window.location.href = '/';
        }
    }

    async getCurrentUser() {
        if (this.currentUser) {
            return this.currentUser;
        }

        try {
            const response = await apiClient.getCurrentUser();
            this.currentUser = response.user;
            return this.currentUser;
        } catch (error) {
            console.error('Get current user error:', error);
            this.currentUser = null;
            throw error;
        }
    }

    async checkAuth() {
        try {
            const user = await this.getCurrentUser();
            return user !== null;
        } catch (error) {
            return false;
        }
    }

    async requireAuth() {
        const isAuthenticated = await this.checkAuth();
        if (!isAuthenticated) {
            window.location.href = '/';
            return false;
        }
        return true;
    }

    async requireAdmin() {
        const user = await this.getCurrentUser();
        if (!user || user.role !== 'admin') {
            window.location.href = '/dashboard.html';
            return false;
        }
        return true;
    }

    isAdmin() {
        return this.currentUser && this.currentUser.role === 'admin';
    }

    isSuperAdmin() {
        return this.currentUser && this.currentUser.role === 'admin' && this.currentUser.client_id === null;
    }

    getClientId() {
        return this.currentUser ? this.currentUser.client_id : null;
    }

    getUserName() {
        return this.currentUser ? this.currentUser.name : '';
    }

    getUserEmail() {
        return this.currentUser ? this.currentUser.email : '';
    }
}

// Instância global do gerenciador de autenticação
const authManager = new AuthManager();

