/**
 * Sistema Avançado de Notificações e Alertas
 * Gerencia toasts, alertas, confirmações e feedback visual
 */

class NotificationManager {
    constructor() {
        this.notifications = [];
        this.maxNotifications = 5;
        this.defaultDuration = 5000;
        this.container = null;
        this.init();
    }

    /**
     * Inicializa o sistema de notificações
     */
    init() {
        // Criar container de notificações se não existir
        if (!document.getElementById('notification-container')) {
            this.container = document.createElement('div');
            this.container.id = 'notification-container';
            this.container.className = 'fixed top-4 right-4 z-50 space-y-2';
            document.body.appendChild(this.container);
        } else {
            this.container = document.getElementById('notification-container');
        }

        // Adicionar estilos CSS se não existirem
        this.addStyles();
    }

    /**
     * Adiciona estilos CSS para notificações
     */
    addStyles() {
        if (document.getElementById('notification-styles')) return;

        const styles = document.createElement('style');
        styles.id = 'notification-styles';
        styles.textContent = `
            .notification {
                min-width: 320px;
                max-width: 400px;
                padding: 16px;
                border-radius: 8px;
                box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
                backdrop-filter: blur(10px);
                border: 1px solid rgba(255, 255, 255, 0.2);
                transform: translateX(100%);
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                opacity: 0;
                position: relative;
                overflow: hidden;
            }

            .notification.show {
                transform: translateX(0);
                opacity: 1;
            }

            .notification.hide {
                transform: translateX(100%);
                opacity: 0;
            }

            .notification::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                height: 4px;
                background: currentColor;
                opacity: 0.3;
            }

            .notification-success {
                background: linear-gradient(135deg, #10b981, #059669);
                color: white;
            }

            .notification-error {
                background: linear-gradient(135deg, #ef4444, #dc2626);
                color: white;
            }

            .notification-warning {
                background: linear-gradient(135deg, #f59e0b, #d97706);
                color: white;
            }

            .notification-info {
                background: linear-gradient(135deg, #3b82f6, #2563eb);
                color: white;
            }

            .notification-loading {
                background: linear-gradient(135deg, #6b7280, #4b5563);
                color: white;
            }

            .notification-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 8px;
            }

            .notification-title {
                font-weight: 600;
                font-size: 14px;
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .notification-close {
                background: none;
                border: none;
                color: currentColor;
                cursor: pointer;
                padding: 4px;
                border-radius: 4px;
                opacity: 0.7;
                transition: opacity 0.2s;
            }

            .notification-close:hover {
                opacity: 1;
                background: rgba(255, 255, 255, 0.1);
            }

            .notification-message {
                font-size: 13px;
                line-height: 1.4;
                opacity: 0.95;
            }

            .notification-actions {
                margin-top: 12px;
                display: flex;
                gap: 8px;
                justify-content: flex-end;
            }

            .notification-btn {
                padding: 6px 12px;
                border: 1px solid rgba(255, 255, 255, 0.3);
                background: rgba(255, 255, 255, 0.1);
                color: white;
                border-radius: 4px;
                font-size: 12px;
                cursor: pointer;
                transition: all 0.2s;
            }

            .notification-btn:hover {
                background: rgba(255, 255, 255, 0.2);
            }

            .notification-btn.primary {
                background: rgba(255, 255, 255, 0.2);
                border-color: rgba(255, 255, 255, 0.4);
            }

            .notification-progress {
                position: absolute;
                bottom: 0;
                left: 0;
                height: 2px;
                background: rgba(255, 255, 255, 0.3);
                transition: width linear;
            }

            .pulse-animation {
                animation: pulse 2s infinite;
            }

            @keyframes pulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.7; }
            }

            .shake-animation {
                animation: shake 0.5s ease-in-out;
            }

            @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-5px); }
                75% { transform: translateX(5px); }
            }

            .bounce-animation {
                animation: bounce 0.6s ease-out;
            }

            @keyframes bounce {
                0% { transform: scale(0.8); }
                50% { transform: scale(1.05); }
                100% { transform: scale(1); }
            }
        `;
        document.head.appendChild(styles);
    }

    /**
     * Mostra uma notificação
     */
    show(options) {
        const notification = this.createNotification(options);
        this.addNotification(notification);
        return notification.id;
    }

    /**
     * Cria elemento de notificação
     */
    createNotification(options) {
        const {
            type = 'info',
            title,
            message,
            duration = this.defaultDuration,
            persistent = false,
            actions = [],
            icon,
            showProgress = true
        } = options;

        const id = 'notification-' + Date.now() + Math.random().toString(36).substr(2, 9);
        
        const notification = document.createElement('div');
        notification.id = id;
        notification.className = `notification notification-${type}`;

        // Ícones padrão por tipo
        const defaultIcons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle',
            loading: 'fas fa-spinner fa-spin'
        };

        const notificationIcon = icon || defaultIcons[type];

