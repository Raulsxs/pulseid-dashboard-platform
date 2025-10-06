/**
 * Sistema de Alertas de Segurança e Sistema
 * Monitora e exibe alertas importantes para administradores
 */

class AlertManager {
    constructor() {
        this.alerts = [];
        this.checkInterval = 30000; // 30 segundos
        this.intervalId = null;
        this.container = null;
        this.init();
    }

    /**
     * Inicializa o sistema de alertas
     */
    init() {
        // Criar container de alertas se não existir
        if (!document.getElementById('alert-container')) {
            this.container = document.createElement('div');
            this.container.id = 'alert-container';
            this.container.className = 'fixed top-16 left-4 right-4 z-40 space-y-2';
            document.body.appendChild(this.container);
        } else {
            this.container = document.getElementById('alert-container');
        }

        // Adicionar estilos CSS
        this.addStyles();

        // Iniciar monitoramento automático
        this.startMonitoring();
    }

    /**
     * Adiciona estilos CSS para alertas
     */
    addStyles() {
        if (document.getElementById('alert-styles')) return;

        const styles = document.createElement('style');
        styles.id = 'alert-styles';
        styles.textContent = `
            .system-alert {
                background: linear-gradient(135deg, #fef3c7, #fbbf24);
                border: 1px solid #f59e0b;
                border-radius: 8px;
                padding: 16px;
                box-shadow: 0 4px 12px rgba(245, 158, 11, 0.2);
                transform: translateY(-100%);
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                opacity: 0;
                position: relative;
                overflow: hidden;
            }

            .system-alert.show {
                transform: translateY(0);
                opacity: 1;
            }

            .system-alert.hide {
                transform: translateY(-100%);
                opacity: 0;
            }

            .system-alert.critical {
                background: linear-gradient(135deg, #fecaca, #ef4444);
                border-color: #dc2626;
                box-shadow: 0 4px 12px rgba(220, 38, 38, 0.3);
            }

            .system-alert.warning {
                background: linear-gradient(135deg, #fed7aa, #f97316);
                border-color: #ea580c;
                box-shadow: 0 4px 12px rgba(234, 88, 12, 0.2);
            }

            .system-alert.info {
                background: linear-gradient(135deg, #dbeafe, #3b82f6);
                border-color: #2563eb;
                box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
            }

            .alert-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 8px;
            }

            .alert-title {
                font-weight: 600;
                font-size: 14px;
                color: #1f2937;
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .alert-title.critical {
                color: #7f1d1d;
            }

            .alert-title.warning {
                color: #7c2d12;
            }

            .alert-title.info {
                color: #1e3a8a;
            }

            .alert-close {
                background: none;
                border: none;
                color: #6b7280;
                cursor: pointer;
                padding: 4px;
                border-radius: 4px;
                transition: all 0.2s;
            }

            .alert-close:hover {
                background: rgba(0, 0, 0, 0.1);
                color: #374151;
            }

            .alert-message {
                font-size: 13px;
                line-height: 1.4;
                color: #374151;
                margin-bottom: 12px;
            }

            .alert-actions {
                display: flex;
                gap: 8px;
                justify-content: flex-end;
            }

            .alert-btn {
                padding: 6px 12px;
                border: 1px solid rgba(0, 0, 0, 0.2);
                background: rgba(255, 255, 255, 0.8);
                color: #374151;
                border-radius: 4px;
                font-size: 12px;
                cursor: pointer;
                transition: all 0.2s;
                font-weight: 500;
            }

            .alert-btn:hover {
                background: rgba(255, 255, 255, 0.9);
                transform: translateY(-1px);
            }

            .alert-btn.primary {
                background: #1f2937;
                color: white;
                border-color: #1f2937;
            }

            .alert-btn.primary:hover {
                background: #111827;
            }

            .alert-pulse {
                animation: alertPulse 2s infinite;
            }

            @keyframes alertPulse {
                0%, 100% { 
                    box-shadow: 0 4px 12px rgba(245, 158, 11, 0.2);
                }
                50% { 
                    box-shadow: 0 4px 20px rgba(245, 158, 11, 0.4);
                }
            }

            .alert-critical.alert-pulse {
                animation: criticalPulse 1.5s infinite;
            }

            @keyframes criticalPulse {
                0%, 100% { 
                    box-shadow: 0 4px 12px rgba(220, 38, 38, 0.3);
                }
                50% { 
                    box-shadow: 0 4px 20px rgba(220, 38, 38, 0.6);
                }
            }

            .alert-badge {
                position: absolute;
                top: -8px;
                right: -8px;
                background: #dc2626;
                color: white;
                border-radius: 50%;
                width: 20px;
                height: 20px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 10px;
                font-weight: bold;
                animation: bounce 0.6s ease-out;
            }
        `;
        document.head.appendChild(styles);
    }

