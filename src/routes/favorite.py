from flask import Blueprint, request, jsonify, session
from models.user import db
from models.favorite import Favorite
from models.dashboard import Dashboard

favorite_bp = Blueprint('favorite', __name__)

@favorite_bp.route('/dashboards/<int:dashboard_id>/favorite', methods=['POST'])
def toggle_favorite(dashboard_id):
    """Adiciona ou remove dashboard dos favoritos"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    # Verifica se o dashboard existe
    dashboard = Dashboard.query.get(dashboard_id)
    if not dashboard:
        return jsonify({'error': 'Dashboard não encontrado'}), 404
    
    # Verifica se já está nos favoritos
    favorite = Favorite.query.filter_by(user_id=user_id, dashboard_id=dashboard_id).first()
    
    if favorite:
        # Remove dos favoritos
        db.session.delete(favorite)
        db.session.commit()
        return jsonify({'message': 'Dashboard removido dos favoritos', 'is_favorite': False})
    else:
        # Adiciona aos favoritos
        favorite = Favorite(user_id=user_id, dashboard_id=dashboard_id)
        db.session.add(favorite)
        db.session.commit()
        return jsonify({'message': 'Dashboard adicionado aos favoritos', 'is_favorite': True})

@favorite_bp.route('/user/favorites', methods=['GET'])
def get_favorites():
    """Lista dashboards favoritos do usuário"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    favorites = Favorite.query.filter_by(user_id=user_id).all()
    dashboard_ids = [f.dashboard_id for f in favorites]
    
    dashboards = Dashboard.query.filter(Dashboard.id.in_(dashboard_ids)).all()
    
    return jsonify({
        'dashboards': [d.to_dict() for d in dashboards],
        'total': len(dashboards)
    })

@favorite_bp.route('/dashboards/<int:dashboard_id>/is-favorite', methods=['GET'])
def check_favorite(dashboard_id):
    """Verifica se dashboard está nos favoritos"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    favorite = Favorite.query.filter_by(user_id=user_id, dashboard_id=dashboard_id).first()
    
    return jsonify({'is_favorite': favorite is not None})
