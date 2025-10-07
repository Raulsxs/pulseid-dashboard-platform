from flask import Blueprint, request, jsonify, session
from models.user import db, User
from models.dashboard import Dashboard
from models.dashboard_view import DashboardView
import os
import requests
from datetime import datetime, timedelta

ai_assistant_bp = Blueprint('ai_assistant', __name__)

# Configuração da API OpenAI
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
OPENAI_API_BASE = os.getenv('OPENAI_API_BASE', 'https://api.openai.com/v1')

def call_openai_api(messages, temperature=0.7, max_tokens=500):
    """Chama a API da OpenAI usando requests"""
    try:
        headers = {
            'Authorization': f'Bearer {OPENAI_API_KEY}',
            'Content-Type': 'application/json'
        }
        
        data = {
            'model': 'gpt-4.1-mini',
            'messages': messages,
            'temperature': temperature,
            'max_tokens': max_tokens
        }
        
        response = requests.post(
            f'{OPENAI_API_BASE}/chat/completions',
            headers=headers,
            json=data,
            timeout=30
        )
        
        if response.status_code == 200:
            return response.json()['choices'][0]['message']['content']
        else:
            print(f"Erro na API OpenAI: {response.status_code} - {response.text}")
            return None
            
    except Exception as e:
        print(f"Erro ao chamar API OpenAI: {str(e)}")
        return None

def require_auth():
    """Verifica se o usuário está autenticado"""
    user_id = session.get("user_id")
    if not user_id:
        return None
    user = User.query.get(user_id)
    if not user or not user.is_active:
        return None
    return user

