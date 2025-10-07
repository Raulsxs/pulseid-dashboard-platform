from flask import Blueprint, request, jsonify, session
from models.user import db
from models.favorite import Favorite
from models.dashboard import Dashboard
from datetime import datetime

favorite_bp = Blueprint('favorite', __name__)

@favorite_bp.route('/api/favorites', methods=['GET'])
def get_favorites():
    """Lista todos os favoritos do usuário"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    favorites = Favorite.query.filter_by(user_id=user_id).all()
    
    return jsonify([{
        'id': f.id,
        'dashboard_id': f.dashboard_id,
        'created_at': f.created_at.isoformat() if f.created_at else None
    } for f in favorites])

@favorite_bp.route('/api/favorites', methods=['POST'])
def add_favorite():
    """Adiciona dashboard aos favoritos"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    data = request.get_json()
    dashboard_id = data.get('dashboard_id')
    
    if not dashboard_id:
        return jsonify({'error': 'dashboard_id é obrigatório'}), 400
    
    # Verifica se o dashboard existe
    dashboard = Dashboard.query.get(dashboard_id)
    if not dashboard:
        return jsonify({'error': 'Dashboard não encontrado'}), 404
    
    # Verifica se já está nos favoritos
    existing = Favorite.query.filter_by(user_id=user_id, dashboard_id=dashboard_id).first()
    if existing:
        return jsonify({'message': 'Dashboard já está nos favoritos'}), 200
    
    # Adiciona aos favoritos
    favorite = Favorite(user_id=user_id, dashboard_id=dashboard_id)
    db.session.add(favorite)
    db.session.commit()
    
    return jsonify({
        'message': 'Dashboard adicionado aos favoritos',
        'id': favorite.id
    }), 201

@favorite_bp.route('/api/favorites/<int:dashboard_id>', methods=['DELETE'])
def remove_favorite(dashboard_id):
    """Remove dashboard dos favoritos"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    favorite = Favorite.query.filter_by(user_id=user_id, dashboard_id=dashboard_id).first()
    
    if not favorite:
        return jsonify({'error': 'Favorito não encontrado'}), 404
    
    db.session.delete(favorite)
    db.session.commit()
    
    return jsonify({'message': 'Dashboard removido dos favoritos'}), 200

@favorite_bp.route('/api/favorites/dashboards', methods=['GET'])
def get_favorite_dashboards():
    """Lista dashboards favoritos do usuário com detalhes completos"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    favorites = Favorite.query.filter_by(user_id=user_id).all()
    dashboard_ids = [f.dashboard_id for f in favorites]
    
    if not dashboard_ids:
        return jsonify([])
    
    dashboards = Dashboard.query.filter(Dashboard.id.in_(dashboard_ids)).all()
    
    return jsonify([{
        'id': d.id,
        'title': d.title,
        'description': d.description,
        'url': d.url,
        'client_id': d.client_id,
        'client_name': d.client.name if d.client else None,
        'created_at': d.created_at.isoformat() if d.created_at else None
    } for d in dashboards])
