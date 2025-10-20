from flask import Blueprint, request, jsonify, session
from models.user import db, User
from models.dashboard import Dashboard
import requests
import os
import json

dashboard_ai_bp = Blueprint("dashboard_ai", __name__)

def require_auth():
    """Verifica se o usuário está autenticado"""
    user_id = session.get("user_id")
    if not user_id:
        return None
    user = User.query.get(user_id)
    if not user or not user.is_active:
        return None
    return user

@dashboard_ai_bp.route("/dashboards/<int:dashboard_id>/ai-analysis", methods=["POST"])
def analyze_dashboard_with_ai(dashboard_id):
    """
    Agente de IA contextual para análise de dashboards.
    Recebe uma pergunta do usuário e o contexto do dashboard (briefing).
    Retorna uma análise baseada no briefing e na pergunta.
    """
    user = require_auth()
    if not user:
        return jsonify({"error": "Acesso negado"}), 403
    
    try:
        # Obtém o dashboard
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard:
            return jsonify({"error": "Dashboard não encontrado"}), 404
        
        # Obtém a pergunta do usuário
        data = request.get_json()
        user_question = data.get("question", "").strip()
        
        if not user_question:
            return jsonify({"error": "Pergunta não fornecida"}), 400
        
        # Constrói o contexto com o briefing do dashboard
        dashboard_context = f"""
        Dashboard: {dashboard.title}
        
        Contexto do Negócio: {dashboard.business_context or 'Não informado'}
        
        Objetivo do Dashboard: {dashboard.dashboard_objective or 'Não informado'}
        
        Metas e Métricas: {dashboard.goals_metrics or 'Não informado'}
        
        Descrição dos Dados: {dashboard.data_description or 'Não informado'}
        """
        
        # Chama a API da OpenAI
        api_key = os.getenv('OPENAI_API_KEY')
        if not api_key:
            return jsonify({"error": "Chave da API não configurada"}), 500
        
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        
        messages = [
            {
                "role": "system",
                "content": f"""Você é um assistente especializado em análise de dashboards e dados de negócio.
                
Seu objetivo é ajudar os usuários a entender e analisar os dados apresentados nos dashboards.

Aqui está o contexto do dashboard que o usuário está visualizando:

{dashboard_context}

Responda de forma clara, concisa e educativa. Se a pergunta estiver relacionada aos dados do dashboard, 
use o contexto fornecido para dar uma resposta mais precisa. Se a pergunta for genérica sobre indicadores 
ou conceitos, explique de forma simples e prática.

Sempre forneça insights acionáveis e recomendações quando apropriado."""
            },
            {
                "role": "user",
                "content": user_question
            }
        ]
        
        payload = {
            "model": "gpt-4.1-mini",
            "messages": messages,
            "temperature": 0.7,
            "max_tokens": 1000
        }
        
        response = requests.post(
            "https://api.openai.com/v1/chat/completions",
            headers=headers,
            json=payload,
            timeout=30
        )
        
        if response.status_code != 200:
            return jsonify({"error": "Erro ao processar pergunta"}), 500
        
        result = response.json()
        ai_response = result.get("choices", [{}])[0].get("message", {}).get("content", "")
        
        return jsonify({
            "question": user_question,
            "response": ai_response,
            "dashboard_id": dashboard_id,
            "dashboard_title": dashboard.title
        }), 200
        
    except requests.exceptions.Timeout:
        return jsonify({"error": "Tempo limite excedido"}), 504
    except Exception as e:
        return jsonify({"error": str(e)}), 500