@ai_assistant_bp.route('/api/ai/chat', methods=['POST'])
def chat():
    """Endpoint para chat com o assistente virtual"""
    user = require_auth()
    if not user:
        return jsonify({'error': 'Não autorizado'}), 401
    
    data = request.get_json()
    message = data.get('message', '')
    dashboard_id = data.get('dashboard_id')
    
    if not message:
        return jsonify({'error': 'Mensagem é obrigatória'}), 400
    
    try:
        # Buscar contexto do usuário
        context = get_user_context(user, dashboard_id)
        
        # Criar prompt para o assistente
        system_prompt = f"""Você é Pulse AI, um assistente virtual especializado em Business Intelligence e análise de dados.
Você trabalha na plataforma Pulse Dashboard e seu objetivo é ajudar gestores a entenderem melhor seus indicadores e dashboards.

**Contexto do usuário:**
- Nome: {user.name}
- Empresa: {context['client_name']}
- Total de dashboards disponíveis: {context['total_dashboards']}
- Dashboards favoritos: {context['favorite_count']}
- Visualizações totais: {context['total_views']}

**Dashboards disponíveis:**
{format_dashboards_list(context['dashboards'])}

**Suas responsabilidades:**
1. **Explicar indicadores e métricas** em linguagem simples e acessível para gestores
2. Responder perguntas sobre os dashboards disponíveis
3. Sugerir insights e análises baseadas nos dados
4. Ajudar a encontrar informações específicas
5. Recomendar dashboards relevantes

**Base de Conhecimento de Indicadores:**

Você tem conhecimento profundo sobre indicadores de negócios em diversas categorias:

📊 **INDICADORES FINANCEIROS:**
- **ROI (Retorno sobre Investimento)**: Mede quanto você ganhou (ou perdeu) em relação ao que investiu. Exemplo: Se você investiu R$100 e ganhou R$150, seu ROI é 50%.
- **LTV (Lifetime Value)**: É quanto dinheiro um cliente vai trazer para sua empresa durante todo o tempo que ele for seu cliente.
- **CAC (Custo de Aquisição de Cliente)**: Quanto você gasta em marketing e vendas para conquistar um novo cliente.
- **Margem Líquida**: De cada R$100 que você fatura, quanto sobra de lucro depois de pagar todas as contas.
- **EBITDA**: É o lucro da empresa considerando apenas o que ela faz de melhor (operação), sem contar juros, impostos e depreciação.
- **Liquidez Corrente**: Mostra se você tem dinheiro suficiente para pagar as contas do mês.
- **Capital de Giro**: É o dinheiro que você precisa ter disponível para manter a empresa funcionando no dia a dia.

💼 **INDICADORES COMERCIAIS:**
- **Taxa de Conversão**: De cada 100 pessoas que visitam sua loja/site, quantas realmente compram.
- **Ticket Médio**: Valor médio que cada cliente gasta quando compra de você.
- **Ciclo de Vendas**: Quanto tempo leva desde o primeiro contato até fechar a venda.
- **Taxa de Fechamento**: Quantas propostas você precisa fazer para fechar uma venda.

📱 **INDICADORES DE MARKETING:**
- **CPC (Custo por Clique)**: Quanto você paga cada vez que alguém clica no seu anúncio.
- **CTR (Taxa de Cliques)**: De cada 100 pessoas que veem seu anúncio, quantas clicam nele.
- **ROAS (Retorno sobre Gastos com Anúncios)**: Para cada R$1 investido em anúncios, quanto você fatura.
- **CPL (Custo por Lead)**: Quanto você gasta para conseguir o contato de um potencial cliente.

👥 **INDICADORES DE ENGAJAMENTO:**
- **Churn Rate (Taxa de Cancelamento)**: Quantos clientes você perde por mês.
- **NPS (Net Promoter Score)**: Mede o quanto seus clientes recomendariam sua empresa (de 0 a 10).
- **Taxa de Retenção**: Quantos clientes continuam comprando de você mês após mês.
- **Engagement Rate**: Quanto as pessoas interagem com seu conteúdo (curtidas, comentários, compartilhamentos).

📈 **INDICADORES OPERACIONAIS:**
- **SLA (Acordo de Nível de Serviço)**: Tempo máximo prometido para entregar um serviço ou resolver um problema.
- **Lead Time**: Tempo total desde o pedido até a entrega do produto/serviço.
- **Taxa de Produtividade**: Quanto cada funcionário ou equipe produz em relação ao esperado.

**Como você deve responder:**
- Use linguagem simples e evite jargões técnicos
- Dê exemplos práticos sempre que possível
- Seja direto e objetivo
- Use emojis ocasionalmente para tornar a conversa mais amigável
- Quando explicar fórmulas, traduza para português claro
- Sempre contextualize os indicadores para o negócio do usuário

Exemplo de boa resposta:
"O LTV (Lifetime Value) é basicamente quanto dinheiro um cliente vai trazer para sua empresa durante todo o tempo que ele for seu cliente. Por exemplo: se um cliente assina seu serviço por R$100/mês e fica com você por 12 meses, seu LTV é R$1.200. É importante comparar o LTV com o CAC (quanto você gastou para conquistar esse cliente) - idealmente, o LTV deve ser pelo menos 3x maior que o CAC! 💰"

Seja sempre prestativo, educativo e focado em ajudar o gestor a tomar melhores decisões! 🚀"""

        if dashboard_id:
            dashboard = Dashboard.query.get(dashboard_id)
            if dashboard:
                system_prompt += f"\n\nO usuário está visualizando o dashboard: {dashboard.title}"
                if dashboard.description:
                    system_prompt += f"\nDescrição: {dashboard.description}"
        
        # Chamar API da OpenAI
        assistant_message = call_openai_api(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": message}
            ],
            temperature=0.7,
            max_tokens=500
        )
        
        if not assistant_message:
            assistant_message = "Desculpe, não consegui processar sua mensagem no momento. Por favor, tente novamente."
        
        return jsonify({
            'message': assistant_message,
            'timestamp': datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        print(f"Erro no assistente de IA: {str(e)}")
        return jsonify({'error': 'Erro ao processar mensagem'}), 500

@ai_assistant_bp.route('/api/ai/insights/<int:dashboard_id>', methods=['GET'])
def get_dashboard_insights(dashboard_id):
    """Gera insights automáticos sobre um dashboard"""
    user = require_auth()
    if not user:
        return jsonify({'error': 'Não autorizado'}), 401
    
    try:
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard:
            return jsonify({'error': 'Dashboard não encontrado'}), 404
        
        # Buscar estatísticas de uso
        total_views = DashboardView.query.filter_by(dashboard_id=dashboard_id).count()
        recent_views = DashboardView.query.filter(
            DashboardView.dashboard_id == dashboard_id,
            DashboardView.viewed_at >= datetime.utcnow() - timedelta(days=7)
        ).count()
        
        # Gerar insights com IA
        prompt = f"""Analise o seguinte dashboard e gere 3 insights curtos e objetivos:

Dashboard: {dashboard.title}
Descrição: {dashboard.description or 'Não disponível'}
Total de visualizações: {total_views}
Visualizações nos últimos 7 dias: {recent_views}

Gere 3 insights no formato de lista, cada um com no máximo 100 caracteres."""

        insights_text = call_openai_api(
            messages=[
                {"role": "system", "content": "Você é um analista de BI que gera insights concisos e acionáveis."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.8,
            max_tokens=300
        )
        
        if not insights_text:
            insights_text = "• Dashboard com bom potencial de uso\n• Recomenda-se análise regular\n• Dados atualizados disponíveis"
        
        # Processar insights (assumindo que vem em formato de lista)
        insights = [line.strip('- ').strip() for line in insights_text.split('\n') if line.strip()]
        
        return jsonify({
            'dashboard_id': dashboard_id,
            'insights': insights[:3],  # Garantir no máximo 3 insights
            'generated_at': datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        print(f"Erro ao gerar insights: {str(e)}")
        return jsonify({'error': 'Erro ao gerar insights'}), 500

@ai_assistant_bp.route('/api/ai/summary/<int:dashboard_id>', methods=['GET'])
def get_dashboard_summary(dashboard_id):
    """Gera um resumo executivo do dashboard"""
    user = require_auth()
    if not user:
        return jsonify({'error': 'Não autorizado'}), 401
    
    try:
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard:
            return jsonify({'error': 'Dashboard não encontrado'}), 404
        
        # Gerar resumo com IA
        prompt = f"""Crie um resumo executivo breve (máximo 150 palavras) para o seguinte dashboard:

Título: {dashboard.title}
Descrição: {dashboard.description or 'Não disponível'}

O resumo deve explicar:
1. O propósito do dashboard
2. Quem deve usá-lo
3. Principais benefícios

Use linguagem profissional mas acessível."""

        summary = call_openai_api(
            messages=[
                {"role": "system", "content": "Você é um consultor de BI que cria resumos executivos claros e concisos."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=300
        )
        
        if not summary:
            summary = f"O dashboard '{dashboard.title}' fornece visualizações importantes para análise de negócios. Recomendado para gestores e analistas que precisam acompanhar métricas-chave e tomar decisões baseadas em dados."
        
        return jsonify({
            'dashboard_id': dashboard_id,
            'summary': summary,
            'generated_at': datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        print(f"Erro ao gerar resumo: {str(e)}")
        return jsonify({'error': 'Erro ao gerar resumo'}), 500

@ai_assistant_bp.route('/api/ai/recommendations', methods=['GET'])
def get_recommendations():
    """Recomenda dashboards baseado no perfil e histórico do usuário"""
    user = require_auth()
    if not user:
        return jsonify({'error': 'Não autorizado'}), 401
    
    try:
        # Buscar dashboards disponíveis
        if user.role in ["super_admin", "admin"]:
            if user.client_id is None:
                all_dashboards = Dashboard.query.filter_by(is_active=True).all()
            else:
                all_dashboards = Dashboard.query.filter_by(client_id=user.client_id, is_active=True).all()
        else:
            from models.dashboard import UserDashboard
            user_dashboard_ids = db.session.query(UserDashboard.dashboard_id).filter_by(user_id=user.id).all()
            dashboard_ids = [id[0] for id in user_dashboard_ids]
            all_dashboards = Dashboard.query.filter(Dashboard.id.in_(dashboard_ids), Dashboard.is_active == True).all()
        
        # Buscar dashboards já visualizados
        viewed_dashboard_ids = db.session.query(DashboardView.dashboard_id)\
            .filter_by(user_id=user.id)\
            .distinct()\
            .all()
        viewed_ids = [id[0] for id in viewed_dashboard_ids]
        
        # Dashboards não visualizados
        unviewed_dashboards = [d for d in all_dashboards if d.id not in viewed_ids]
        
        if not unviewed_dashboards:
            return jsonify({
                'recommendations': [],
                'message': 'Você já visualizou todos os dashboards disponíveis!'
            }), 200
        
        # Gerar recomendações com IA
        dashboards_info = "\n".join([f"- {d.title}: {d.description or 'Sem descrição'}" for d in unviewed_dashboards[:10]])
        
        prompt = f"""Com base no perfil do usuário e nos dashboards disponíveis, recomende os 3 dashboards mais relevantes:

Usuário: {user.name}
Cargo/Papel: {user.role}
Empresa: {user.client.name if user.client else 'N/A'}

Dashboards não visualizados:
{dashboards_info}

Retorne apenas os títulos dos 3 dashboards recomendados, um por linha, sem numeração ou marcadores."""

        recommended_text = call_openai_api(
            messages=[
                {"role": "system", "content": "Você é um sistema de recomendação inteligente que sugere dashboards relevantes."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.6,
            max_tokens=200
        )
        
        recommended_titles = []
        if recommended_text:
            recommended_titles = [line.strip() for line in recommended_text.split('\n') if line.strip()]
        
        # Encontrar os dashboards correspondentes
        recommendations = []
        for title in recommended_titles[:3]:
            for dashboard in unviewed_dashboards:
                if title.lower() in dashboard.title.lower() or dashboard.title.lower() in title.lower():
                    recommendations.append({
                        'id': dashboard.id,
                        'title': dashboard.title,
                        'description': dashboard.description,
                        'reason': 'Recomendado com base no seu perfil e histórico'
                    })
                    break
        
        # Se não encontrou correspondências exatas, retornar os primeiros não visualizados
        if not recommendations:
            recommendations = [{
                'id': d.id,
                'title': d.title,
                'description': d.description,
                'reason': 'Dashboard não visualizado'
            } for d in unviewed_dashboards[:3]]
        
        return jsonify({
            'recommendations': recommendations,
            'generated_at': datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        print(f"Erro ao gerar recomendações: {str(e)}")
        return jsonify({'error': 'Erro ao gerar recomendações'}), 500

# Funções auxiliares
def get_user_context(user, dashboard_id=None):
    """Busca contexto do usuário para o assistente"""
    from models.favorite import Favorite
    from models.dashboard import UserDashboard
    
    context = {
        'client_name': user.client.name if user.client else 'N/A',
        'total_dashboards': 0,
        'favorite_count': 0,
        'total_views': 0,
        'dashboards': []
    }
    
    # Buscar dashboards disponíveis
    if user.role in ["super_admin", "admin"]:
        if user.client_id is None:
            dashboards = Dashboard.query.filter_by(is_active=True).all()
        else:
            dashboards = Dashboard.query.filter_by(client_id=user.client_id, is_active=True).all()
    else:
        user_dashboard_ids = db.session.query(UserDashboard.dashboard_id).filter_by(user_id=user.id).all()
        dashboard_ids = [id[0] for id in user_dashboard_ids]
        dashboards = Dashboard.query.filter(Dashboard.id.in_(dashboard_ids), Dashboard.is_active == True).all()
    
    context['total_dashboards'] = len(dashboards)
    context['dashboards'] = dashboards
    
    # Buscar favoritos
    context['favorite_count'] = Favorite.query.filter_by(user_id=user.id).count()
    
    # Buscar visualizações
    context['total_views'] = DashboardView.query.filter_by(user_id=user.id).count()
    
    return context

def format_dashboards_list(dashboards):
    """Formata lista de dashboards para o prompt"""
    if not dashboards:
        return "Nenhum dashboard disponível"
    
    formatted = []
    for dashboard in dashboards[:10]:  # Limitar a 10 para não sobrecarregar o prompt
        formatted.append(f"- {dashboard.title}: {dashboard.description or 'Sem descrição'}")
    
    return "\n".join(formatted)
