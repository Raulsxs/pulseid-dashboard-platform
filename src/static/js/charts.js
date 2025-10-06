/**
 * Módulo de Gráficos para Analytics
 * Utiliza Chart.js para criar visualizações interativas
 */

class ChartManager {
    constructor() {
        this.charts = {};
        this.colors = {
            primary: '#2563eb',
            secondary: '#1e40af',
            success: '#059669',
            warning: '#d97706',
            danger: '#dc2626',
            info: '#0891b2'
        };
    }

    /**
     * Cria gráfico de linha para logins por dia
     */
    createLoginChart(canvasId, data) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        // Destruir gráfico existente se houver
        if (this.charts[canvasId]) {
            this.charts[canvasId].destroy();
        }

        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(item => item.date),
                datasets: [{
                    label: 'Logins',
                    data: data.map(item => item.logins),
                    borderColor: this.colors.primary,
                    backgroundColor: this.colors.primary + '20',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: this.colors.primary,
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: this.colors.primary,
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            stepSize: 1,
                            color: '#6b7280'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#6b7280'
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            }
        });

        return this.charts[canvasId];
    }

    /**
     * Cria gráfico de barras para dashboards mais acessados
     */
    createTopDashboardsChart(canvasId, data) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        // Destruir gráfico existente se houver
        if (this.charts[canvasId]) {
            this.charts[canvasId].destroy();
        }

        this.charts[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(item => item.title.length > 20 ? item.title.substring(0, 20) + '...' : item.title),
                datasets: [{
                    label: 'Visualizações',
                    data: data.map(item => item.views),
                    backgroundColor: [
                        this.colors.primary,
                        this.colors.secondary,
                        this.colors.success,
                        this.colors.warning,
                        this.colors.info
                    ],
                    borderColor: [
                        this.colors.primary,
                        this.colors.secondary,
                        this.colors.success,
                        this.colors.warning,
                        this.colors.info
                    ],
                    borderWidth: 1,
                    borderRadius: 4,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: this.colors.primary,
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: false,
                        callbacks: {
                            title: function(context) {
                                const index = context[0].dataIndex;
                                return data[index].title;
                            },
                            afterBody: function(context) {
                                const index = context[0].dataIndex;
                                return `Cliente: ${data[index].client}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            stepSize: 1,
                            color: '#6b7280'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#6b7280',
                            maxRotation: 45
                        }
                    }
                }
            }
        });

        return this.charts[canvasId];
    }

    /**
     * Cria gráfico de pizza para distribuição por cliente
     */
    createClientDistributionChart(canvasId, data) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        // Destruir gráfico existente se houver
        if (this.charts[canvasId]) {
            this.charts[canvasId].destroy();
        }

        const colors = [
            this.colors.primary,
            this.colors.success,
            this.colors.warning,
            this.colors.danger,
            this.colors.info,
            this.colors.secondary
        ];

        this.charts[canvasId] = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: data.map(item => item.name),
                datasets: [{
                    data: data.map(item => item.users),
                    backgroundColor: colors.slice(0, data.length),
                    borderColor: '#ffffff',
                    borderWidth: 2,
                    hoverBorderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            color: '#6b7280'
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: this.colors.primary,
                        borderWidth: 1,
                        cornerRadius: 8,
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${value} usuários (${percentage}%)`;
                            }
                        }
                    }
                },
                cutout: '60%'
            }
        });

        return this.charts[canvasId];
    }

    /**
     * Cria gráfico de área para visualizações ao longo do tempo
     */
    createViewsOverTimeChart(canvasId, data) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        // Destruir gráfico existente se houver
        if (this.charts[canvasId]) {
            this.charts[canvasId].destroy();
        }

        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(item => item.date),
                datasets: [{
                    label: 'Visualizações',
                    data: data.map(item => item.views),
                    borderColor: this.colors.success,
                    backgroundColor: this.colors.success + '30',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: this.colors.success,
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: this.colors.success,
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            color: '#6b7280'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#6b7280'
                        }
                    }
                }
            }
        });

        return this.charts[canvasId];
    }

    /**
     * Atualiza dados de um gráfico existente
     */
    updateChart(canvasId, newData) {
        if (!this.charts[canvasId]) return false;

        const chart = this.charts[canvasId];
        
        if (chart.config.type === 'line' || chart.config.type === 'bar') {
            chart.data.labels = newData.map(item => item.date || item.label);
            chart.data.datasets[0].data = newData.map(item => item.value || item.views || item.logins);
        } else if (chart.config.type === 'doughnut') {
            chart.data.labels = newData.map(item => item.name);
            chart.data.datasets[0].data = newData.map(item => item.users || item.value);
        }

        chart.update('active');
        return true;
    }

    /**
     * Destrói todos os gráficos
     */
    destroyAllCharts() {
        Object.keys(this.charts).forEach(canvasId => {
            if (this.charts[canvasId]) {
                this.charts[canvasId].destroy();
                delete this.charts[canvasId];
            }
        });
    }

    /**
     * Redimensiona todos os gráficos
     */
    resizeAllCharts() {
        Object.keys(this.charts).forEach(canvasId => {
            if (this.charts[canvasId]) {
                this.charts[canvasId].resize();
            }
        });
    }
}

// Instância global do gerenciador de gráficos
const chartManager = new ChartManager();

// Redimensionar gráficos quando a janela for redimensionada
window.addEventListener('resize', () => {
    chartManager.resizeAllCharts();
});

// Exportar para uso global
window.chartManager = chartManager;

