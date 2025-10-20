from flask import Blueprint, request, jsonify, session
from models.user import db, User
from models.dashboard import Dashboard, UserDashboard
from models.client import Client

dashboard_bp = Blueprint("dashboard", __name__)

def require_auth():
    """Verifica se o usuário está autenticado"""
    user_id = session.get("user_id")
    if not user_id:
        return None
    user = User.query.get(user_id)
    if not user or not user.is_active:
        return None
    return user

def require_admin():
    """Verifica se é admin"""
    user = require_auth()
    if not user or user.role != "admin":
        return None
    return user

@dashboard_bp.route("/dashboards", methods=["GET"])
def get_dashboards():
    user = require_auth()
    if not user:
        return jsonify({"error": "Acesso negado"}), 403
    
    if user.role in ["super_admin", "admin"]:
        # Super admin vê todos os dashboards, admin de cliente vê apenas dashboards do seu cliente
        if user.client_id is None:  # Super admin
            dashboards = Dashboard.query.filter_by(is_active=True).all()
        else:  # Admin de cliente
            dashboards = Dashboard.query.filter_by(client_id=user.client_id, is_active=True).all()
    else:
        # Usuário comum vê apenas dashboards que tem permissão
        user_dashboard_ids = db.session.query(UserDashboard.dashboard_id).filter_by(user_id=user.id).all()
        dashboard_ids = [id[0] for id in user_dashboard_ids]
        dashboards = Dashboard.query.filter(Dashboard.id.in_(dashboard_ids), Dashboard.is_active == True).all()
    
    return jsonify([dashboard.to_dict() for dashboard in dashboards]), 200

@dashboard_bp.route("/dashboards/<int:dashboard_id>/embed", methods=["GET"])
def get_dashboard_embed(dashboard_id):
    user = require_auth()
    if not user:
        return jsonify({"error": "Acesso negado"}), 403
    
    dashboard = Dashboard.query.get(dashboard_id)
    if not dashboard or not dashboard.is_active:
        return jsonify({"error": "Dashboard não encontrado"}), 404
    
    # Verifica se o usuário tem acesso ao dashboard
    if user.role == "admin":
        # Admin tem acesso se for super admin ou se o dashboard for do seu cliente
        if user.client_id is not None and dashboard.client_id != user.client_id:
            return jsonify({"error": "Acesso negado"}), 403
    else:
        # Usuário comum precisa ter permissão específica
        permission = UserDashboard.query.filter_by(user_id=user.id, dashboard_id=dashboard_id).first()
        if not permission:
            return jsonify({"error": "Acesso negado"}), 403
    
    return jsonify({
        "url": dashboard.url,
        "title": dashboard.title,
        "iframe_width": dashboard.iframe_width,
        "iframe_height": dashboard.iframe_height
    }), 200

@dashboard_bp.route("/dashboards", methods=["POST"])
def create_dashboard():
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    try:
        data = request.get_json()
        
        # Valida campos obrigatórios
        if not data.get("title") or not data.get("url") or not data.get("client_id"):
            return jsonify({"error": "Título, URL e Cliente são obrigatórios"}), 400
        
        # Admin de cliente só pode criar dashboards para seu cliente
        client_id = data.get("client_id")
        if admin.client_id is not None and client_id != admin.client_id:
            return jsonify({"error": "Acesso negado"}), 403
        
        # Verifica se o cliente pode adicionar mais dashboards
        client = Client.query.get(client_id)
        if client and not client.can_add_dashboard():
            return jsonify({"error": f"Cliente atingiu o limite de {client.max_dashboards} dashboards"}), 400
        
        new_dashboard = Dashboard(
            title=data.get("title"),
            description=data.get("description", ""),
            url=data.get("url"),
            icon=data.get("icon", "fas fa-chart-bar"),
            iframe_width=data.get("iframe_width", "100%"),
            iframe_height=data.get("iframe_height", "1060px"),
            client_id=client_id,
            created_by=admin.id,
            is_active=data.get("is_active", True),
            business_context=data.get("business_context"),
            dashboard_objective=data.get("dashboard_objective"),
            goals_metrics=data.get("goals_metrics"),
            data_description=data.get("data_description")
        )
        
        db.session.add(new_dashboard)
        db.session.commit()
        
        return jsonify({"message": "Dashboard criado com sucesso", "dashboard": new_dashboard.to_dict()}), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@dashboard_bp.route("/dashboards/<int:dashboard_id>", methods=["PUT"])
