// Chatbot Pulse AI - Assistente Virtual Global
class PulseChatbot {
    constructor() {
        this.isOpen = false;
        this.messages = [];
        this.init();
    }

    init() {
        this.createChatbotHTML();
        this.attachEventListeners();
        this.loadWelcomeMessage();
    }

    createChatbotHTML() {
        const chatbotHTML = `
            <!-- Botão flutuante do chatbot -->
            <div id="chatbot-button" class="chatbot-button">
                <i class="fas fa-robot"></i>
                <span class="chatbot-badge">AI</span>
            </div>

            <!-- Container do chatbot -->
            <div id="chatbot-container" class="chatbot-container" style="display: none;">
                <div class="chatbot-header">
                    <div class="chatbot-header-info">
                        <div class="chatbot-avatar">
                            <i class="fas fa-robot"></i>
                        </div>
                        <div>
                            <h3 class="chatbot-title">Pulse AI</h3>
                            <p class="chatbot-status">
                                <span class="status-dot"></span>
                                Online
                            </p>
                        </div>
                    </div>
                    <button class="chatbot-close" id="chatbot-close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <div class="chatbot-messages" id="chatbot-messages">
                    <!-- Mensagens aparecerão aqui -->
                </div>

                <div class="chatbot-quick-questions">
                    <button class="quick-question-btn" data-question="O que é LTV?">
                        💰 O que é LTV?
                    </button>
                    <button class="quick-question-btn" data-question="Como calcular ROI?">
                        📊 Como calcular ROI?
                    </button>
                    <button class="quick-question-btn" data-question="O que é CAC?">
                        📈 O que é CAC?
                    </button>
                    <button class="quick-question-btn" data-question="Quais dashboards tenho acesso?">
                        📱 Meus dashboards
                    </button>
                </div>

                <div class="chatbot-input-container">
                    <input 
                        type="text" 
                        id="chatbot-input" 
                        class="chatbot-input" 
                        placeholder="Digite sua pergunta..."
                        autocomplete="off"
                    >
                    <button class="chatbot-send" id="chatbot-send">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>

                <div class="chatbot-typing" id="chatbot-typing" style="display: none;">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', chatbotHTML);
    }

    attachEventListeners() {
        // Botão de abrir/fechar
        document.getElementById('chatbot-button').addEventListener('click', () => {
            this.toggleChatbot();
        });

        document.getElementById('chatbot-close').addEventListener('click', () => {
            this.toggleChatbot();
        });

        // Enviar mensagem
        document.getElementById('chatbot-send').addEventListener('click', () => {
            this.sendMessage();
        });

        document.getElementById('chatbot-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });

        // Perguntas rápidas
        document.querySelectorAll('.quick-question-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const question = btn.dataset.question;
                document.getElementById('chatbot-input').value = question;
                this.sendMessage();
            });
        });
    }

    toggleChatbot() {
        this.isOpen = !this.isOpen;
        const container = document.getElementById('chatbot-container');
        const button = document.getElementById('chatbot-button');

        if (this.isOpen) {
            container.style.display = 'flex';
            button.style.display = 'none';
            // Focar no input
            setTimeout(() => {
                document.getElementById('chatbot-input').focus();
            }, 100);
        } else {
            container.style.display = 'none';
            button.style.display = 'flex';
        }
    }

    loadWelcomeMessage() {
        const welcomeMessage = {
            type: 'bot',
            text: 'Olá! 👋 Sou a Pulse AI, sua assistente virtual de Business Intelligence!\n\nPosso te ajudar a:\n• Explicar indicadores e métricas\n• Entender seus dashboards\n• Responder dúvidas sobre BI\n\nO que você gostaria de saber?',
            timestamp: new Date()
        };
        this.messages.push(welcomeMessage);
        this.renderMessages();
    }

    async sendMessage() {
        const input = document.getElementById('chatbot-input');
        const message = input.value.trim();

        if (!message) return;

        // Adicionar mensagem do usuário
        this.messages.push({
            type: 'user',
            text: message,
            timestamp: new Date()
        });
        this.renderMessages();

        // Limpar input
        input.value = '';

        // Mostrar indicador de digitação
        this.showTyping();

        try {
            // Chamar API do assistente
            const response = await fetch('/api/ai/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ message })
            });

            if (!response.ok) {
                throw new Error('Erro ao enviar mensagem');
            }

            const data = await response.json();

            // Adicionar resposta do bot
            this.messages.push({
                type: 'bot',
                text: data.message,
                timestamp: new Date()
            });

        } catch (error) {
            console.error('Erro no chatbot:', error);
            this.messages.push({
                type: 'bot',
                text: 'Desculpe, ocorreu um erro ao processar sua mensagem. Por favor, tente novamente.',
                timestamp: new Date()
            });
        } finally {
            this.hideTyping();
            this.renderMessages();
        }
    }

    renderMessages() {
        const messagesContainer = document.getElementById('chatbot-messages');
        messagesContainer.innerHTML = '';

        this.messages.forEach(msg => {
            const messageDiv = document.createElement('div');
            messageDiv.className = `chatbot-message ${msg.type}`;

            const bubbleDiv = document.createElement('div');
            bubbleDiv.className = 'message-bubble';
            
            // Converter quebras de linha em <br>
            const formattedText = msg.text.replace(/\n/g, '<br>');
            bubbleDiv.innerHTML = formattedText;

            messageDiv.appendChild(bubbleDiv);
            messagesContainer.appendChild(messageDiv);
        });

        // Scroll para a última mensagem
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    showTyping() {
        document.getElementById('chatbot-typing').style.display = 'flex';
    }

    hideTyping() {
        document.getElementById('chatbot-typing').style.display = 'none';
    }
}

// Função para inicializar o chatbot
function initChatbot() {
    const token = localStorage.getItem('token');
    if (token && !window.pulseChatbotInstance) {
        window.pulseChatbotInstance = new PulseChatbot();
    }
}

// Inicializar chatbot quando o DOM estiver pronto
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChatbot);
} else {
    // DOM já está pronto, inicializar imediatamente
    initChatbot();
}
