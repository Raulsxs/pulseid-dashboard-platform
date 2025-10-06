from flask import Blueprint, request, jsonify, session
from models.user import db
from models.notification import Notification
from datetime import datetime, timedelta

notification_bp = Blueprint('notification', __name__)

@notification_bp.route('/notifications', methods=['GET'])
def get_notifications():
    """Lista notificações do usuário logado"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    # Parâmetros de paginação
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    only_unread = request.args.get('only_unread', 'false').lower() == 'true'
    
    # Query base
    query = Notification.query.filter_by(user_id=user_id)
    
    if only_unread:
        query = query.filter_by(is_read=False)
    
    # Ordena por data (mais recentes primeiro)
    query = query.order_by(Notification.created_at.desc())
    
    # Paginação
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    
    # Conta não lidas
    unread_count = Notification.query.filter_by(user_id=user_id, is_read=False).count()
    
    return jsonify({
        'notifications': [n.to_dict() for n in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page,
        'unread_count': unread_count
    })

@notification_bp.route('/notifications/<int:notification_id>/read', methods=['POST'])
def mark_as_read(notification_id):
    """Marca notificação como lida"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    notification = Notification.query.filter_by(id=notification_id, user_id=user_id).first()
    if not notification:
        return jsonify({'error': 'Notificação não encontrada'}), 404
    
    notification.is_read = True
    db.session.commit()
    
    return jsonify({'message': 'Notificação marcada como lida'})

@notification_bp.route('/notifications/read-all', methods=['POST'])
def mark_all_as_read():
    """Marca todas as notificações como lidas"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    Notification.query.filter_by(user_id=user_id, is_read=False).update({'is_read': True})
    db.session.commit()
    
    return jsonify({'message': 'Todas as notificações marcadas como lidas'})

@notification_bp.route('/notifications/<int:notification_id>', methods=['DELETE'])
def delete_notification(notification_id):
    """Exclui notificação"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    
    notification = Notification.query.filter_by(id=notification_id, user_id=user_id).first()
    if not notification:
        return jsonify({'error': 'Notificação não encontrada'}), 404
    
    db.session.delete(notification)
    db.session.commit()
    
    return jsonify({'message': 'Notificação excluída'})

@notification_bp.route('/notifications/cleanup', methods=['POST'])
def cleanup_old_notifications():
    """Remove notificações antigas (mais de 30 dias)"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    user_id = session['user_id']
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    
    old_notifications = Notification.query.filter(
        Notification.user_id == user_id,
        Notification.created_at < thirty_days_ago,
        Notification.is_read == True
    ).all()
    
    count = len(old_notifications)
    for notification in old_notifications:
        db.session.delete(notification)
    
    db.session.commit()
    
    return jsonify({'message': f'{count} notificações antigas removidas'})
