/**
 * Dashboard AI Chat Component
 * Agente de IA contextual para análise de dashboards
 */

class DashboardAIChat {
    constructor(dashboardId) {
        this.dashboardId = dashboardId;
        this.isOpen = false;
        this.messages = [];
        this.isLoading = false;
        this.init();
    }

    init() {
        // Cria o HTML do chat
        this.createChatHTML();
        
        // Adiciona event listeners
        document.getElementById('dashboardAIChatToggle')?.addEventListener('click', () => this.toggle());
        document.getElementById('dashboardAIChatClose')?.addEventListener('click', () => this.close());
        document.getElementById('dashboardAIChatSend')?.addEventListener('click', () => this.sendMessage());
        
        // Enter para enviar mensagem
        document.getElementById('dashboardAIChatInput')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
    }

    createChatHTML() {
        // Verifica se o elemento já existe
        if (document.getElementById('dashboardAIChat')) return;

        const chatHTML = `
            <div id="dashboardAIChat" class="dashboard-ai-chat">
                <div class="dashboard-ai-chat-header">
                    <div class="dashboard-ai-chat-title">
                        <i class="fas fa-robot me-2"></i>
                        Assistente de Análise
                    </div>
                    <button id="dashboardAIChatClose" class="btn-close-small">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div id="dashboardAIChatMessages" class="dashboard-ai-chat-messages">
                    <div class="ai-message">
                        <div class="ai-message-content">
                            Olá! Sou seu assistente de análise. Posso ajudá-lo a entender melhor os dados deste dashboard. 
                            Faça uma pergunta sobre os dados, métricas ou insights que você gostaria de explorar.
                        </div>
                    </div>
                </div>
                <div class="dashboard-ai-chat-input-area">
                    <textarea id="dashboardAIChatInput" class="dashboard-ai-chat-input" 
                        placeholder="Faça uma pergunta sobre este dashboard..." rows="2"></textarea>
                    <button id="dashboardAIChatSend" class="btn btn-primary btn-sm">
                        <i class="fas fa-paper-plane me-1"></i>
                        Enviar
                    </button>
                </div>
            </div>
            
            <button id="dashboardAIChatToggle" class="dashboard-ai-chat-toggle" title="Assistente de Análise">
                <i class="fas fa-robot"></i>
            </button>
        `;

        // Insere o HTML no final do body
        document.body.insertAdjacentHTML('beforeend', chatHTML);
        
        // Adiciona CSS se não existir
        if (!document.getElementById('dashboardAIChatStyles')) {
            const style = document.createElement('style');
            style.id = 'dashboardAIChatStyles';
            style.textContent = this.getStyles();
            document.head.appendChild(style);
        }
    }

