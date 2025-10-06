from flask import Blueprint, request, jsonify, session
from models.user import db
from models.dashboard_view import DashboardView
from models.dashboard import Dashboard
from sqlalchemy import func, desc

dashboard_view_bp = Blueprint('dashboard_view', __name__)

@dashboard_view_bp.route('/dashboards/<int:dashboard_id>/view', methods=['POST'])
def register_view(dashboard_id):
    """Registra visualização de dashboard"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    data = request.get_json()
    duration_seconds = data.get('duration_seconds', 0)
    
    # Verifica se o dashboard existe
    dashboard = Dashboard.query.get(dashboard_id)
    if not dashboard:
        return jsonify({'error': 'Dashboard não encontrado'}), 404
    
    # Registra visualização
    view = DashboardView(
        user_id=user_id,
        dashboard_id=dashboard_id,
        duration_seconds=duration_seconds
    )
    db.session.add(view)
    db.session.commit()
    
    return jsonify({'message': 'Visualização registrada'})

@dashboard_view_bp.route('/user/recent-dashboards', methods=['GET'])
def get_recent_dashboards():
    """Lista dashboards recentemente visualizados pelo usuário"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    limit = request.args.get('limit', 10, type=int)
    
    # Busca as visualizações mais recentes (última visualização de cada dashboard)
    subquery = db.session.query(
        DashboardView.dashboard_id,
        func.max(DashboardView.viewed_at).label('last_viewed')
    ).filter(
        DashboardView.user_id == user_id
    ).group_by(
        DashboardView.dashboard_id
    ).subquery()
    
    recent_views = db.session.query(DashboardView).join(
        subquery,
        (DashboardView.dashboard_id == subquery.c.dashboard_id) &
        (DashboardView.viewed_at == subquery.c.last_viewed)
    ).filter(
        DashboardView.user_id == user_id
    ).order_by(
        desc(DashboardView.viewed_at)
    ).limit(limit).all()
    
    dashboard_ids = [v.dashboard_id for v in recent_views]
    dashboards = Dashboard.query.filter(Dashboard.id.in_(dashboard_ids)).all()
    
    # Ordena dashboards pela ordem das visualizações
    dashboards_dict = {d.id: d for d in dashboards}
    ordered_dashboards = [dashboards_dict[vid] for vid in dashboard_ids if vid in dashboards_dict]
    
    return jsonify({
        'dashboards': [d.to_dict() for d in ordered_dashboards],
        'total': len(ordered_dashboards)
    })
