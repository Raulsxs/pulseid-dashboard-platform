from flask import Blueprint, jsonify, request, session
from datetime import datetime, timedelta
from sqlalchemy import func, desc
from models.user import User
from models.client import Client
from models.dashboard import Dashboard
from models.activity_log import ActivityLog
import json

analytics_bp = Blueprint('analytics', __name__)

@analytics_bp.route('/api/analytics/stats', methods=['GET'])
def get_stats():
    """Retorna estatísticas gerais da plataforma"""
    try:
        # Verificar se usuário está logado
        if 'user_id' not in session:
            return jsonify({'error': 'Não autorizado'}), 401
        
        user = User.query.get(session['user_id'])
        if not user:
            return jsonify({'error': 'Usuário não encontrado'}), 404
        
        # Estatísticas básicas
        total_users = User.query.filter_by(is_active=True).count()
        total_clients = Client.query.filter_by(is_active=True).count()
        total_dashboards = Dashboard.query.filter_by(is_active=True).count()
        
        # Visualizações totais (soma de view_count de todos os dashboards)
        total_views = Dashboard.query.with_entities(func.sum(Dashboard.view_count)).scalar() or 0
        
        # Estatísticas por período (últimos 30 dias)
        thirty_days_ago = datetime.now() - timedelta(days=30)
        
        # Novos usuários nos últimos 30 dias
        new_users = User.query.filter(User.created_at >= thirty_days_ago).count()
        
        # Dashboards mais acessados
        top_dashboards = Dashboard.query.filter_by(is_active=True)\
            .order_by(desc(Dashboard.view_count))\
            .limit(5)\
            .all()
        
        # Atividade recente (últimos 10 logs)
        recent_activity = ActivityLog.query\
            .order_by(desc(ActivityLog.created_at))\
            .limit(10)\
            .all()
        
        # Dados para gráfico de logins por dia (últimos 7 dias)
        login_data = []
        for i in range(7):
            date = datetime.now() - timedelta(days=i)
            date_start = date.replace(hour=0, minute=0, second=0, microsecond=0)
            date_end = date.replace(hour=23, minute=59, second=59, microsecond=999999)
            
            login_count = ActivityLog.query.filter(
                ActivityLog.action == 'login',
                ActivityLog.created_at >= date_start,
                ActivityLog.created_at <= date_end
            ).count()
            
            login_data.append({
                'date': date.strftime('%d/%m'),
                'logins': login_count
            })
        
        login_data.reverse()  # Ordem cronológica
        
        # Distribuição de usuários por cliente
        client_stats = []
        clients = Client.query.filter_by(is_active=True).all()
        for client in clients:
            user_count = User.query.filter_by(client_id=client.id, is_active=True).count()
            dashboard_count = Dashboard.query.filter_by(client_id=client.id, is_active=True).count()
            
            client_stats.append({
                'id': client.id,
                'name': client.company_name,
                'users': user_count,
                'dashboards': dashboard_count,
                'plan': client.subscription_plan
            })
        
        return jsonify({
            'success': True,
            'stats': {
                'total_users': total_users,
                'total_clients': total_clients,
                'total_dashboards': total_dashboards,
                'total_views': total_views,
                'new_users_30d': new_users
            },
            'charts': {
                'login_data': login_data,
                'top_dashboards': [
                    {
                        'title': d.title,
                        'views': d.view_count,
                        'client': d.client.company_name if d.client else 'N/A'
                    } for d in top_dashboards
                ]
            },
            'recent_activity': [
                {
                    'id': log.id,
                    'user_name': log.user.name if log.user else 'Sistema',
                    'action': log.action,
                    'resource_type': log.resource_type,
                    'description': log.description,
                    'created_at': log.created_at.strftime('%d/%m/%Y %H:%M')
                } for log in recent_activity
            ],
            'client_stats': client_stats
        })
        
    except Exception as e:
        print(f"Erro ao obter estatísticas: {e}")
        return jsonify({'error': 'Erro interno do servidor'}), 500

@analytics_bp.route('/api/analytics/export', methods=['POST'])
def export_report():
    """Exporta relatórios em diferentes formatos"""
    try:
        if 'user_id' not in session:
            return jsonify({'error': 'Não autorizado'}), 401
        
        data = request.get_json()
        report_type = data.get('type', 'general')
        format_type = data.get('format', 'json')
        
        # Coletar dados baseado no tipo de relatório
        if report_type == 'general':
            # Relatório geral
            users = User.query.filter_by(is_active=True).all()
            clients = Client.query.filter_by(is_active=True).all()
            dashboards = Dashboard.query.filter_by(is_active=True).all()
            
            report_data = {
                'report_type': 'Relatório Geral',
                'generated_at': datetime.now().isoformat(),
                'summary': {
                    'total_users': len(users),
                    'total_clients': len(clients),
                    'total_dashboards': len(dashboards)
                },
                'users': [
                    {
                        'id': u.id,
                        'name': u.name,
                        'email': u.email,
                        'role': u.role,
                        'client': u.client.company_name if u.client else 'N/A',
                        'created_at': u.created_at.isoformat()
                    } for u in users
                ],
                'clients': [
                    {
                        'id': c.id,
                        'company_name': c.company_name,
                        'contact_name': c.contact_name,
                        'contact_email': c.contact_email,
                        'subscription_plan': c.subscription_plan,
                        'created_at': c.created_at.isoformat()
                    } for c in clients
                ],
                'dashboards': [
                    {
                        'id': d.id,
                        'title': d.title,
                        'client': d.client.company_name if d.client else 'N/A',
                        'category': d.category,
                        'view_count': d.view_count,
                        'created_at': d.created_at.isoformat()
                    } for d in dashboards
                ]
            }
            
        else:
            return jsonify({'error': 'Tipo de relatório inválido'}), 400
        
        # Retornar dados no formato solicitado
        if format_type == 'json':
            return jsonify({
                'success': True,
                'data': report_data,
                'filename': f'relatorio_{report_type}_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json'
            })
        else:
            return jsonify({'error': 'Formato não suportado'}), 400
            
    except Exception as e:
        print(f"Erro ao exportar relatório: {e}")
        return jsonify({'error': 'Erro interno do servidor'}), 500

@analytics_bp.route('/api/analytics/overview', methods=['GET'])
def get_analytics_overview():
    """Obter visão geral de analytics para área do usuário"""
    try:
        if 'user_id' not in session:
            return jsonify({'error': 'Não autorizado'}), 401
        
        current_user = User.query.get(session['user_id'])
        if not current_user:
            return jsonify({'error': 'Usuário não encontrado'}), 404
        
        # Apenas admins podem ver analytics
        if current_user.role not in ['super_admin', 'admin']:
            return jsonify({'error': 'Acesso negado'}), 403
        
        # Reutilizar dados do get_stats
        stats_response = get_stats()
        stats_data = stats_response.get_json()
        
        if stats_data.get('success'):
            return jsonify(stats_data), 200
        else:
            return jsonify({'error': 'Erro ao obter dados'}), 500
        
    except Exception as e:
        print(f"Erro ao obter analytics overview: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Erro interno do servidor'}), 500

