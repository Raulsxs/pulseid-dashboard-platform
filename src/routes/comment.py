from flask import Blueprint, request, jsonify, session
from models.user import db
from models.comment import Comment
from models.dashboard import Dashboard
from models.notification import Notification

comment_bp = Blueprint('comment', __name__)

@comment_bp.route('/dashboards/<int:dashboard_id>/comments', methods=['GET'])
def get_comments(dashboard_id):
    """Lista comentários de um dashboard"""
    try:
        # Verifica se o dashboard existe
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard:
            return jsonify({'error': 'Dashboard não encontrado'}), 404
        
        # Lista comentários
        comments = Comment.query.filter_by(dashboard_id=dashboard_id)\
            .order_by(Comment.created_at.desc())\
            .all()
        
        return jsonify({
            'comments': [c.to_dict() for c in comments],
            'total': len(comments)
        })
        
    except Exception as e:
        print(f"Erro ao listar comentários: {e}")
        return jsonify({'error': 'Erro interno do servidor'}), 500

@comment_bp.route('/dashboards/<int:dashboard_id>/comments', methods=['POST'])
def add_comment(dashboard_id):
    """Adiciona comentário a um dashboard"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    try:
        user_id = session['user_id']
        data = request.get_json()
        
        comment_text = data.get('comment', '').strip()
        rating = data.get('rating')
        
        if not comment_text:
            return jsonify({'error': 'Comentário não pode estar vazio'}), 400
        
        # Verifica se o dashboard existe
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard:
            return jsonify({'error': 'Dashboard não encontrado'}), 404
        
        # Valida rating se fornecido
        if rating is not None:
            rating = int(rating)
            if rating < 1 or rating > 5:
                return jsonify({'error': 'Avaliação deve ser entre 1 e 5'}), 400
        
        # Cria comentário
        comment = Comment(
            user_id=user_id,
            dashboard_id=dashboard_id,
            comment=comment_text,
            rating=rating
        )
        db.session.add(comment)
        db.session.commit()
        
        # Notifica administradores do cliente
        from models.user import User
        admins = User.query.filter_by(
            client_id=dashboard.client_id,
            role='admin',
            is_active=True
        ).all()
        
        for admin in admins:
            Notification.create_notification(
                user_id=admin.id,
                type='system',
                title='Novo comentário',
                message=f'Novo comentário no dashboard "{dashboard.title}"',
                link=f'/dashboard.html?id={dashboard_id}'
            )
        
        return jsonify({
            'message': 'Comentário adicionado com sucesso',
            'comment': comment.to_dict()
        }), 201
        
    except Exception as e:
        print(f"Erro ao adicionar comentário: {e}")
        db.session.rollback()
        return jsonify({'error': 'Erro interno do servidor'}), 500

@comment_bp.route('/comments/<int:comment_id>', methods=['PUT'])
def update_comment(comment_id):
    """Atualiza comentário"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    try:
        user_id = session['user_id']
        
        comment = Comment.query.get(comment_id)
        if not comment:
            return jsonify({'error': 'Comentário não encontrado'}), 404
        
        # Verifica se o usuário é o dono do comentário
        if comment.user_id != user_id:
            return jsonify({'error': 'Você não pode editar este comentário'}), 403
        
        data = request.get_json()
        comment_text = data.get('comment', '').strip()
        rating = data.get('rating')
        
        if not comment_text:
            return jsonify({'error': 'Comentário não pode estar vazio'}), 400
        
        comment.comment = comment_text
        if rating is not None:
            rating = int(rating)
            if rating < 1 or rating > 5:
                return jsonify({'error': 'Avaliação deve ser entre 1 e 5'}), 400
            comment.rating = rating
        
        db.session.commit()
        
        return jsonify({
            'message': 'Comentário atualizado com sucesso',
            'comment': comment.to_dict()
        })
        
    except Exception as e:
        print(f"Erro ao atualizar comentário: {e}")
        db.session.rollback()
        return jsonify({'error': 'Erro interno do servidor'}), 500

@comment_bp.route('/comments/<int:comment_id>', methods=['DELETE'])
def delete_comment(comment_id):
    """Exclui comentário"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autorizado'}), 401
    
    try:
        from models.user import User
        user_id = session['user_id']
        user = User.query.get(user_id)
        
        comment = Comment.query.get(comment_id)
        if not comment:
            return jsonify({'error': 'Comentário não encontrado'}), 404
        
        # Verifica se o usuário é o dono do comentário ou admin
        if comment.user_id != user_id and user.role not in ['admin', 'super_admin']:
            return jsonify({'error': 'Você não pode excluir este comentário'}), 403
        
        db.session.delete(comment)
        db.session.commit()
        
        return jsonify({'message': 'Comentário excluído com sucesso'})
        
    except Exception as e:
        print(f"Erro ao excluir comentário: {e}")
        db.session.rollback()
        return jsonify({'error': 'Erro interno do servidor'}), 500

@comment_bp.route('/dashboards/<int:dashboard_id>/rating', methods=['GET'])
def get_dashboard_rating(dashboard_id):
    """Retorna avaliação média do dashboard"""
    try:
        from sqlalchemy import func
        
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard:
            return jsonify({'error': 'Dashboard não encontrado'}), 404
        
        # Calcula média de ratings
        avg_rating = db.session.query(func.avg(Comment.rating))\
            .filter(Comment.dashboard_id == dashboard_id, Comment.rating.isnot(None))\
            .scalar()
        
        # Conta total de avaliações
        rating_count = Comment.query.filter(
            Comment.dashboard_id == dashboard_id,
            Comment.rating.isnot(None)
        ).count()
        
        return jsonify({
            'average_rating': round(float(avg_rating), 2) if avg_rating else 0,
            'rating_count': rating_count
        })
        
    except Exception as e:
        print(f"Erro ao obter avaliação: {e}")
        return jsonify({'error': 'Erro interno do servidor'}), 500
