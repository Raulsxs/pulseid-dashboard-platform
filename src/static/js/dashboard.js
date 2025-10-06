/**
 * Dashboard Manager - Gerencia a interface do usuário final
 * Fase 2 - Pulse Dashboard Platform
 */

class DashboardManager {
    constructor() {
        this.currentUser = null;
        this.dashboards = [];
        this.filteredDashboards = [];
        this.favorites = new Set();
        this.currentView = 'grid';
        this.currentFilter = 'all';
        this.isFullscreen = false;
        this.currentDashboard = null;
        
        // Carregar favoritos do localStorage
        this.loadFavorites();
        
        this.init();
    }

    async init() {
        try {
            // Verificar autenticação
            this.currentUser = await authManager.getCurrentUser();
            if (!this.currentUser) {
                window.location.href = '/';
                return;
            }

            // Redirecionar admin para área administrativa
            if (this.currentUser.role === 'super_admin' || this.currentUser.role === 'admin') {
                // Permitir que admins também vejam a área do usuário
                // window.location.href = '/admin.html';
                // return;
            }

            // Atualizar informações do usuário
            this.updateUserInfo();

            // Carregar dashboards
            await this.loadDashboards();

            // Carregar atividade recente
            await this.loadRecentActivity();

            // Setup event listeners
            this.setupEventListeners();

        } catch (error) {
            console.error('Erro ao inicializar:', error);
            this.showToast('Erro ao carregar a página. Tente novamente.', 'error');
        }
    }

    updateUserInfo() {
        const firstName = this.currentUser.name.split(' ')[0];
        document.getElementById('userName').textContent = this.currentUser.name;
        document.getElementById('welcomeName').textContent = firstName;
        document.getElementById('userRole').textContent = this.getRoleLabel(this.currentUser.role);
        
        const avatar = document.getElementById('userAvatar');
        avatar.textContent = this.currentUser.name.charAt(0).toUpperCase();
        avatar.style.background = this.getAvatarColor(this.currentUser.name);
    }

    getRoleLabel(role) {
        const labels = {
            'super_admin': 'Super Administrador',
            'admin': 'Administrador',
            'user': 'Usuário'
        };
        return labels[role] || 'Usuário';
    }

    getAvatarColor(name) {
        const colors = [
            'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
            'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'
        ];
        const index = name.charCodeAt(0) % colors.length;
        return colors[index];
    }

    async loadDashboards() {
        try {
            const response = await apiClient.get('/api/dashboards/user');
            this.dashboards = response.dashboards || [];
            this.filteredDashboards = [...this.dashboards];
            
            // Atualizar estatísticas
            this.updateStats();
            
            // Renderizar dashboards
            this.renderDashboards();
            
        } catch (error) {
            console.error('Erro ao carregar dashboards:', error);
            this.showEmptyState();
        }
    }

    updateStats() {
        const totalDashboards = this.dashboards.length;
        const totalViews = this.dashboards.reduce((sum, d) => sum + (d.views || 0), 0);
        const totalFavorites = this.favorites.size;

        document.getElementById('totalDashboards').textContent = totalDashboards;
        document.getElementById('totalViews').textContent = totalViews;
        document.getElementById('totalFavorites').textContent = totalFavorites;
    }

