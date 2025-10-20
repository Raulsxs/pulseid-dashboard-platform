import os
import sys
# DON'T CHANGE: Add the src directory to the Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, send_from_directory
from flask_cors import CORS
from models.user import db, User
from models.client import Client
from models.dashboard import Dashboard, UserDashboard
from models.notification import Notification
from models.favorite import Favorite
from models.dashboard_view import DashboardView
from models.comment import Comment

def create_app():
    app = Flask(__name__, static_folder='static')
    
    # Configurações
    app.config['SECRET_KEY'] = 'pulse-dashboard-secret-key-2024'
    
    # Configuração do banco de dados
    # Suporta MySQL se PyMySQL estiver disponível, senão usa SQLite
    try:
        import pymysql
        mysql_host = os.getenv('MYSQL_HOST')
        mysql_port = os.getenv('MYSQL_PORT', '3306')
        mysql_user = os.getenv('MYSQL_USER')
        mysql_password = os.getenv('MYSQL_PASSWORD', '')
        mysql_database = os.getenv('MYSQL_DATABASE')
        
        if mysql_host and mysql_user and mysql_database:
            # Configuração MySQL
            app.config['SQLALCHEMY_DATABASE_URI'] = f'mysql+pymysql://{mysql_user}:{mysql_password}@{mysql_host}:{mysql_port}/{mysql_database}?charset=utf8mb4'
            print(f"✓ Usando MySQL: {mysql_user}@{mysql_host}:{mysql_port}/{mysql_database}")
        else:
            # SQLite se variáveis não estiverem definidas
            app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///app.db'
            print("✓ Usando SQLite")
    except ImportError:
        # SQLite se PyMySQL não estiver disponível
        app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///app.db'
        print("✓ Usando SQLite (PyMySQL não disponível)")
    
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
        'pool_pre_ping': True,
        'pool_recycle': 300,
    }
    
    # Inicializa extensões
    db.init_app(app)
    CORS(app, supports_credentials=True)
    
    # Cria diretório do banco se não existir
    os.makedirs('database', exist_ok=True)
    
    # Importa e registra blueprints
    from routes.auth import auth_bp
    from routes.user import user_bp
    from routes.dashboard import dashboard_bp
    from routes.client import client_bp
    from routes.dashboard_user import dashboard_user_bp
    from routes.analytics import analytics_bp
    from routes.notification import notification_bp
    from routes.favorite import favorite_bp
    from routes.dashboard_view_route import dashboard_view_bp
    from routes.comment import comment_bp
    from routes.ai_assistant import ai_assistant_bp
    from routes.dashboard_ai import dashboard_ai_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api')
    app.register_blueprint(user_bp, url_prefix='/api')
    app.register_blueprint(dashboard_bp, url_prefix='/api')
    app.register_blueprint(client_bp, url_prefix='/api')
    app.register_blueprint(dashboard_user_bp, url_prefix='/api')
    app.register_blueprint(analytics_bp, url_prefix='/api')
    app.register_blueprint(notification_bp, url_prefix='/api')
    app.register_blueprint(favorite_bp, url_prefix='/api')
    app.register_blueprint(dashboard_view_bp, url_prefix='/api')
    app.register_blueprint(comment_bp, url_prefix='/api')
    app.register_blueprint(ai_assistant_bp, url_prefix='/api')
    app.register_blueprint(dashboard_ai_bp, url_prefix='/api')
    
    # Rota para servir arquivos estáticos
    @app.route('/')
    def index():
        return send_from_directory(app.static_folder, 'index.html')
    
    @app.route('/<path:filename>')
    def static_files(filename):
        return send_from_directory(app.static_folder, filename)
    
    # Cria tabelas e dados iniciais
    with app.app_context():
        db.create_all()
        create_initial_data()
    
    return app

