from flask import Blueprint, request, jsonify, session
from models.user import db, User
from models.client import Client

client_bp = Blueprint("client", __name__)

def require_admin():
    """Decorator para verificar se é admin"""
    user_id = session.get("user_id")
    if not user_id:
        return None
    user = User.query.get(user_id)
    if not user or user.role != "admin":
        return None
    return user

@client_bp.route("/clients", methods=["GET"])
def get_clients():
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    # Super admin vê todos os clientes, admin de cliente vê apenas o seu
    if admin.client_id is None:  # Super admin
        clients = Client.query.all()
    else:  # Admin de cliente
        clients = Client.query.filter_by(id=admin.client_id).all()
    
    return jsonify([client.to_dict() for client in clients]), 200

@client_bp.route("/clients/<int:client_id>", methods=["GET"])
def get_client(client_id):
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    client = Client.query.get(client_id)
    if not client:
        return jsonify({"error": "Cliente não encontrado"}), 404
    
    # Verificar permissão
    if admin.client_id is not None and admin.client_id != client_id:
        return jsonify({"error": "Acesso negado"}), 403
    
    return jsonify(client.to_dict()), 200

@client_bp.route("/clients", methods=["POST"])
def create_client():
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    # Apenas super admin pode criar clientes
    if admin.client_id is not None:
        return jsonify({"error": "Apenas super administradores podem criar clientes"}), 403
    
    try:
        data = request.get_json()
        
        # Validações básicas
        if not data.get("company_name") or not data.get("name") or not data.get("email"):
            return jsonify({"error": "Razão social, nome do contato e email são obrigatórios"}), 400
        
        # Verifica se email já existe
        existing_client = Client.query.filter_by(email=data.get("email")).first()
        if existing_client:
            return jsonify({"error": "Email já cadastrado"}), 400
        
        new_client = Client(
            company_name=data.get("company_name"),
            fantasy_name=data.get("fantasy_name"),
            cnpj=data.get("cnpj"),
            name=data.get("name"),
            email=data.get("email"),
            phone=data.get("phone"),
            sector=data.get("sector"),
            company_size=data.get("company_size"),
            subscription_type=data.get("subscription_type", "basic"),
            primary_color=data.get("primary_color", "#4f46e5"),
            secondary_color=data.get("secondary_color", "#6366f1"),
            is_active=data.get("is_active", True)
        )
        
        # Define limites baseados no plano
        new_client.set_plan_limits()
        
        db.session.add(new_client)
        db.session.commit()
        
        return jsonify({"message": "Cliente criado com sucesso", "client": new_client.to_dict()}), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@client_bp.route("/clients/<int:client_id>", methods=["PUT"])
def update_client(client_id):
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    try:
        client = Client.query.get(client_id)
        if not client:
            return jsonify({"error": "Cliente não encontrado"}), 404
        
        # Admin de cliente só pode editar seu próprio cliente
        if admin.client_id is not None and client.id != admin.client_id:
            return jsonify({"error": "Acesso negado"}), 403
        
        data = request.get_json()
        
        # Verifica se email já existe (exceto para o próprio cliente)
        if data.get("email") and data.get("email") != client.email:
            existing_client = Client.query.filter_by(email=data.get("email")).first()
            if existing_client:
                return jsonify({"error": "Email já cadastrado"}), 400
        
        client.company_name = data.get("company_name", client.company_name)
        client.fantasy_name = data.get("fantasy_name", client.fantasy_name)
        client.cnpj = data.get("cnpj", client.cnpj)
        client.name = data.get("name", client.name)
        client.email = data.get("email", client.email)
        client.phone = data.get("phone", client.phone)
        client.sector = data.get("sector", client.sector)
        client.company_size = data.get("company_size", client.company_size)
        client.primary_color = data.get("primary_color", client.primary_color)
        client.secondary_color = data.get("secondary_color", client.secondary_color)
        client.is_active = data.get("is_active", client.is_active)
        
        # Apenas super admin pode alterar plano
        if admin.client_id is None and data.get("subscription_type"):
            client.subscription_type = data.get("subscription_type")
            client.set_plan_limits()
        
        db.session.commit()
        
        return jsonify({"message": "Cliente atualizado com sucesso", "client": client.to_dict()}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@client_bp.route("/clients/<int:client_id>", methods=["DELETE"])
def delete_client(client_id):
    admin = require_admin()
    if not admin:
        return jsonify({"error": "Acesso negado"}), 403
    
    # Apenas super admin pode deletar clientes
    if admin.client_id is not None:
        return jsonify({"error": "Apenas super administradores podem deletar clientes"}), 403
    
    try:
        client = Client.query.get(client_id)
        if not client:
            return jsonify({"error": "Cliente não encontrado"}), 404
        
        # Verifica se há usuários ou dashboards associados
        if client.get_user_count() > 0:
            return jsonify({"error": "Não é possível deletar cliente com usuários associados"}), 400
        
        if client.get_dashboard_count() > 0:
            return jsonify({"error": "Não é possível deletar cliente com dashboards associados"}), 400
        
        # Exclusão lógica
        client.is_active = False
        db.session.commit()
        
        return jsonify({"message": "Cliente desativado com sucesso"}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