    getStyles() {
        return `
            .dashboard-ai-chat-toggle {
                position: fixed;
                bottom: 20px;
                right: 20px;
                width: 60px;
                height: 60px;
                border-radius: 50%;
                background: linear-gradient(135deg, #0066cc 0%, #0052a3 100%);
                color: white;
                border: none;
                cursor: pointer;
                font-size: 24px;
                box-shadow: 0 4px 12px rgba(0, 102, 204, 0.4);
                transition: all 0.3s ease;
                z-index: 999;
            }

            .dashboard-ai-chat-toggle:hover {
                transform: scale(1.1);
                box-shadow: 0 6px 16px rgba(0, 102, 204, 0.6);
            }

            .dashboard-ai-chat {
                position: fixed;
                bottom: 90px;
                right: 20px;
                width: 400px;
                height: 500px;
                background: white;
                border-radius: 12px;
                box-shadow: 0 5px 40px rgba(0, 0, 0, 0.16);
                display: flex;
                flex-direction: column;
                z-index: 1000;
                animation: slideUp 0.3s ease;
            }

            @keyframes slideUp {
                from {
                    opacity: 0;
                    transform: translateY(20px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }

            .dashboard-ai-chat-header {
                padding: 16px;
                background: linear-gradient(135deg, #0066cc 0%, #0052a3 100%);
                color: white;
                border-radius: 12px 12px 0 0;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }

            .dashboard-ai-chat-title {
                font-weight: 600;
                font-size: 14px;
            }

            .btn-close-small {
                background: none;
                border: none;
                color: white;
                font-size: 18px;
                cursor: pointer;
                padding: 0;
                width: 24px;
                height: 24px;
                display: flex;
                align-items: center;
                justify-content: center;
            }

            .btn-close-small:hover {
                opacity: 0.8;
            }

            .dashboard-ai-chat-messages {
                flex: 1;
                overflow-y: auto;
                padding: 16px;
                background: #f9f9f9;
            }

            .ai-message, .user-message {
                margin-bottom: 12px;
                display: flex;
                animation: fadeIn 0.3s ease;
            }

            @keyframes fadeIn {
                from {
                    opacity: 0;
                    transform: translateY(10px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }

            .ai-message {
                justify-content: flex-start;
            }

            .user-message {
                justify-content: flex-end;
            }

            .ai-message-content, .user-message-content {
                max-width: 80%;
                padding: 10px 14px;
                border-radius: 8px;
                font-size: 13px;
                line-height: 1.4;
            }

            .ai-message-content {
                background: white;
                border: 1px solid #e0e0e0;
                color: #333;
            }

            .user-message-content {
                background: #0066cc;
                color: white;
            }

            .ai-loading {
                display: flex;
                align-items: center;
                gap: 4px;
            }

            .ai-loading span {
                width: 6px;
                height: 6px;
                background: #0066cc;
                border-radius: 50%;
                animation: bounce 1.4s infinite;
            }

            .ai-loading span:nth-child(2) {
                animation-delay: 0.2s;
            }

            .ai-loading span:nth-child(3) {
                animation-delay: 0.4s;
            }

            @keyframes bounce {
                0%, 80%, 100% {
                    opacity: 0.5;
                    transform: translateY(0);
                }
                40% {
                    opacity: 1;
                    transform: translateY(-8px);
                }
            }

            .dashboard-ai-chat-input-area {
                padding: 12px;
                border-top: 1px solid #e0e0e0;
                display: flex;
                gap: 8px;
            }

            .dashboard-ai-chat-input {
                flex: 1;
                border: 1px solid #ddd;
                border-radius: 6px;
                padding: 8px 12px;
                font-size: 13px;
                font-family: inherit;
                resize: none;
            }

            .dashboard-ai-chat-input:focus {
                outline: none;
                border-color: #0066cc;
                box-shadow: 0 0 0 3px rgba(0, 102, 204, 0.1);
            }

            @media (max-width: 768px) {
                .dashboard-ai-chat {
                    width: 90vw;
                    height: 60vh;
                    right: 5vw;
                    bottom: 80px;
                }

                .ai-message-content, .user-message-content {
                    max-width: 90%;
                }
            }
        `;
    }

    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }

    open() {
        const chatElement = document.getElementById('dashboardAIChat');
        if (chatElement) {
            chatElement.style.display = 'flex';
            this.isOpen = true;
            document.getElementById('dashboardAIChatInput')?.focus();
        }
    }

    close() {
        const chatElement = document.getElementById('dashboardAIChat');
        if (chatElement) {
            chatElement.style.display = 'none';
            this.isOpen = false;
        }
    }

    async sendMessage() {
        const input = document.getElementById('dashboardAIChatInput');
        const message = input.value.trim();

        if (!message || this.isLoading) return;

        // Adiciona mensagem do usuário
        this.addMessage(message, 'user');
        input.value = '';

        // Mostra loading
        this.isLoading = true;
        this.addLoadingMessage();

        try {
            // Chama a API
            const response = await fetch(`/api/dashboards/${this.dashboardId}/ai-analysis`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ question: message })
            });

            const data = await response.json();

            // Remove loading
            this.removeLoadingMessage();

            if (!response.ok) {
                throw new Error(data.error || 'Erro ao processar pergunta');
            }

            // Adiciona resposta da IA
            this.addMessage(data.response, 'ai');

        } catch (error) {
            console.error('Erro:', error);
            this.removeLoadingMessage();
            this.addMessage('Desculpe, ocorreu um erro ao processar sua pergunta. Tente novamente.', 'ai');
        } finally {
            this.isLoading = false;
        }
    }

    addMessage(content, sender) {
        const messagesContainer = document.getElementById('dashboardAIChatMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = sender === 'user' ? 'user-message' : 'ai-message';

        const contentDiv = document.createElement('div');
        contentDiv.className = sender === 'user' ? 'user-message-content' : 'ai-message-content';
        contentDiv.textContent = content;

        messageDiv.appendChild(contentDiv);
        messagesContainer.appendChild(messageDiv);

        // Scroll para o final
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    addLoadingMessage() {
        const messagesContainer = document.getElementById('dashboardAIChatMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = 'ai-message';
        messageDiv.id = 'loadingMessage';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'ai-message-content ai-loading';
        contentDiv.innerHTML = '<span></span><span></span><span></span>';

        messageDiv.appendChild(contentDiv);
        messagesContainer.appendChild(messageDiv);

        // Scroll para o final
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    removeLoadingMessage() {
        const loadingMessage = document.getElementById('loadingMessage');
        if (loadingMessage) {
            loadingMessage.remove();
        }
    }
}

// Inicializa o chat quando a página carrega
document.addEventListener('DOMContentLoaded', function() {
    // Obtém o ID do dashboard da URL ou do elemento
    const dashboardId = new URLSearchParams(window.location.search).get('id') || 
                       document.body.getAttribute('data-dashboard-id');
    
    if (dashboardId) {
        window.dashboardAIChat = new DashboardAIChat(dashboardId);
    }
});

