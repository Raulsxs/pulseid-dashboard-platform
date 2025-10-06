from datetime import datetime
from models.user import db

class DashboardView(db.Model):
    __tablename__ = 'dashboard_views'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    dashboard_id = db.Column(db.Integer, db.ForeignKey('dashboards.id'), nullable=False)
    viewed_at = db.Column(db.DateTime, default=datetime.utcnow)
    duration_seconds = db.Column(db.Integer, default=0)  # Tempo de visualização em segundos
    
    # Relacionamentos
    user = db.relationship('User', backref=db.backref('dashboard_views', lazy=True))
    dashboard = db.relationship('Dashboard', backref=db.backref('dashboard_views_list', lazy=True))
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'dashboard_id': self.dashboard_id,
            'viewed_at': self.viewed_at.isoformat() if self.viewed_at else None,
            'duration_seconds': self.duration_seconds
        }
