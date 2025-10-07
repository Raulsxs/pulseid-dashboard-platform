from flask import Blueprint, request, jsonify, session
from models.user import db
from models.dashboard_view import DashboardView
from models.dashboard import Dashboard
from sqlalchemy import func, desc
from datetime import datetime

dashboard_view_bp = Blueprint('dashboard_view', __name__)

@dashboard_view_bp.route('/api/dashboard-views', methods=['POST'])
def create_view():
    """Registra uma visualização de dashboard"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    data = request.get_json()
    dashboard_id = data.get('dashboard_id')
    duration_seconds = data.get('duration_seconds', 0)
    
    if not dashboard_id:
        return jsonify({'error': 'dashboard_id é obrigatório'}), 400
    
    # Verifica se o dashboard existe
    dashboard = Dashboard.query.get(dashboard_id)
    if not dashboard:
        return jsonify({'error': 'Dashboard não encontrado'}), 404
    
    # Cria registro de visualização
    view = DashboardView(
        user_id=user_id,
        dashboard_id=dashboard_id,
        duration_seconds=duration_seconds,
        viewed_at=datetime.utcnow()
    )
    db.session.add(view)
    db.session.commit()
    
    return jsonify({
        'message': 'Visualização registrada',
        'id': view.id
    }), 201

@dashboard_view_bp.route('/api/dashboard-views/recent', methods=['GET'])
def get_recent_views():
    """Lista dashboards visualizados recentemente pelo usuário"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    limit = request.args.get('limit', 10, type=int)
    
    # Busca visualizações recentes (últimas únicas por dashboard)
    recent_views = db.session.query(DashboardView).filter_by(user_id=user_id)\
        .order_by(desc(DashboardView.viewed_at))\
        .limit(limit * 2)\
        .all()
    
    # Remove duplicatas mantendo apenas a visualização mais recente de cada dashboard
    seen_dashboards = set()
    unique_views = []
    for view in recent_views:
        if view.dashboard_id not in seen_dashboards:
            seen_dashboards.add(view.dashboard_id)
            unique_views.append(view)
            if len(unique_views) >= limit:
                break
    
    return jsonify([{
        'id': v.id,
        'dashboard_id': v.dashboard_id,
        'viewed_at': v.viewed_at.isoformat() if v.viewed_at else None
    } for v in unique_views])

@dashboard_view_bp.route('/api/dashboard-views/stats', methods=['GET'])
def get_view_stats():
    """Retorna estatísticas de visualizações do usuário"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    # Total de visualizações
    total_views = DashboardView.query.filter_by(user_id=user_id).count()
    
    # Dashboards únicos visualizados
    unique_dashboards = db.session.query(DashboardView.dashboard_id)\
        .filter_by(user_id=user_id)\
        .distinct()\
        .count()
    
    return jsonify({
        'total_views': total_views,
        'unique_dashboards': unique_dashboards
    })