        let html = `
            <div class="notification-header">
                <div class="notification-title">
                    ${notificationIcon ? `<i class="${notificationIcon}"></i>` : ''}
                    ${title || this.getDefaultTitle(type)}
                </div>
                <button class="notification-close" onclick="notificationManager.hide('${id}')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        if (message) {
            html += `<div class="notification-message">${message}</div>`;
        }

        if (actions.length > 0) {
            html += '<div class="notification-actions">';
            actions.forEach(action => {
                html += `
                    <button class="notification-btn ${action.primary ? 'primary' : ''}" 
                            onclick="${action.callback}">
                        ${action.label}
                    </button>
                `;
            });
            html += '</div>';
        }

        if (showProgress && !persistent && duration > 0) {
            html += '<div class="notification-progress"></div>';
        }

        notification.innerHTML = html;

        // Configurar auto-hide
        if (!persistent && duration > 0) {
            const progressBar = notification.querySelector('.notification-progress');
            if (progressBar) {
                progressBar.style.width = '100%';
                setTimeout(() => {
                    progressBar.style.width = '0%';
                    progressBar.style.transition = `width ${duration}ms linear`;
                }, 100);
            }

            setTimeout(() => {
                this.hide(id);
            }, duration);
        }

        return { id, element: notification, type, persistent };
    }

    /**
     * Adiciona notificação ao container
     */
    addNotification(notification) {
        // Remover notificações antigas se exceder o limite
        while (this.notifications.length >= this.maxNotifications) {
            const oldest = this.notifications.shift();
            this.hide(oldest.id, false);
        }

        this.notifications.push(notification);
        this.container.appendChild(notification.element);

        // Animar entrada
        setTimeout(() => {
            notification.element.classList.add('show');
        }, 10);

        // Adicionar animação baseada no tipo
        if (notification.type === 'success') {
            notification.element.classList.add('bounce-animation');
        } else if (notification.type === 'error') {
            notification.element.classList.add('shake-animation');
        }
    }

    /**
     * Esconde uma notificação
     */
    hide(id, animate = true) {
        const notification = this.notifications.find(n => n.id === id);
        if (!notification) return;

        if (animate) {
            notification.element.classList.add('hide');
            setTimeout(() => {
                this.removeNotification(id);
            }, 300);
        } else {
            this.removeNotification(id);
        }
    }

    /**
     * Remove notificação do DOM e array
     */
    removeNotification(id) {
        const index = this.notifications.findIndex(n => n.id === id);
        if (index === -1) return;

        const notification = this.notifications[index];
        if (notification.element.parentNode) {
            notification.element.parentNode.removeChild(notification.element);
        }
        this.notifications.splice(index, 1);
    }

    /**
     * Retorna título padrão por tipo
     */
    getDefaultTitle(type) {
        const titles = {
            success: 'Sucesso',
            error: 'Erro',
            warning: 'Atenção',
            info: 'Informação',
            loading: 'Carregando...'
        };
        return titles[type] || 'Notificação';
    }

    /**
     * Limpa todas as notificações
     */
    clear() {
        this.notifications.forEach(notification => {
            this.hide(notification.id, false);
        });
    }

    /**
     * Métodos de conveniência
     */
    success(message, options = {}) {
        return this.show({ ...options, type: 'success', message });
    }

    error(message, options = {}) {
        return this.show({ ...options, type: 'error', message, duration: 8000 });
    }

    warning(message, options = {}) {
        return this.show({ ...options, type: 'warning', message, duration: 6000 });
    }

    info(message, options = {}) {
        return this.show({ ...options, type: 'info', message });
    }

    loading(message, options = {}) {
        return this.show({ 
            ...options, 
            type: 'loading', 
            message, 
            persistent: true,
            showProgress: false 
        });
    }

    /**
     * Mostra confirmação com callback
     */
    confirm(options) {
        const {
            title = 'Confirmação',
            message,
            confirmText = 'Confirmar',
            cancelText = 'Cancelar',
            onConfirm,
            onCancel,
            type = 'warning'
        } = options;

        return this.show({
            type,
            title,
            message,
            persistent: true,
            actions: [
                {
                    label: cancelText,
                    callback: `notificationManager.handleConfirmAction('${Date.now()}', 'cancel', ${onCancel ? onCancel.toString() : 'null'})`
                },
                {
                    label: confirmText,
                    primary: true,
                    callback: `notificationManager.handleConfirmAction('${Date.now()}', 'confirm', ${onConfirm ? onConfirm.toString() : 'null'})`
                }
            ]
        });
    }

    /**
     * Manipula ações de confirmação
     */
    handleConfirmAction(id, action, callback) {
        this.hide(id);
        if (callback && typeof callback === 'function') {
            callback(action === 'confirm');
        }
    }

    /**
     * Mostra progresso de operação
     */
    showProgress(options) {
        const {
            title = 'Processando...',
            message,
            progress = 0,
            showPercentage = true
        } = options;

        const id = this.loading(message, { title });
        const notification = this.notifications.find(n => n.id === id);
        
        if (notification && showPercentage) {
            const progressText = notification.element.querySelector('.notification-message');
            if (progressText) {
                progressText.innerHTML = `${message} (${Math.round(progress)}%)`;
            }
        }

        return id;
    }

    /**
     * Atualiza progresso
     */
    updateProgress(id, progress, message) {
        const notification = this.notifications.find(n => n.id === id);
        if (!notification) return;

        const progressText = notification.element.querySelector('.notification-message');
        if (progressText && message) {
            progressText.innerHTML = `${message} (${Math.round(progress)}%)`;
        }
    }
}

// Instância global do gerenciador de notificações
const notificationManager = new NotificationManager();

// Função de conveniência para compatibilidade com código existente
function showToast(message, type = 'info', options = {}) {
    return notificationManager.show({
        ...options,
        type,
        message
    });
}

// Exportar para uso global
window.notificationManager = notificationManager;
window.showToast = showToast;