def create_initial_data():
    # Verifica se já existem dados
    if User.query.first():
        return
    
    # Cria clientes de exemplo
    client1 = Client(
        name='João Silva',
        company_name='Empresa ABC Ltda',
        email='contato@empresaabc.com',
        phone='(11) 99999-9999',
        address='Rua das Flores, 123 - São Paulo/SP',
        primary_color='#1e40af',
        secondary_color='#64748b',
        subscription_type='premium',
        max_users=20,
        max_dashboards=10
    )
    
    client2 = Client(
        name='Maria Santos',
        company_name='Comércio XYZ S.A.',
        email='contato@comercioxyz.com',
        phone='(21) 88888-8888',
        address='Av. Principal, 456 - Rio de Janeiro/RJ',
        primary_color='#059669',
        secondary_color='#6b7280',
        subscription_type='basic',
        max_users=5,
        max_dashboards=3
    )
    
    db.session.add_all([client1, client2])
    db.session.commit()
    
    # Cria usuários
    # Super Admin (sem cliente)
    super_admin = User(
        name='Super Administrador',
        email='admin@pulse.com',
        role='admin',
        client_id=None
    )
    super_admin.set_password('admin123')
    
    # Admin do Cliente 1
    admin1 = User(
        name='Admin ABC',
        email='admin@empresaabc.com',
        role='admin',
        client_id=client1.id
    )
    admin1.set_password('admin123')
    
    # Usuário do Cliente 1
    user1 = User(
        name='Usuário ABC',
        email='user@empresaabc.com',
        role='user',
        client_id=client1.id
    )
    user1.set_password('user123')
    
    # Admin do Cliente 2
    admin2 = User(
        name='Admin XYZ',
        email='admin@comercioxyz.com',
        role='admin',
        client_id=client2.id
    )
    admin2.set_password('admin123')
    
    # Usuário do Cliente 2
    user2 = User(
        name='Usuário XYZ',
        email='user@comercioxyz.com',
        role='user',
        client_id=client2.id
    )
    user2.set_password('user123')
    
    db.session.add_all([super_admin, admin1, user1, admin2, user2])
    db.session.commit()
    
    # Cria dashboards usando o iframe fornecido
    iframe_url = 'https://app.powerbi.com/view?r=eyJrIjoiNTE0ZjZjZTItMTY0MS00NDI3LTllY2YtNjgyY2RmYmUyMzllIiwidCI6IjQzYzJjYWVlLWJlOTktNDc4ZC1hZTNiLTQwNzk0ZjhiMTc3NCJ9'
    
    # Dashboards para Cliente 1 (Empresa ABC)
    dashboards_client1 = [
        Dashboard(
            title='Dashboard Financeiro ABC',
            description='Análise financeira completa da Empresa ABC',
            url=iframe_url,
            icon='fas fa-dollar-sign',
            client_id=client1.id,
            created_by=admin1.id,
            iframe_height='1060px'
        ),
        Dashboard(
            title='Dashboard Operacional ABC',
            description='Métricas operacionais da Empresa ABC',
            url=iframe_url,
            icon='fas fa-cogs',
            client_id=client1.id,
            created_by=admin1.id,
            iframe_height='1060px'
        )
    ]
    
    # Dashboards para Cliente 2 (Comércio XYZ)
    dashboards_client2 = [
        Dashboard(
            title='Dashboard Vendas XYZ',
            description='Análise de vendas do Comércio XYZ',
            url=iframe_url,
            icon='fas fa-shopping-cart',
            client_id=client2.id,
            created_by=admin2.id,
            iframe_height='1060px'
        )
    ]
    
    all_dashboards = dashboards_client1 + dashboards_client2
    db.session.add_all(all_dashboards)
    db.session.commit()
    
    # Concede acesso aos dashboards para os usuários
    user_dashboard_permissions = [
        # Usuário 1 tem acesso aos dashboards do Cliente 1
        UserDashboard(user_id=user1.id, dashboard_id=dashboards_client1[0].id, granted_by=admin1.id),
        UserDashboard(user_id=user1.id, dashboard_id=dashboards_client1[1].id, granted_by=admin1.id),
        
        # Usuário 2 tem acesso ao dashboard do Cliente 2
        UserDashboard(user_id=user2.id, dashboard_id=dashboards_client2[0].id, granted_by=admin2.id),
    ]
    
    db.session.add_all(user_dashboard_permissions)
    db.session.commit()
    
    print("Dados iniciais criados com sucesso!")
    print("Super Admin: admin@pulse.com / admin123")
    print("Admin ABC: admin@empresaabc.com / admin123")
    print("User ABC: user@empresaabc.com / user123")
    print("Admin XYZ: admin@comercioxyz.com / admin123")
    print("User XYZ: user@comercioxyz.com / user123")

if __name__ == '__main__':
    app = create_app()
    app.run(host='0.0.0.0', port=5000, debug=True)

