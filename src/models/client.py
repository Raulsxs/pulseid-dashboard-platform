from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

# Importa db do user.py para evitar importação circular
from .user import db

class Client(db.Model):
    __tablename__ = 'clients'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    company_name = db.Column(db.String(150), nullable=False)
    fantasy_name = db.Column(db.String(150))
    cnpj = db.Column(db.String(18))
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(20))
    address = db.Column(db.Text)
    logo_url = db.Column(db.String(255))
    
    # Configurações do cliente
    primary_color = db.Column(db.String(7), default='#4f46e5')  # Cor primária em hex
    secondary_color = db.Column(db.String(7), default='#6366f1')  # Cor secundária em hex
    custom_domain = db.Column(db.String(100))  # Domínio personalizado opcional
    
    # Informações empresariais
    sector = db.Column(db.String(50))  # Setor de atividade
    company_size = db.Column(db.String(20))  # Tamanho da empresa
    
    # Status e controle
    is_active = db.Column(db.Boolean, default=True)
    subscription_type = db.Column(db.String(20), default='basic')  # basic, premium, enterprise
    max_users = db.Column(db.Integer, default=5)
    max_dashboards = db.Column(db.Integer, default=3)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'company_name': self.company_name,
            'fantasy_name': self.fantasy_name,
            'cnpj': self.cnpj,
            'email': self.email,
            'phone': self.phone,
            'address': self.address,
            'logo_url': self.logo_url,
            'primary_color': self.primary_color,
            'secondary_color': self.secondary_color,
            'custom_domain': self.custom_domain,
            'sector': self.sector,
            'company_size': self.company_size,
            'is_active': self.is_active,
            'subscription_type': self.subscription_type,
            'max_users': self.max_users,
            'max_dashboards': self.max_dashboards,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'user_count': self.get_user_count(),
            'dashboard_count': self.get_dashboard_count()
        }
    
    def get_user_count(self):
        """Retorna o número de usuários ativos do cliente"""
        from .user import User
        return User.query.filter_by(client_id=self.id, is_active=True).count()
    
    def get_dashboard_count(self):
        """Retorna o número de dashboards ativos do cliente"""
        from .dashboard import Dashboard
        return Dashboard.query.filter_by(client_id=self.id, is_active=True).count()
    
    def can_add_user(self):
        """Verifica se o cliente pode adicionar mais usuários"""
        return self.get_user_count() < self.max_users
    
    def can_add_dashboard(self):
        """Verifica se o cliente pode adicionar mais dashboards"""
        return self.get_dashboard_count() < self.max_dashboards
    
    def set_plan_limits(self):
        """Define os limites baseados no plano de assinatura"""
        if self.subscription_type == 'basic':
            self.max_users = 5
            self.max_dashboards = 3
        elif self.subscription_type == 'premium':
            self.max_users = 20
            self.max_dashboards = 10
        elif self.subscription_type == 'enterprise':
            self.max_users = 999
            self.max_dashboards = 999