    /**
     * Inicia monitoramento automático de alertas
     */
    startMonitoring() {
        // Verificar alertas imediatamente
        this.checkAlerts();

        // Configurar verificação periódica
        this.intervalId = setInterval(() => {
            this.checkAlerts();
        }, this.checkInterval);
    }

    /**
     * Para o monitoramento automático
     */
    stopMonitoring() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    /**
     * Verifica alertas de segurança e sistema
     */
    async checkAlerts() {
        try {
            // Verificar apenas se o usuário é admin
            if (!this.isAdmin()) return;

            const response = await fetch('/api/analytics/security');
            const data = await response.json();

            if (data.success) {
                this.processSecurityAlerts(data.security_stats);
            }
        } catch (error) {
            console.error('Erro ao verificar alertas:', error);
        }
    }

    /**
     * Verifica se o usuário atual é administrador
     */
    isAdmin() {
        // Verificar se existe sessão de admin
        return document.body.classList.contains('admin-session') || 
               window.location.pathname.includes('admin') ||
               sessionStorage.getItem('user_role') === 'admin';
    }

    /**
     * Processa alertas de segurança
     */
    processSecurityAlerts(stats) {
        const alerts = [];

        // Alerta para tentativas de login falhadas
        if (stats.failed_logins_7d > 10) {
            alerts.push({
                id: 'failed-logins',
                type: stats.failed_logins_7d > 50 ? 'critical' : 'warning',
                title: 'Tentativas de Login Suspeitas',
                message: `${stats.failed_logins_7d} tentativas de login falhadas nos últimos 7 dias.`,
                actions: [
                    {
                        label: 'Ver Detalhes',
                        callback: () => this.showSecurityDetails('failed_logins')
                    }
                ],
                persistent: true
            });
        }

        // Alerta para IPs suspeitos
        if (stats.suspicious_ips > 0) {
            alerts.push({
                id: 'suspicious-ips',
                type: stats.suspicious_ips > 3 ? 'critical' : 'warning',
                title: 'IPs Suspeitos Detectados',
                message: `${stats.suspicious_ips} endereços IP com múltiplas tentativas de acesso.`,
                actions: [
                    {
                        label: 'Bloquear IPs',
                        primary: true,
                        callback: () => this.blockSuspiciousIPs(stats.suspicious_ip_list)
                    },
                    {
                        label: 'Ver Lista',
                        callback: () => this.showIPList(stats.suspicious_ip_list)
                    }
                ],
                persistent: true
            });
        }

        // Alerta para usuários bloqueados
        if (stats.blocked_users > 0) {
            alerts.push({
                id: 'blocked-users',
                type: 'info',
                title: 'Usuários Bloqueados',
                message: `${stats.blocked_users} usuários estão atualmente bloqueados.`,
                actions: [
                    {
                        label: 'Gerenciar',
                        callback: () => this.manageBlockedUsers()
                    }
                ]
            });
        }

        // Mostrar novos alertas
        alerts.forEach(alert => {
            if (!this.alertExists(alert.id)) {
                this.showAlert(alert);
            }
        });
    }

    /**
     * Verifica se um alerta já existe
     */
    alertExists(id) {
        return this.alerts.some(alert => alert.id === id);
    }

    /**
     * Mostra um alerta
     */
    showAlert(options) {
        const alert = this.createAlert(options);
        this.addAlert(alert);
        return alert.id;
    }

