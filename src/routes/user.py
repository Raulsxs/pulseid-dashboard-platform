from flask import Blueprint, request, jsonify, session
from models.user import db, User
from models.client import Client

user_bp = Blueprint("user", __name__)

def require_admin():
    """Decorator para verificar se é admin"""
    user_id = session.get("user_id")
    if not user_id:
        return None
    user = User.query.get(user_id)
    if not user or user.role != "admin":
        return None
    return user

@user_bp.route("/users", methods=["GET"])
def get_users():
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    # Super admin vê todos os usuários, admin de cliente vê apenas usuários do seu cliente
    if admin.client_id is None:  # Super admin
        users = User.query.all()
    else:  # Admin de cliente
        users = User.query.filter_by(client_id=admin.client_id).all()
    
    return jsonify([user.to_dict() for user in users]), 200

@user_bp.route("/users/<int:user_id>", methods=["GET"])
def get_user(user_id):
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "Usuário não encontrado"}), 404
    
    # Verificar permissões: super admin pode ver todos, admin de cliente só pode ver usuários do seu cliente
    if admin.client_id is not None and user.client_id != admin.client_id:
        return jsonify({"error": "Acesso negado"}), 403
    
    return jsonify(user.to_dict()), 200

@user_bp.route("/users", methods=["POST"])
def create_user():
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    try:
        data = request.get_json()
        
        # Validações básicas
        if not data.get("name") or not data.get("email") or not data.get("password"):
            return jsonify({"error": "Nome, email e senha são obrigatórios"}), 400
        
        # Verifica se email já existe
        existing_user = User.query.filter_by(email=data.get("email")).first()
        if existing_user:
            return jsonify({"error": "Email já cadastrado"}), 400
        
        # Determina o client_id
        client_id = data.get("client_id")
        if admin.client_id is not None:  # Admin de cliente só pode criar usuários para seu cliente
            client_id = admin.client_id
        
        # Verifica se o cliente pode adicionar mais usuários
        if client_id:
            client = Client.query.get(client_id)
            if client and not client.can_add_user():
                return jsonify({"error": f"Cliente atingiu o limite de {client.max_users} usuários"}), 400
        
        new_user = User(
            name=data.get("name"),
            email=data.get("email"),
            role=data.get("role", "user"),
            client_id=client_id,
            department=data.get("department"),
            phone=data.get("phone"),
            is_active=data.get("is_active", True),
            force_password_change=data.get("force_password_change", False)
        )
        new_user.set_password(data.get("password"))
        
        db.session.add(new_user)
        db.session.commit()
        
        return jsonify({"message": "Usuário criado com sucesso", "user": new_user.to_dict()}), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@user_bp.route("/users/<int:user_id>", methods=["PUT"])
def update_user(user_id):
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({"error": "Usuário não encontrado"}), 404
        
        # Admin de cliente só pode editar usuários do seu cliente
        if admin.client_id is not None and user.client_id != admin.client_id:
            return jsonify({"error": "Acesso negado"}), 403
        
        data = request.get_json()
        
        # Verifica se email já existe (exceto para o próprio usuário)
        if data.get("email") and data.get("email") != user.email:
            existing_user = User.query.filter_by(email=data.get("email")).first()
            if existing_user:
                return jsonify({"error": "Email já cadastrado"}), 400
        
        user.name = data.get("name", user.name)
        user.email = data.get("email", user.email)
        user.role = data.get("role", user.role)
        user.department = data.get("department", user.department)
        user.phone = data.get("phone", user.phone)
        user.is_active = data.get("is_active", user.is_active)
        user.force_password_change = data.get("force_password_change", user.force_password_change)
        
        if data.get("password"):
            user.set_password(data.get("password"))
        
        db.session.commit()
        
        return jsonify({"message": "Usuário atualizado com sucesso", "user": user.to_dict()}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@user_bp.route("/users/<int:user_id>", methods=["DELETE"])
def delete_user(user_id):
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({"error": "Usuário não encontrado"}), 404
        
        # Admin de cliente só pode deletar usuários do seu cliente
        if admin.client_id is not None and user.client_id != admin.client_id:
            return jsonify({"error": "Acesso negado"}), 403
        
        # Não permite deletar a si mesmo
        if user.id == admin.id:
            return jsonify({"error": "Não é possível deletar seu próprio usuário"}), 400
        
        # Exclusão lógica
        user.is_active = False
        db.session.commit()
        
        return jsonify({"message": "Usuário desativado com sucesso"}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

