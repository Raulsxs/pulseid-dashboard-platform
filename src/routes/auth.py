from flask import Blueprint, request, jsonify, session
from models.user import db, User
from datetime import datetime

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/auth/login", methods=["POST"])
def login():
    try:
        data = request.get_json()
        email = data.get("email")
        password = data.get("password")
        
        if not email or not password:
            return jsonify({"error": "Email e senha são obrigatórios"}), 400
        
        user = User.query.filter_by(email=email, is_active=True).first()
        
        if not user or not user.check_password(password):
            return jsonify({"error": "Credenciais inválidas"}), 401
        
        # Atualiza último login
        user.last_login = datetime.utcnow()
        db.session.commit()
        
        # Cria sessão
        session["user_id"] = user.id
        session["user_email"] = user.email
        session["user_role"] = user.role
        session["client_id"] = user.client_id
        
        # Determinar redirecionamento baseado no papel do usuário
        redirect_url = '/admin.html'  # Default para admin e super_admin
        
        if user.role == 'user':
            redirect_url = '/dashboard.html'
        elif user.role == 'admin':
            # Admin de cliente vai para admin com visão limitada
            redirect_url = '/admin.html'
        elif user.role == 'super_admin':
            # Super admin vai para admin com visão completa
            redirect_url = '/admin.html'
        
        return jsonify({
            "message": "Login realizado com sucesso",
            "user": user.to_dict(),
            "redirect_url": redirect_url
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@auth_bp.route("/auth/logout", methods=["POST"])
def logout():
    try:
        session.clear()
        return jsonify({"message": "Logout realizado com sucesso"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@auth_bp.route("/auth/me", methods=["GET"])
def get_current_user():
    try:
        user_id = session.get("user_id")
        if not user_id:
            return jsonify({"error": "Usuário não autenticado"}), 401
        
        user = User.query.get(user_id)
        if not user or not user.is_active:
            session.clear()
            return jsonify({"error": "Usuário não encontrado ou inativo"}), 401
        
        return jsonify({"user": user.to_dict()}), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