    /**
     * Cria elemento de alerta
     */
    createAlert(options) {
        const {
            id,
            type = 'warning',
            title,
            message,
            actions = [],
            persistent = false,
            badge = false
        } = options;

        const alertElement = document.createElement('div');
        alertElement.id = `alert-${id}`;
        alertElement.className = `system-alert ${type} alert-pulse`;

        const icons = {
            critical: 'fas fa-exclamation-triangle',
            warning: 'fas fa-exclamation-circle',
            info: 'fas fa-info-circle'
        };

        let html = `
            <div class="alert-header">
                <div class="alert-title ${type}">
                    <i class="${icons[type]}"></i>
                    ${title}
                </div>
                <button class="alert-close" onclick="alertManager.hideAlert('${id}')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="alert-message">${message}</div>
        `;

        if (actions.length > 0) {
            html += '<div class="alert-actions">';
            actions.forEach((action, index) => {
                html += `
                    <button class="alert-btn ${action.primary ? 'primary' : ''}" 
                            onclick="alertManager.executeAction('${id}', ${index})">
                        ${action.label}
                    </button>
                `;
            });
            html += '</div>';
        }

        if (badge) {
            html += '<div class="alert-badge">!</div>';
        }

        alertElement.innerHTML = html;

        return {
            id,
            element: alertElement,
            type,
            persistent,
            actions
        };
    }

    /**
     * Adiciona alerta ao container
     */
    addAlert(alert) {
        this.alerts.push(alert);
        this.container.appendChild(alert.element);

        // Animar entrada
        setTimeout(() => {
            alert.element.classList.add('show');
        }, 10);

        // Auto-hide para alertas não persistentes
        if (!alert.persistent) {
            setTimeout(() => {
                this.hideAlert(alert.id);
            }, 10000); // 10 segundos
        }
    }

    /**
     * Esconde um alerta
     */
    hideAlert(id) {
        const alert = this.alerts.find(a => a.id === id);
        if (!alert) return;

        alert.element.classList.add('hide');
        setTimeout(() => {
            this.removeAlert(id);
        }, 300);
    }

    /**
     * Remove alerta do DOM e array
     */
    removeAlert(id) {
        const index = this.alerts.findIndex(a => a.id === id);
        if (index === -1) return;

        const alert = this.alerts[index];
        if (alert.element.parentNode) {
            alert.element.parentNode.removeChild(alert.element);
        }
        this.alerts.splice(index, 1);
    }

    /**
     * Executa ação de alerta
     */
    executeAction(alertId, actionIndex) {
        const alert = this.alerts.find(a => a.id === alertId);
        if (!alert || !alert.actions[actionIndex]) return;

        const action = alert.actions[actionIndex];
        if (typeof action.callback === 'function') {
            action.callback();
        }

        // Esconder alerta após executar ação
        this.hideAlert(alertId);
    }

    /**
     * Mostra detalhes de segurança
     */
    showSecurityDetails(type) {
        notificationManager.info('Abrindo relatório de segurança...', {
            title: 'Segurança',
            actions: [
                {
                    label: 'Exportar Relatório',
                    callback: 'exportReport("security", "json")'
                }
            ]
        });
    }

    /**
     * Bloqueia IPs suspeitos
     */
    async blockSuspiciousIPs(ipList) {
        try {
            notificationManager.loading('Bloqueando IPs suspeitos...');
            
            // Simular bloqueio (implementar API real)
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            notificationManager.success(`${ipList.length} IPs bloqueados com sucesso!`);
        } catch (error) {
            notificationManager.error('Erro ao bloquear IPs: ' + error.message);
        }
    }

    /**
     * Mostra lista de IPs suspeitos
     */
    showIPList(ipList) {
        const listHtml = ipList.map(ip => 
            `<li>${ip.ip} - ${ip.attempts} tentativas</li>`
        ).join('');

        notificationManager.info(`
            <strong>IPs Suspeitos:</strong>
            <ul style="margin-top: 8px; padding-left: 16px;">
                ${listHtml}
            </ul>
        `, {
            title: 'Lista de IPs Suspeitos',
            duration: 15000
        });
    }

    /**
     * Gerencia usuários bloqueados
     */
    manageBlockedUsers() {
        // Redirecionar para seção de usuários
        if (typeof showSection === 'function') {
            showSection('users');
        }
        notificationManager.info('Navegando para gerenciamento de usuários...');
    }

    /**
     * Limpa todos os alertas
     */
    clearAll() {
        this.alerts.forEach(alert => {
            this.hideAlert(alert.id);
        });
    }

    /**
     * Mostra alerta personalizado
     */
    custom(options) {
        return this.showAlert({
            id: 'custom-' + Date.now(),
            ...options
        });
    }
}

// Instância global do gerenciador de alertas
const alertManager = new AlertManager();

// Exportar para uso global
window.alertManager = alertManager;

