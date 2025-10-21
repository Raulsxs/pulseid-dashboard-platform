# 📊 PulseID Dashboard Platform

Bem-vindo ao repositório da **PulseID Dashboard Platform**! Esta plataforma foi desenvolvida para oferecer uma solução robusta e intuitiva para a visualização e gestão de dashboards, com funcionalidades avançadas de Inteligência Artificial para auxiliar na análise e compreensão dos dados.

## ✨ Funcionalidades Principais

-   **Gestão Completa**: CRUD de Clientes, Usuários e Dashboards.
-   **Interface Administrativa**: Painel completo para gerenciamento de usuários, clientes e dashboards.
-   **Interface do Usuário Final**: Área dedicada para visualização de dashboards, com busca, filtros, favoritos e dashboards recentes.
-   **Briefing Detalhado de Dashboards**: Campos para contexto do negócio, objetivo, metas e descrição dos dados no cadastro de dashboards.
-   **Agente de IA Global (Educativo)**: Chatbot na página inicial que responde a perguntas sobre mais de 100 indicadores de mercado, com explicações simplificadas para gestores.
-   **Agente de IA Contextual (Analítico)**: Chatbot dentro do modal de visualização de cada dashboard, capaz de analisar visualmente o briefing do dashboard e responder a perguntas sobre os dados apresentados.
-   **Visualização Otimizada**: Modal de visualização de dashboards em tela quase cheia, com header minimalista para máxima imersão.
-   **Sistema de Permissões**: Controle granular de acesso a dashboards por usuário.
-   **Logs de Atividade**: Registro de ações importantes para auditoria.
-   **Design Profissional**: Identidade visual da PulseID aplicada, com foco em usabilidade e experiência do usuário.

## 🚀 Como Começar

Siga estas instruções para configurar e executar a plataforma localmente.

### Pré-requisitos

Certifique-se de ter o seguinte instalado em sua máquina:
-   Python 3.9+ (recomendado Python 3.11)
-   `pip` (gerenciador de pacotes do Python)
-   `git` (sistema de controle de versão)

### 1. Clonar o Repositório

Abra seu terminal e execute o comando:

```bash
git clone https://github.com/Raulsxs/pulseid-dashboard-platform.git
cd pulseid-dashboard-platform
```

### 2. Configurar Ambiente Virtual

É altamente recomendável usar um ambiente virtual para isolar as dependências do projeto:

```bash
python3.11 -m venv venv
source venv/bin/activate  # No Windows, use `.\venv\Scripts\activate`
```

### 3. Instalar Dependências

Com o ambiente virtual ativado, instale as bibliotecas necessárias:

```bash
pip install -r requirements.txt
```

### 4. Configurar Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto (ou defina as variáveis diretamente no ambiente) com as seguintes informações:

```dotenv
# Variáveis de Configuração do Flask
FLASK_APP=src/main.py
FLASK_ENV=development # Use 'production' para ambiente de produção
SECRET_KEY='sua_chave_secreta_aqui' # Altere para uma chave segura e aleatória

# Configuração do Banco de Dados (SQLite padrão)
DATABASE_URL='sqlite:///instance/pulse.db'

# Configuração da API OpenAI para os Agentes de IA
OPENAI_API_KEY='sua_chave_da_api_openai_aqui'
```

**Observação sobre o Banco de Dados:**
Por padrão, a plataforma utiliza SQLite (`sqlite:///instance/pulse.db`). Se desejar usar MySQL, configure a `DATABASE_URL` para `mysql+pymysql://user:password@host/dbname` e certifique-se de que `pymysql` esteja no `requirements.txt`.

### 5. Inicializar o Banco de Dados

Execute as migrações do banco de dados para criar as tabelas:

```bash
flask db init
flask db migrate -m "Initial migration"
flask db upgrade
```

### 6. Executar a Aplicação

Com todas as configurações prontas, você pode iniciar o servidor Flask:

```bash
flask run
```

O servidor estará disponível em `http://127.0.0.1:5000` (ou outra porta, dependendo da configuração).

## 👨‍💻 Uso da Plataforma

### Login

-   **Administrador Padrão:**
    -   **Email:** `admin@pulse.com`
    -   **Senha:** `admin123`

    *Recomendamos alterar a senha do administrador após o primeiro login.* 

### Área Administrativa

Acesse `/admin.html` para gerenciar:
-   **Clientes**: Cadastre e edite informações de clientes.
-   **Usuários**: Crie e gerencie usuários, associando-os a clientes.
-   **Dashboards**: Cadastre novos dashboards, incluindo o briefing detalhado, URL do Power BI, e gerencie permissões de acesso por usuário.

### Área do Usuário Final

Acesse `/user-home.html` para:
-   Visualizar os dashboards aos quais o usuário tem acesso.
-   Utilizar a busca e filtros para encontrar dashboards específicos.
-   Marcar dashboards como favoritos e ver os acessados recentemente.

### Agentes de IA

-   **Agente Global (Educativo)**: Ícone de chatbot flutuante na página inicial. Faça perguntas sobre indicadores de mercado (ex: "O que é LTV?").
-   **Agente Contextual (Analítico)**: Dentro do modal de visualização de um dashboard, clique no botão "Perguntar à IA". Faça perguntas sobre o contexto do dashboard ou os dados que ele apresenta.

## 🤝 Contribuição

Contribuições são bem-vindas! Sinta-se à vontade para abrir issues, sugerir melhorias ou enviar pull requests.

## 📄 Licença

Este projeto está licenciado sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

---

**Desenvolvido com ❤️ pela equipe PulseID**

