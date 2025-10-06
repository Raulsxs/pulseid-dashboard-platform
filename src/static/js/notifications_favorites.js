// Gerenciamento de Notificações e Favoritos

// Variável global para controlar o dropdown
let notificationDropdownOpen = false;

// Carrega notificações ao iniciar
document.addEventListener('DOMContentLoaded', function() {
    loadNotifications();
    // Atualiza notificações a cada 30 segundos
    setInterval(loadNotifications, 30000);
});

// Toggle dropdown de notificações
function toggleNotifications() {
    const dropdown = document.getElementById('notificationDropdown');
    notificationDropdownOpen = !notificationDropdownOpen;
    
    if (notificationDropdownOpen) {
        dropdown.style.display = 'block';
        loadNotifications();
    } else {
        dropdown.style.display = 'none';
    }
}

// Fecha dropdown ao clicar fora
document.addEventListener('click', function(event) {
    const dropdown = document.getElementById('notificationDropdown');
    const notificationIcon = document.querySelector('.notification-icon');
    
    if (notificationDropdownOpen && 
        !dropdown.contains(event.target) && 
        !notificationIcon.contains(event.target)) {
        dropdown.style.display = 'none';
        notificationDropdownOpen = false;
    }
});

// Carrega notificações
async function loadNotifications() {
    try {
        const response = await fetch('/api/notifications?per_page=10');
        if (!response.ok) throw new Error('Erro ao carregar notificações');
        
        const data = await response.json();
        updateNotificationBadge(data.unread_count);
        renderNotifications(data.notifications);
    } catch (error) {
        console.error('Erro ao carregar notificações:', error);
    }
}

// Atualiza badge de notificações
function updateNotificationBadge(count) {
    const badge = document.getElementById('notificationBadge');
    if (count > 0) {
        badge.textContent = count > 99 ? '99+' : count;
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
}

// Renderiza lista de notificações
function renderNotifications(notifications) {
    const list = document.getElementById('notificationList');
    
    if (notifications.length === 0) {
        list.innerHTML = `
            <div style="padding: 2rem; text-align: center; color: #9ca3af;">
                <i class="fas fa-bell-slash" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                <p style="margin: 0;">Nenhuma notificação</p>
            </div>
        `;
        return;
    }
    
    list.innerHTML = notifications.map(n => `
        <div class="notification-item ${n.is_read ? 'read' : 'unread'}" 
             style="padding: 1rem; border-bottom: 1px solid #e5e7eb; cursor: pointer; ${!n.is_read ? 'background: #eff6ff;' : ''}"
             onclick="handleNotificationClick(${n.id}, '${n.link || ''}')">
            <div style="display: flex; align-items: start; gap: 0.75rem;">
                <div style="flex-shrink: 0;">
                    ${getNotificationIcon(n.type)}
                </div>
                <div style="flex: 1; min-width: 0;">
                    <h6 style="margin: 0 0 0.25rem 0; font-size: 0.875rem; font-weight: 600; color: #1f2937;">
                        ${n.title}
                    </h6>
                    <p style="margin: 0 0 0.5rem 0; font-size: 0.8125rem; color: #6b7280; line-height: 1.4;">
                        ${n.message}
                    </p>
                    <small style="color: #9ca3af; font-size: 0.75rem;">
                        ${formatNotificationTime(n.created_at)}
                    </small>
                </div>
                ${!n.is_read ? '<div style="width: 8px; height: 8px; background: #3b82f6; border-radius: 50%; flex-shrink: 0;"></div>' : ''}
            </div>
        </div>
    `).join('');
}

// Ícone baseado no tipo de notificação
function getNotificationIcon(type) {
    const icons = {
        'new_dashboard': '<i class="fas fa-plus-circle" style="color: #10b981; font-size: 1.25rem;"></i>',
        'update': '<i class="fas fa-sync-alt" style="color: #3b82f6; font-size: 1.25rem;"></i>',
        'reminder': '<i class="fas fa-clock" style="color: #f59e0b; font-size: 1.25rem;"></i>',
        'maintenance': '<i class="fas fa-tools" style="color: #ef4444; font-size: 1.25rem;"></i>',
        'system': '<i class="fas fa-info-circle" style="color: #6366f1; font-size: 1.25rem;"></i>'
    };
    return icons[type] || icons['system'];
}

// Formata tempo da notificação
function formatNotificationTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Agora mesmo';
    if (diffMins < 60) return `${diffMins} min atrás`;
    if (diffHours < 24) return `${diffHours}h atrás`;
    if (diffDays < 7) return `${diffDays}d atrás`;
    
    return date.toLocaleDateString('pt-BR');
}

