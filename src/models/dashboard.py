from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

# Importa db do user.py para evitar importação circular
from .user import db

class Dashboard(db.Model):
    __tablename__ = 'dashboards'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    url = db.Column(db.String(500), nullable=False)  # URL do Power BI
    icon = db.Column(db.String(50), default='fas fa-chart-bar')
    
    # Configurações de exibição
    iframe_width = db.Column(db.String(20), default='100%')
    iframe_height = db.Column(db.String(20), default='1060px')
    
    # Briefing detalhado do dashboard
    business_context = db.Column(db.Text)  # Contexto do negócio
    dashboard_objective = db.Column(db.Text)  # Objetivo do dashboard
    goals_metrics = db.Column(db.Text)  # Metas e métricas
    data_description = db.Column(db.Text)  # Descrição dos dados apresentados
    
    # Categorização e estatísticas
    category = db.Column(db.String(50), default='geral')
    views = db.Column(db.Integer, default=0)
    last_viewed = db.Column(db.DateTime)
    
    # Relacionamentos
    client_id = db.Column(db.Integer, db.ForeignKey('clients.id'), nullable=False)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    # Status
    is_active = db.Column(db.Boolean, default=True)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relacionamentos
    client = db.relationship('Client', backref='dashboards', lazy=True)
    creator = db.relationship('User', backref='created_dashboards', lazy=True)
    
    @property
    def iframe_code(self):
        """Gera o código HTML do iframe para o dashboard"""
        return f'<iframe src="{self.url}" width="{self.iframe_width}" height="{self.iframe_height}" frameborder="0" allowFullScreen="true"></iframe>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'url': self.url,
            'icon': self.icon,
            'iframe_width': self.iframe_width,
            'iframe_height': self.iframe_height,
            'category': self.category,
            'views': self.views,
            'last_viewed': self.last_viewed.isoformat() if self.last_viewed else None,
            'client_id': self.client_id,
            'client_name': self.client.company_name if self.client else None,
            'created_by': self.created_by,
            'creator_name': self.creator.name if self.creator else None,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'user_count': self.get_user_count(),
            'iframe_code': self.iframe_code,
            'business_context': self.business_context,
            'dashboard_objective': self.dashboard_objective,
            'goals_metrics': self.goals_metrics,
            'data_description': self.data_description
        }
    
    def get_user_count(self):
        """Retorna o número de usuários com acesso a este dashboard"""
        return UserDashboard.query.filter_by(dashboard_id=self.id).count()

class UserDashboard(db.Model):
    __tablename__ = 'user_dashboards'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    dashboard_id = db.Column(db.Integer, db.ForeignKey('dashboards.id'), nullable=False)
    granted_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    granted_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relacionamentos
    user = db.relationship('User', foreign_keys=[user_id], backref='dashboard_permissions', lazy=True)
    dashboard = db.relationship('Dashboard', backref='user_permissions', lazy=True)
    granter = db.relationship('User', foreign_keys=[granted_by], lazy=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'user_name': self.user.name if self.user else None,
            'dashboard_id': self.dashboard_id,
            'dashboard_title': self.dashboard.title if self.dashboard else None,
            'granted_by': self.granted_by,
            'granter_name': self.granter.name if self.granter else None,
            'granted_at': self.granted_at.isoformat() if self.granted_at else None
        }