def update_dashboard(dashboard_id):
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    try:
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard:
            return jsonify({"error": "Dashboard não encontrado"}), 404
        
        # Admin de cliente só pode editar dashboards do seu cliente
        if admin.client_id is not None and dashboard.client_id != admin.client_id:
            return jsonify({"error": "Acesso negado"}), 403
        
        data = request.get_json()
        
        dashboard.title = data.get("title", dashboard.title)
        dashboard.description = data.get("description", dashboard.description)
        dashboard.url = data.get("url", dashboard.url)
        dashboard.icon = data.get("icon", dashboard.icon)
        dashboard.iframe_width = data.get("iframe_width", dashboard.iframe_width)
        dashboard.iframe_height = data.get("iframe_height", dashboard.iframe_height)
        dashboard.is_active = data.get("is_active", dashboard.is_active)
        
        db.session.commit()
        
        return jsonify({"message": "Dashboard atualizado com sucesso", "dashboard": dashboard.to_dict()}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@dashboard_bp.route("/dashboards/<int:dashboard_id>", methods=["DELETE"])
def delete_dashboard(dashboard_id):
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    try:
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard:
            return jsonify({"error": "Dashboard não encontrado"}), 404
        
        # Admin de cliente só pode deletar dashboards do seu cliente
        if admin.client_id is not None and dashboard.client_id != admin.client_id:
            return jsonify({"error": "Acesso negado"}), 403
        
        # Exclusão lógica
        dashboard.is_active = False
        db.session.commit()
        
        return jsonify({"message": "Dashboard desativado com sucesso"}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@dashboard_bp.route("/dashboards/<int:dashboard_id>", methods=["GET"])
def get_dashboard(dashboard_id):
    """Retorna informações de um dashboard específico"""
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    dashboard = Dashboard.query.get(dashboard_id)
    if not dashboard:
        return jsonify({"error": "Dashboard não encontrado"}), 404
    
    # Admin de cliente só pode ver dashboards do seu cliente
    if admin.client_id is not None and dashboard.client_id != admin.client_id:
        return jsonify({"error": "Acesso negado"}), 403
    
    return jsonify(dashboard.to_dict()), 200

@dashboard_bp.route("/dashboards/<int:dashboard_id>/permissions", methods=["GET"])
def get_dashboard_permissions(dashboard_id):
    """Retorna a lista de usuários com permissão para acessar o dashboard"""
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    dashboard = Dashboard.query.get(dashboard_id)
    if not dashboard:
        return jsonify({"error": "Dashboard não encontrado"}), 404
    
    # Admin de cliente só pode ver permissões de dashboards do seu cliente
    if admin.client_id is not None and dashboard.client_id != admin.client_id:
        return jsonify({"error": "Acesso negado"}), 403
    
    permissions = UserDashboard.query.filter_by(dashboard_id=dashboard_id).all()
    
    return jsonify([{
        "user_id": p.user_id,
        "user_name": p.user.name if p.user else None,
        "user_email": p.user.email if p.user else None
    } for p in permissions]), 200

@dashboard_bp.route("/dashboards/<int:dashboard_id>/permissions", methods=["POST"])
def update_dashboard_permissions(dashboard_id):
    """Atualiza as permissões de acesso ao dashboard"""
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    try:
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard:
            return jsonify({"error": "Dashboard não encontrado"}), 404
        
        # Admin de cliente só pode editar permissões de dashboards do seu cliente
        if admin.client_id is not None and dashboard.client_id != admin.client_id:
            return jsonify({"error": "Acesso negado"}), 403
        
        data = request.get_json()
        user_ids = data.get("user_ids", [])
        
        # Remove todas as permissões existentes
        UserDashboard.query.filter_by(dashboard_id=dashboard_id).delete()
        
        # Adiciona novas permissões
        for user_id in user_ids:
            user = User.query.get(user_id)
            if user and user.client_id == dashboard.client_id:
                permission = UserDashboard(
                    user_id=user_id,
                    dashboard_id=dashboard_id,
                    granted_by=admin.id
                )
                db.session.add(permission)
        
        db.session.commit()
        
        return jsonify({"message": "Permissões atualizadas com sucesso"}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@dashboard_bp.route("/api/dashboards/user", methods=["GET"])
def get_user_dashboards():
    """Lista todos os dashboards que o usuário tem acesso"""
    user = require_auth()
    if not user:
        return jsonify({"error": "Acesso negado"}), 403
    
    if user.role in ["super_admin", "admin"]:
        # Super admin vê todos os dashboards, admin de cliente vê apenas dashboards do seu cliente
        if user.client_id is None:  # Super admin
            dashboards = Dashboard.query.filter_by(is_active=True).all()
        else:  # Admin de cliente
            dashboards = Dashboard.query.filter_by(client_id=user.client_id, is_active=True).all()
    else:
        # Usuário comum vê apenas dashboards que tem permissão
        user_dashboard_ids = db.session.query(UserDashboard.dashboard_id).filter_by(user_id=user.id).all()
        dashboard_ids = [id[0] for id in user_dashboard_ids]
        if not dashboard_ids:
            return jsonify([]), 200
        dashboards = Dashboard.query.filter(Dashboard.id.in_(dashboard_ids), Dashboard.is_active == True).all()
    
    # Retorna dashboards com informações do cliente
    result = []
    for dashboard in dashboards:
        data = {
            'id': dashboard.id,
            'title': dashboard.title,
            'description': dashboard.description,
            'url': dashboard.url,
            'client_id': dashboard.client_id,
            'client_name': dashboard.client.name if dashboard.client else None,
            'created_at': dashboard.created_at.isoformat() if dashboard.created_at else None
        }
        result.append(data)
    
    return jsonify(result), 200
