from flask import Blueprint, jsonify, request, session
from datetime import datetime, timedelta
from sqlalchemy import func, desc
from models.user import User, db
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



@analytics_bp.route('/api/analytics/dashboard-views', methods=['GET'])
def get_dashboard_views():
    """Retorna estatísticas de visualizações de dashboards"""
    try:
        if 'user_id' not in session:
            return jsonify({'error': 'Não autorizado'}), 401
        
        from models.dashboard_view import DashboardView
        
        # Parâmetros de período
        period = request.args.get('period', '7')  # dias
        days = int(period)
        start_date = datetime.now() - timedelta(days=days)
        
        # Visualizações por dashboard
        dashboard_views = db.session.query(
            Dashboard.title,
            func.count(DashboardView.id).label('views')
        ).join(
            DashboardView, Dashboard.id == DashboardView.dashboard_id
        ).filter(
            DashboardView.viewed_at >= start_date
        ).group_by(
            Dashboard.id, Dashboard.title
        ).order_by(
            desc('views')
        ).limit(10).all()
        
        # Visualizações por dia
        daily_views = []
        for i in range(days):
            date = datetime.now() - timedelta(days=i)
            date_start = date.replace(hour=0, minute=0, second=0, microsecond=0)
            date_end = date.replace(hour=23, minute=59, second=59, microsecond=999999)
            
            view_count = DashboardView.query.filter(
                DashboardView.viewed_at >= date_start,
                DashboardView.viewed_at <= date_end
            ).count()
            
            daily_views.append({
                'date': date.strftime('%d/%m'),
                'views': view_count
            })
        
        daily_views.reverse()
        
        return jsonify({
            'success': True,
            'dashboard_views': [
                {'dashboard': dv[0], 'views': dv[1]} 
                for dv in dashboard_views
            ],
            'daily_views': daily_views,
            'total_views': sum(dv[1] for dv in dashboard_views)
        })
        
    except Exception as e:
        print(f"Erro ao obter visualizações: {e}")
        return jsonify({'error': 'Erro interno do servidor'}), 500

@analytics_bp.route('/api/analytics/user-activity', methods=['GET'])
def get_user_activity():
    """Retorna estatísticas de atividade de usuários"""
    try:
        if 'user_id' not in session:
            return jsonify({'error': 'Não autorizado'}), 401
        
        from models.dashboard_view import DashboardView
        
        period = request.args.get('period', '30')
        days = int(period)
        start_date = datetime.now() - timedelta(days=days)
        
        # Usuários mais ativos (por visualizações)
        active_users = db.session.query(
            User.name,
            func.count(DashboardView.id).label('views')
        ).join(
            DashboardView, User.id == DashboardView.user_id
        ).filter(
            DashboardView.viewed_at >= start_date
        ).group_by(
            User.id, User.name
        ).order_by(
            desc('views')
        ).limit(10).all()
        
        # Taxa de engajamento (usuários ativos / total)
        total_users = User.query.filter_by(is_active=True).count()
        active_user_count = db.session.query(
            func.count(func.distinct(DashboardView.user_id))
        ).filter(
            DashboardView.viewed_at >= start_date
        ).scalar()
        
        engagement_rate = (active_user_count / total_users * 100) if total_users > 0 else 0
        
        return jsonify({
            'success': True,
            'active_users': [
                {'user': au[0], 'views': au[1]} 
                for au in active_users
            ],
            'engagement_rate': round(engagement_rate, 2),
            'total_users': total_users,
            'active_users_count': active_user_count
        })
        
    except Exception as e:
        print(f"Erro ao obter atividade de usuários: {e}")
        return jsonify({'error': 'Erro interno do servidor'}), 500

@analytics_bp.route('/api/analytics/export-advanced', methods=['POST'])
def export_advanced_report():
    """Exporta relatórios avançados com múltiplos formatos"""
    try:
        if 'user_id' not in session:
            return jsonify({'error': 'Não autorizado'}), 401
        
        from models.dashboard_view import DashboardView
        from models.comment import Comment
        
        data = request.get_json()
        report_type = data.get('type', 'dashboard_views')
        format_type = data.get('format', 'json')
        period = int(data.get('period', '30'))
        
        start_date = datetime.now() - timedelta(days=period)
        
        if report_type == 'dashboard_views':
            # Relatório de visualizações
            views = db.session.query(
                Dashboard.title,
                Dashboard.category,
                Client.company_name,
                func.count(DashboardView.id).label('views'),
                func.avg(DashboardView.duration_seconds).label('avg_duration')
            ).join(
                DashboardView, Dashboard.id == DashboardView.dashboard_id
            ).join(
                Client, Dashboard.client_id == Client.id
            ).filter(
                DashboardView.viewed_at >= start_date
            ).group_by(
                Dashboard.id, Dashboard.title, Dashboard.category, Client.company_name
            ).all()
            
            report_data = {
                'report_type': 'Visualizações de Dashboards',
                'period': f'Últimos {period} dias',
                'generated_at': datetime.now().isoformat(),
                'data': [
                    {
                        'dashboard': v[0],
                        'category': v[1],
                        'client': v[2],
                        'views': v[3],
                        'avg_duration_minutes': round(v[4] / 60, 2) if v[4] else 0
                    } for v in views
                ]
            }
            
        elif report_type == 'user_engagement':
            # Relatório de engajamento
            users = db.session.query(
                User.name,
                User.email,
                Client.company_name,
                func.count(DashboardView.id).label('views'),
                func.count(Comment.id).label('comments')
            ).outerjoin(
                DashboardView, User.id == DashboardView.user_id
            ).outerjoin(
                Comment, User.id == Comment.user_id
            ).outerjoin(
                Client, User.client_id == Client.id
            ).filter(
                User.is_active == True
            ).group_by(
                User.id, User.name, User.email, Client.company_name
            ).all()
            
            report_data = {
                'report_type': 'Engajamento de Usuários',
                'period': f'Últimos {period} dias',
                'generated_at': datetime.now().isoformat(),
                'data': [
                    {
                        'user': u[0],
                        'email': u[1],
                        'client': u[2] or 'N/A',
                        'views': u[3],
                        'comments': u[4]
                    } for u in users
                ]
            }
            
        else:
            return jsonify({'error': 'Tipo de relatório inválido'}), 400
        
        # Retornar dados
        if format_type == 'json':
            return jsonify({
                'success': True,
                'data': report_data,
                'filename': f'relatorio_{report_type}_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json'
            })
        elif format_type == 'csv':
            # TODO: Implementar exportação CSV
            return jsonify({'error': 'Formato CSV em desenvolvimento'}), 501
        elif format_type == 'pdf':
            # TODO: Implementar exportação PDF
            return jsonify({'error': 'Formato PDF em desenvolvimento'}), 501
        else:
            return jsonify({'error': 'Formato não suportado'}), 400
            
    except Exception as e:
        print(f"Erro ao exportar relatório avançado: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Erro interno do servidor'}), 500