// Manipula clique na notificação
async function handleNotificationClick(notificationId, link) {
    try {
        // Marca como lida
        await fetch(`/api/notifications/${notificationId}/read`, {
            method: 'POST'
        });
        
        // Atualiza lista
        await loadNotifications();
        
        // Navega para o link se existir
        if (link) {
            window.location.href = link;
        }
    } catch (error) {
        console.error('Erro ao marcar notificação como lida:', error);
    }
}

// Marca todas como lidas
async function markAllAsRead() {
    try {
        const response = await fetch('/api/notifications/read-all', {
            method: 'POST'
        });
        
        if (response.ok) {
            await loadNotifications();
            showToast('Todas as notificações foram marcadas como lidas', 'success');
        }
    } catch (error) {
        console.error('Erro ao marcar todas como lidas:', error);
        showToast('Erro ao marcar notificações como lidas', 'error');
    }
}

// Ver todas as notificações (placeholder)
function viewAllNotifications() {
    // TODO: Implementar página de todas as notificações
    showToast('Funcionalidade em desenvolvimento', 'info');
}

// ===== FAVORITOS =====

// Toggle favorito
async function toggleFavorite(dashboardId, event) {
    event.stopPropagation(); // Evita abrir o dashboard
    
    try {
        const response = await fetch(`/api/dashboards/${dashboardId}/favorite`, {
            method: 'POST'
        });
        
        if (!response.ok) throw new Error('Erro ao atualizar favorito');
        
        const data = await response.json();
        
        // Atualiza ícone
        const icon = event.target.closest('.favorite-icon').querySelector('i');
        if (data.is_favorite) {
            icon.classList.remove('far');
            icon.classList.add('fas');
            icon.style.color = '#f59e0b';
            showToast('Dashboard adicionado aos favoritos', 'success');
        } else {
            icon.classList.remove('fas');
            icon.classList.add('far');
            icon.style.color = '#9ca3af';
            showToast('Dashboard removido dos favoritos', 'success');
        }
        
        // Recarrega dashboards se estiver no filtro de favoritos
        const activeFilter = document.querySelector('.filter-btn.active');
        if (activeFilter && activeFilter.dataset.filter === 'favorites') {
            loadDashboards();
        }
    } catch (error) {
        console.error('Erro ao atualizar favorito:', error);
        showToast('Erro ao atualizar favorito', 'error');
    }
}

// Verifica se dashboard é favorito
async function checkFavorite(dashboardId) {
    try {
        const response = await fetch(`/api/dashboards/${dashboardId}/is-favorite`);
        if (!response.ok) return false;
        
        const data = await response.json();
        return data.is_favorite;
    } catch (error) {
        console.error('Erro ao verificar favorito:', error);
        return false;
    }
}

// Registra visualização de dashboard
async function registerDashboardView(dashboardId, durationSeconds = 0) {
    try {
        await fetch(`/api/dashboards/${dashboardId}/view`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                duration_seconds: durationSeconds
            })
        });
    } catch (error) {
        console.error('Erro ao registrar visualização:', error);
    }
}

// Toast notification
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Adiciona animações CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
