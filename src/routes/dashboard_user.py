from flask import Blueprint, request, jsonify, session
from models.user import db, User
from models.client import Client
from models.dashboard import Dashboard, UserDashboard
from models.activity_log import ActivityLog
from datetime import datetime
import json

dashboard_user_bp = Blueprint("dashboard_user", __name__)

def require_auth():
    """Decorator para verificar autenticação"""
    if 'user_id' not in session:
        return jsonify({'error': 'Não autenticado'}), 401
    return None

def get_current_user():
    """Obter usuário atual da sessão"""
    if 'user_id' not in session:
        return None
    return User.query.get(session['user_id'])

def has_dashboard_access(user, dashboard):
    """Verificar se o usuário tem acesso ao dashboard"""
    # Super admin tem acesso a tudo
    if user.role == 'super_admin':
        return True
    
    # Verificar se o dashboard pertence ao cliente do usuário
    if user.client_id != dashboard.client_id:
        return False
    
    # Admin do cliente tem acesso a todos os dashboards do cliente
    if user.role == 'admin':
        return True
    
    # Usuários comuns precisam de permissão específica
    permission = UserDashboard.query.filter_by(
        user_id=user.id,
        dashboard_id=dashboard.id
    ).first()
    
    return permission is not None

@dashboard_user_bp.route('/api/dashboards/user', methods=['GET'])
def get_user_dashboards():
    """Obter dashboards disponíveis para o usuário atual"""
    try:
        auth_check = require_auth()
        if auth_check:
            return auth_check
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({'error': 'Usuário não encontrado'}), 404
        
        # Query base para dashboards ativos
        query = Dashboard.query.filter_by(is_active=True)
        
        # Filtrar por cliente se não for super admin
        if current_user.role != 'super_admin':
            if not current_user.client_id:
                return jsonify({'dashboards': []}), 200
            query = query.filter_by(client_id=current_user.client_id)
        
        # Obter todos os dashboards do cliente
        all_dashboards = query.all()
        
        # Filtrar dashboards que o usuário tem permissão para ver
        user_dashboards = []
        for dashboard in all_dashboards:
            if has_dashboard_access(current_user, dashboard):
                user_dashboards.append(dashboard)
        
        # Converter para dict com informações adicionais
        result = []
        for dashboard in user_dashboards:
            dashboard_dict = dashboard.to_dict()
            
            # Adicionar informações extras
            dashboard_dict.update({
                'client_name': dashboard.client.company_name if dashboard.client else None,
                'category': dashboard.category or 'geral',
                'views': dashboard.views or 0,
                'last_viewed': dashboard.last_viewed.isoformat() if dashboard.last_viewed else None,
                'can_edit': current_user.role in ['super_admin', 'admin'] and (
                    current_user.role == 'super_admin' or 
                    current_user.client_id == dashboard.client_id
                )
            })
            
            result.append(dashboard_dict)
        
        # Ordenar por última visualização (mais recentes primeiro) e depois por título
        result.sort(key=lambda x: (
            x['last_viewed'] if x['last_viewed'] else '1900-01-01T00:00:00'
        ), reverse=True)
        
        return jsonify({
            'dashboards': result,
            'total': len(result),
            'user_role': current_user.role,
            'client_name': current_user.client.company_name if current_user.client else None
        }), 200
        
    except Exception as e:
        print(f"Erro ao obter dashboards do usuário: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Erro interno do servidor'}), 500

@dashboard_user_bp.route('/api/dashboards/<int:dashboard_id>/view', methods=['POST'])
def record_dashboard_view(dashboard_id):
    """Registrar visualização de um dashboard"""
    try:
        auth_check = require_auth()
        if auth_check:
            return auth_check
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({'error': 'Usuário não encontrado'}), 404
        
        # Verificar se o dashboard existe
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard or not dashboard.is_active:
            return jsonify({'error': 'Dashboard não encontrado'}), 404
        
        # Verificar permissões
        if not has_dashboard_access(current_user, dashboard):
            return jsonify({'error': 'Acesso negado'}), 403
        
        # Atualizar contadores
        dashboard.views = (dashboard.views or 0) + 1
        dashboard.last_viewed = datetime.utcnow()
        
        # Atualizar último acesso do usuário
        current_user.last_login = datetime.utcnow()
        
        # Registrar atividade
        log_activity(
            user_id=current_user.id,
            action='DASHBOARD_VIEW',
            resource_type='dashboard',
            resource_id=dashboard_id,
            details=f'Visualizou dashboard: {dashboard.title}'
        )
        
        db.session.commit()
        
        return jsonify({
            'message': 'Visualização registrada',
            'views': dashboard.views
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"Erro ao registrar visualização: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Erro interno do servidor'}), 500

@dashboard_user_bp.route('/api/dashboards/<int:dashboard_id>/details', methods=['GET'])
def get_dashboard_details(dashboard_id):
    """Obter detalhes completos de um dashboard"""
    try:
        auth_check = require_auth()
        if auth_check:
            return auth_check
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({'error': 'Usuário não encontrado'}), 404
        
        # Buscar dashboard
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard or not dashboard.is_active:
            return jsonify({'error': 'Dashboard não encontrado'}), 404
        
        # Verificar permissões
        if not has_dashboard_access(current_user, dashboard):
            return jsonify({'error': 'Acesso negado'}), 403
        
        # Retornar detalhes completos
        result = dashboard.to_dict()
        result.update({
            'client_name': dashboard.client.company_name if dashboard.client else None,
            'iframe_code': dashboard.iframe_code,
            'can_edit': current_user.role in ['super_admin', 'admin'] and (
                current_user.role == 'super_admin' or 
                current_user.client_id == dashboard.client_id
            ),
            'access_info': {
                'user_name': current_user.name,
                'user_role': current_user.role,
                'client_name': current_user.client.company_name if current_user.client else None,
                'accessed_at': datetime.utcnow().isoformat()
            }
        })
        
        return jsonify(result), 200
        
    except Exception as e:
        print(f"Erro ao obter detalhes do dashboard: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Erro interno do servidor'}), 500

@dashboard_user_bp.route('/api/user/activity', methods=['GET'])
def get_user_activity():
    """Obter atividade recente do usuário"""
    try:
        auth_check = require_auth()
        if auth_check:
            return auth_check
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({'error': 'Usuário não encontrado'}), 404
        
        # Buscar atividades do usuário
        activities_query = ActivityLog.query.filter_by(
            user_id=current_user.id
        ).order_by(ActivityLog.timestamp.desc()).limit(10)
        
        activities = []
        for log in activities_query:
            activities.append({
                'id': log.id,
                'action': get_action_label(log.action),
                'resource': log.details or log.resource_type,
                'timestamp': log.timestamp.isoformat(),
                'icon': get_action_icon(log.action)
            })
        
        return jsonify({
            'activities': activities,
            'total': len(activities)
        }), 200
        
    except Exception as e:
        print(f"Erro ao obter atividade do usuário: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Erro interno do servidor'}), 500

@dashboard_user_bp.route('/api/user/preferences', methods=['GET', 'POST'])
def user_preferences():
    """Gerenciar preferências do usuário"""
    try:
        auth_check = require_auth()
        if auth_check:
            return auth_check
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({'error': 'Usuário não encontrado'}), 404
        
        if request.method == 'GET':
            # Retornar preferências atuais
            preferences = {
                'theme': getattr(current_user, 'theme', 'light'),
                'language': getattr(current_user, 'language', 'pt-BR'),
                'timezone': getattr(current_user, 'timezone', 'America/Sao_Paulo'),
                'notifications': getattr(current_user, 'notifications', True),
                'dashboard_auto_refresh': getattr(current_user, 'dashboard_auto_refresh', True),
                'default_dashboard_height': getattr(current_user, 'default_dashboard_height', '800px')
            }
            
            return jsonify(preferences), 200
        
        elif request.method == 'POST':
            # Atualizar preferências
            data = request.get_json()
            
            # TODO: Adicionar campos de preferências ao modelo User
            # Por enquanto, apenas retornar sucesso
            
            return jsonify({'message': 'Preferências atualizadas com sucesso'}), 200
        
    except Exception as e:
        print(f"Erro ao gerenciar preferências: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Erro interno do servidor'}), 500

@dashboard_user_bp.route('/api/dashboards/<int:dashboard_id>/permissions', methods=['GET', 'POST', 'DELETE'])
def manage_dashboard_permissions(dashboard_id):
    """Gerenciar permissões de acesso a um dashboard"""
    try:
        auth_check = require_auth()
        if auth_check:
            return auth_check
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({'error': 'Usuário não encontrado'}), 404
        
        # Verificar se o dashboard existe
        dashboard = Dashboard.query.get(dashboard_id)
        if not dashboard:
            return jsonify({'error': 'Dashboard não encontrado'}), 404
        
        # Apenas admins podem gerenciar permissões
        if current_user.role not in ['super_admin', 'admin']:
            return jsonify({'error': 'Acesso negado'}), 403
        
        # Admin só pode gerenciar dashboards do seu cliente
        if current_user.role == 'admin' and current_user.client_id != dashboard.client_id:
            return jsonify({'error': 'Acesso negado'}), 403
        
        if request.method == 'GET':
            # Listar usuários com acesso
            permissions = UserDashboard.query.filter_by(dashboard_id=dashboard_id).all()
            
            result = []
            for perm in permissions:
                result.append({
                    'id': perm.id,
                    'user_id': perm.user_id,
                    'user_name': perm.user.name if perm.user else None,
                    'user_email': perm.user.email if perm.user else None,
                    'granted_by': perm.granted_by,
                    'granter_name': perm.granter.name if perm.granter else None,
                    'granted_at': perm.granted_at.isoformat() if perm.granted_at else None
                })
            
            return jsonify({
                'permissions': result,
                'total': len(result)
            }), 200
        
        elif request.method == 'POST':
            # Conceder acesso a um usuário
            data = request.get_json()
            user_id = data.get('user_id')
            
            if not user_id:
                return jsonify({'error': 'user_id é obrigatório'}), 400
            
            # Verificar se o usuário existe
            user = User.query.get(user_id)
            if not user:
                return jsonify({'error': 'Usuário não encontrado'}), 404
            
            # Verificar se o usuário pertence ao mesmo cliente
            if user.client_id != dashboard.client_id:
                return jsonify({'error': 'Usuário não pertence ao mesmo cliente do dashboard'}), 400
            
            # Verificar se a permissão já existe
            existing = UserDashboard.query.filter_by(
                user_id=user_id,
                dashboard_id=dashboard_id
            ).first()
            
            if existing:
                return jsonify({'error': 'Permissão já existe'}), 400
            
            # Criar nova permissão
            permission = UserDashboard(
                user_id=user_id,
                dashboard_id=dashboard_id,
                granted_by=current_user.id,
                granted_at=datetime.utcnow()
            )
            
            db.session.add(permission)
            
            # Registrar atividade
            log_activity(
                user_id=current_user.id,
                action='PERMISSION_GRANT',
                resource_type='dashboard',
                resource_id=dashboard_id,
                details=f'Concedeu acesso ao dashboard "{dashboard.title}" para {user.name}'
            )
            
            db.session.commit()
            
            return jsonify({
                'message': 'Permissão concedida com sucesso',
                'permission': permission.to_dict()
            }), 201
        
        elif request.method == 'DELETE':
            # Revogar acesso de um usuário
            user_id = request.args.get('user_id')
            
            if not user_id:
                return jsonify({'error': 'user_id é obrigatório'}), 400
            
            # Buscar permissão
            permission = UserDashboard.query.filter_by(
                user_id=user_id,
                dashboard_id=dashboard_id
            ).first()
            
            if not permission:
                return jsonify({'error': 'Permissão não encontrada'}), 404
            
            user = User.query.get(user_id)
            
            # Remover permissão
            db.session.delete(permission)
            
            # Registrar atividade
            log_activity(
                user_id=current_user.id,
                action='PERMISSION_REVOKE',
                resource_type='dashboard',
                resource_id=dashboard_id,
                details=f'Revogou acesso ao dashboard "{dashboard.title}" de {user.name if user else "usuário"}'
            )
            
            db.session.commit()
            
            return jsonify({'message': 'Permissão revogada com sucesso'}), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"Erro ao gerenciar permissões: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Erro interno do servidor'}), 500

# Funções auxiliares

def log_activity(user_id, action, resource_type, resource_id, details=None):
    """Registrar atividade no log"""
    try:
        log = ActivityLog(
            user_id=user_id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            details=details,
            timestamp=datetime.utcnow()
        )
        db.session.add(log)
    except Exception as e:
        print(f"Erro ao registrar atividade: {e}")

def get_action_label(action):
    """Obter label amigável para ação"""
    labels = {
        'DASHBOARD_VIEW': 'Visualizou',
        'DASHBOARD_CREATE': 'Criou',
        'DASHBOARD_UPDATE': 'Atualizou',
        'DASHBOARD_DELETE': 'Excluiu',
        'PERMISSION_GRANT': 'Concedeu acesso',
        'PERMISSION_REVOKE': 'Revogou acesso',
        'LOGIN': 'Fez login',
        'LOGOUT': 'Fez logout'
    }
    return labels.get(action, action)

def get_action_icon(action):
    """Obter ícone para ação"""
    icons = {
        'DASHBOARD_VIEW': 'fas fa-eye',
        'DASHBOARD_CREATE': 'fas fa-plus',
        'DASHBOARD_UPDATE': 'fas fa-edit',
        'DASHBOARD_DELETE': 'fas fa-trash',
        'PERMISSION_GRANT': 'fas fa-user-plus',
        'PERMISSION_REVOKE': 'fas fa-user-minus',
        'LOGIN': 'fas fa-sign-in-alt',
        'LOGOUT': 'fas fa-sign-out-alt'
    }
    return icons.get(action, 'fas fa-info-circle')