    renderDashboards() {
        const loading = document.getElementById('dashboardsLoading');
        const emptyState = document.getElementById('emptyState');
        const gridContainer = document.getElementById('dashboardsGrid');
        const listContainer = document.getElementById('dashboardsList');

        loading.style.display = 'none';

        if (this.filteredDashboards.length === 0) {
            gridContainer.style.display = 'none';
            listContainer.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';

        if (this.currentView === 'grid') {
            gridContainer.style.display = 'grid';
            listContainer.style.display = 'none';
            this.renderGridView(gridContainer);
        } else {
            gridContainer.style.display = 'none';
            listContainer.style.display = 'flex';
            this.renderListView(listContainer);
        }
    }

    renderGridView(container) {
        container.innerHTML = this.filteredDashboards.map(dashboard => {
            const isFavorite = this.favorites.has(dashboard.id);
            return `
                <div class="dashboard-card animate__animated animate__fadeIn" data-dashboard-id="${dashboard.id}">
                    <div class="dashboard-card-header">
                        <div class="dashboard-icon">
                            ${this.getDashboardIcon(dashboard.icon)}
                        </div>
                        <div class="dashboard-meta">
                            <span class="dashboard-category">${this.getCategoryLabel(dashboard.category)}</span>
                            <button class="favorite-btn ${isFavorite ? 'active' : ''}" onclick="dashboardManager.toggleFavorite(${dashboard.id}, event)">
                                <i class="fas fa-star"></i>
                            </button>
                        </div>
                    </div>
                    <div class="dashboard-card-body" onclick="dashboardManager.openDashboard(${dashboard.id})">
                        <h3 class="dashboard-title">${this.escapeHtml(dashboard.title)}</h3>
                        <p class="dashboard-description">${this.escapeHtml(dashboard.description || 'Dashboard interativo com dados em tempo real')}</p>
                    </div>
                    <div class="dashboard-card-footer">
                        <div class="dashboard-stats">
                            <span class="stat-item">
                                <i class="fas fa-eye"></i>
                                ${dashboard.views || 0}
                            </span>
                            <span class="stat-item">
                                <i class="fas fa-clock"></i>
                                ${this.getTimeAgo(dashboard.last_viewed || dashboard.updated_at)}
                            </span>
                        </div>
                        <button class="btn-access" onclick="dashboardManager.openDashboard(${dashboard.id})">
                            <i class="fas fa-external-link-alt"></i>
                            Acessar
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    renderListView(container) {
        container.innerHTML = this.filteredDashboards.map(dashboard => {
            const isFavorite = this.favorites.has(dashboard.id);
            return `
                <div class="dashboard-list-item animate__animated animate__fadeIn" onclick="dashboardManager.openDashboard(${dashboard.id})">
                    <div class="list-item-icon">
                        ${this.getDashboardIcon(dashboard.icon)}
                    </div>
                    <div class="list-item-content">
                        <div class="list-item-title">${this.escapeHtml(dashboard.title)}</div>
                        <div class="list-item-description">${this.escapeHtml(dashboard.description || 'Dashboard interativo com dados em tempo real')}</div>
                    </div>
                    <div class="list-item-meta">
                        <span class="stat-item">
                            <i class="fas fa-eye"></i>
                            ${dashboard.views || 0} visualizações
                        </span>
                        <span class="stat-item">
                            <i class="fas fa-tag"></i>
                            ${this.getCategoryLabel(dashboard.category)}
                        </span>
                        <button class="favorite-btn ${isFavorite ? 'active' : ''}" onclick="dashboardManager.toggleFavorite(${dashboard.id}, event)">
                            <i class="fas fa-star"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    getDashboardIcon(icon) {
        const icons = {
            'chart-bar': '<i class="fas fa-chart-bar"></i>',
            'chart-line': '<i class="fas fa-chart-line"></i>',
            'chart-pie': '<i class="fas fa-chart-pie"></i>',
            'chart-area': '<i class="fas fa-chart-area"></i>',
            'money-bill-wave': '<i class="fas fa-money-bill-wave"></i>',
            'shopping-cart': '<i class="fas fa-shopping-cart"></i>',
            'users': '<i class="fas fa-users"></i>',
            'cogs': '<i class="fas fa-cogs"></i>',
            'bullhorn': '<i class="fas fa-bullhorn"></i>',
            'warehouse': '<i class="fas fa-warehouse"></i>'
        };
        return icons[icon] || '<i class="fas fa-chart-bar"></i>';
    }

    getCategoryLabel(category) {
        const labels = {
            'financeiro': 'Financeiro',
            'vendas': 'Vendas',
            'operacional': 'Operacional',
            'marketing': 'Marketing',
            'rh': 'RH',
            'geral': 'Geral'
        };
        return labels[category] || 'Geral';
    }

    getTimeAgo(dateString) {
        if (!dateString) return 'recentemente';
        
        const date = new Date(dateString);
        const now = new Date();
        const diffInMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffInMinutes < 1) return 'agora';
        if (diffInMinutes < 60) return `${diffInMinutes}m atrás`;
        
        const diffInHours = Math.floor(diffInMinutes / 60);
        if (diffInHours < 24) return `${diffInHours}h atrás`;
        
        const diffInDays = Math.floor(diffInHours / 24);
        if (diffInDays < 7) return `${diffInDays}d atrás`;
        
        if (diffInDays < 30) {
            const weeks = Math.floor(diffInDays / 7);
            return `${weeks} semana${weeks > 1 ? 's' : ''} atrás`;
        }
        
        return date.toLocaleDateString('pt-BR');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    async openDashboard(dashboardId) {
        const dashboard = this.dashboards.find(d => d.id == dashboardId);
        if (!dashboard) return;

        this.currentDashboard = dashboard;

        // Atualizar título do modal
        document.getElementById('viewerTitle').textContent = dashboard.title;

        // Carregar iframe
        const frameContainer = document.getElementById('dashboardFrame');
        frameContainer.innerHTML = `
            <div class="iframe-loading">
                <div class="loading-spinner"></div>
                <p>Carregando dashboard...</p>
            </div>
        `;

        // Mostrar modal
        const modal = document.getElementById('dashboardViewerModal');
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';

        // Carregar iframe após um pequeno delay
        setTimeout(() => {
            frameContainer.innerHTML = dashboard.iframe_code || `
                <iframe 
                    src="${dashboard.url}" 
                    width="100%" 
                    height="100%" 
                    frameborder="0" 
                    allowFullScreen="true"
                ></iframe>
            `;
        }, 300);

        // Registrar visualização
        await this.recordView(dashboardId);
    }

    closeDashboardViewer() {
        const modal = document.getElementById('dashboardViewerModal');
        modal.classList.remove('show');
        document.body.style.overflow = 'auto';
        
        // Limpar iframe após animação
        setTimeout(() => {
            document.getElementById('dashboardFrame').innerHTML = '';
            this.currentDashboard = null;
        }, 300);

        // Recarregar dashboards para atualizar contadores
        this.loadDashboards();
    }

    refreshDashboard() {
        if (!this.currentDashboard) return;
        
        const frameContainer = document.getElementById('dashboardFrame');
        const iframe = frameContainer.querySelector('iframe');
        
        if (iframe) {
            // Mostrar loading
            const loading = document.createElement('div');
            loading.className = 'iframe-loading';
            loading.innerHTML = `
                <div class="loading-spinner"></div>
                <p>Atualizando dashboard...</p>
            `;
            frameContainer.appendChild(loading);
            
            // Recarregar iframe
            iframe.src = iframe.src;
            
            // Remover loading após delay
            setTimeout(() => {
                if (loading.parentNode) {
                    loading.remove();
                }
            }, 2000);
        }
    }

    toggleFullscreen() {
        const modal = document.getElementById('dashboardViewerModal');
        const icon = document.getElementById('fullscreenIcon');
        const text = document.getElementById('fullscreenText');

        if (!this.isFullscreen) {
            if (modal.requestFullscreen) {
                modal.requestFullscreen();
            } else if (modal.webkitRequestFullscreen) {
                modal.webkitRequestFullscreen();
            } else if (modal.msRequestFullscreen) {
                modal.msRequestFullscreen();
            }
            icon.className = 'fas fa-compress';
            text.textContent = 'Sair';
            this.isFullscreen = true;
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            } else if (document.msExitFullscreen) {
                document.msExitFullscreen();
            }
            icon.className = 'fas fa-expand';
            text.textContent = 'Tela Cheia';
            this.isFullscreen = false;
        }
    }

    async recordView(dashboardId) {
        try {
            await apiClient.post(`/api/dashboards/${dashboardId}/view`);
        } catch (error) {
            console.error('Erro ao registrar visualização:', error);
        }
    }

    async loadRecentActivity() {
        try {
            const response = await apiClient.get('/api/user/activity');
            const activities = response.activities || [];
            
            if (activities.length === 0) {
                document.getElementById('activitySection').style.display = 'none';
                return;
            }

            document.getElementById('activitySection').style.display = 'block';
            
            const container = document.getElementById('recentActivity');
            container.innerHTML = activities.map(activity => `
                <div class="activity-item">
                    <div class="activity-icon">
                        <i class="${activity.icon || 'fas fa-eye'}"></i>
                    </div>
                    <div class="activity-content">
                        <p><strong>${activity.action}</strong> ${activity.resource}</p>
                        <small class="text-muted">${this.getTimeAgo(activity.timestamp)}</small>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Erro ao carregar atividades:', error);
            document.getElementById('activitySection').style.display = 'none';
        }
    }

    toggleFavorite(dashboardId, event) {
        event.stopPropagation();
        
        if (this.favorites.has(dashboardId)) {
            this.favorites.delete(dashboardId);
        } else {
            this.favorites.add(dashboardId);
        }
        
        this.saveFavorites();
        this.updateStats();
        
        // Atualizar visualização se estiver filtrando por favoritos
        if (this.currentFilter === 'favorites') {
            this.applyFilter('favorites');
        } else {
            this.renderDashboards();
        }
    }

    loadFavorites() {
        try {
            const saved = localStorage.getItem('pulse_favorites');
            if (saved) {
                this.favorites = new Set(JSON.parse(saved));
            }
        } catch (error) {
            console.error('Erro ao carregar favoritos:', error);
        }
    }

    saveFavorites() {
        try {
            localStorage.setItem('pulse_favorites', JSON.stringify([...this.favorites]));
        } catch (error) {
            console.error('Erro ao salvar favoritos:', error);
        }
    }

    setupEventListeners() {
        // Busca
        const searchInput = document.getElementById('searchInput');
        searchInput.addEventListener('input', (e) => {
            this.searchDashboards(e.target.value);
        });

        // Filtros
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.applyFilter(btn.dataset.filter);
            });
        });

        // Visualização
        document.querySelectorAll('.view-toggle button').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.view-toggle button').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentView = btn.dataset.view;
                this.renderDashboards();
            });
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && document.getElementById('dashboardViewerModal').classList.contains('show')) {
                this.closeDashboardViewer();
            }
        });

        // Fullscreen change event
        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement) {
                this.isFullscreen = false;
                document.getElementById('fullscreenIcon').className = 'fas fa-expand';
                document.getElementById('fullscreenText').textContent = 'Tela Cheia';
            }
        });
    }

    searchDashboards(query) {
        const lowerQuery = query.toLowerCase().trim();
        
        if (!lowerQuery) {
            this.filteredDashboards = [...this.dashboards];
        } else {
            this.filteredDashboards = this.dashboards.filter(dashboard => {
                return dashboard.title.toLowerCase().includes(lowerQuery) ||
                       (dashboard.description && dashboard.description.toLowerCase().includes(lowerQuery)) ||
                       (dashboard.category && dashboard.category.toLowerCase().includes(lowerQuery));
            });
        }
        
        this.renderDashboards();
    }

    applyFilter(filter) {
        this.currentFilter = filter;
        
        switch (filter) {
            case 'all':
                this.filteredDashboards = [...this.dashboards];
                break;
            
            case 'favorites':
                this.filteredDashboards = this.dashboards.filter(d => this.favorites.has(d.id));
                break;
            
            case 'recent':
                this.filteredDashboards = [...this.dashboards]
                    .filter(d => d.last_viewed)
                    .sort((a, b) => new Date(b.last_viewed) - new Date(a.last_viewed))
                    .slice(0, 10);
                break;
        }
        
        this.renderDashboards();
    }

    showEmptyState() {
        document.getElementById('dashboardsLoading').style.display = 'none';
        document.getElementById('emptyState').style.display = 'block';
        document.getElementById('dashboardsGrid').style.display = 'none';
        document.getElementById('dashboardsList').style.display = 'none';
    }

    showToast(message, type = 'info') {
        // Implementar sistema de toast
        console.log(`[${type}] ${message}`);
        
        // Criar toast element
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? '#ef4444' : '#10b981'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            animation: slideIn 0.3s ease-out;
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Função global de logout
function logout() {
    authManager.logout();
}

// Inicializar quando o DOM estiver pronto
let dashboardManager;
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        dashboardManager = new DashboardManager();
    });
} else {
    dashboardManager = new DashboardManager();
}
