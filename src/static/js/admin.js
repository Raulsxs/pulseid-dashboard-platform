$(document).ready(function() {
    initializeAdmin();
    
    // Preview do dashboard quando iframe é inserido
    $('#dashboardUrl').on('input', showDashboardPreview);
});

async function initializeAdmin() {
    try {
        // Verifica autenticação e permissão de admin
        await authManager.requireAuth();
        await authManager.requireAdmin();
        
        // Carrega informações do usuário
        await loadUserInfo();
        
        // Carrega dados da visão geral
        await loadOverviewData();
        
    } catch (error) {
        console.error('Erro ao inicializar admin:', error);
        window.location.href = '/';
    }
}

async function loadUserInfo() {
    try {
        const user = await authManager.getCurrentUser();
        $('#userNameDisplay').text(user.name);
        
        // Atualiza avatar com iniciais
        const initials = user.name.split(' ').map(n => n[0]).join('').substring(0, 2);
        $('#userAvatar').html(initials);
        
    } catch (error) {
        console.error('Erro ao carregar informações do usuário:', error);
    }
}

async function loadOverviewData() {
    try {
        // Carrega estatísticas
        const [dashboards, users, clients] = await Promise.all([
            apiClient.getDashboards(),
            apiClient.getUsers(),
            apiClient.getClients()
        ]);
        
        $('#totalDashboards').text(dashboards.length || 0);
        $('#totalUsers').text(users.length || 0);
        $('#totalClients').text(clients.length || 0);
        
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
    }
}

// Navegação entre seções
function showSection(sectionId) {
    // Remove active de todos os links
    $('.nav-link').removeClass('active');
    
    // Adiciona active ao link clicado
    $(`[onclick="showSection('${sectionId}')"]`).addClass('active');
    
    // Esconde todas as seções
    $('.admin-section').hide();
    
    // Mostra a seção selecionada
    $(`#${sectionId}`).show();
    
    // Atualiza título e subtítulo
    const titles = {
        'dashboard-overview': {
            title: 'Painel Administrativo',
            subtitle: 'Visão geral da plataforma e estatísticas'
        },
        'manage-dashboards': {
            title: 'Gerenciar Dashboards',
            subtitle: 'Cadastre e gerencie dashboards do Power BI'
        },
        'manage-users': {
            title: 'Gerenciar Usuários',
            subtitle: 'Controle de acesso e permissões de usuários'
        },
        'manage-clients': {
            title: 'Gerenciar Clientes',
            subtitle: 'Empresas e organizações cadastradas na plataforma'
        }
    };
    
    if (titles[sectionId]) {
        $('#sectionTitle').text(titles[sectionId].title);
        $('#sectionSubtitle').text(titles[sectionId].subtitle);
    }
    
    // Carrega dados específicos da seção
    switch(sectionId) {
        case 'manage-dashboards':
            loadDashboards();
            break;
        case 'manage-users':
            loadUsers();
            break;
        case 'manage-clients':
            loadClients();
            break;
    }
}

// ===== MODAL FUNCTIONS =====

function showAddDashboardModal() {
    loadClientsForDropdown('dashboardClient');
    $('#addDashboardModal').show();
}

function showAddUserModal() {
    loadClientsForDropdown('userClient');
    $('#addUserModal').show();
}

function showAddClientModal() {
    $('#addClientModal').show();
}

function closeModal(modalId) {
    $(`#${modalId}`).hide();
    
    // Limpa formulários
    $(`#${modalId} form`)[0].reset();
    
    // Remove preview se for modal de dashboard
    if (modalId === 'addDashboardModal') {
        $('#dashboardPreviewModal').html(`
            <div class="text-center text-muted">
                <i class="fas fa-eye fa-2x mb-2"></i>
                <p>Cole o código iframe acima para ver o preview</p>
            </div>
        `);
    }
}

// ===== DATA LOADING FUNCTIONS =====

async function loadDashboards() {
    try {
        $('#dashboardsTable').html('<tr><td colspan="5" class="text-center">Carregando...</td></tr>');
        
        const dashboards = await apiClient.getDashboards();
        
        if (dashboards.length === 0) {
            $('#dashboardsTable').html('<tr><td colspan="5" class="text-center text-muted">Nenhum dashboard cadastrado</td></tr>');
            return;
        }
        
        const rows = dashboards.map(dashboard => `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <i class="${dashboard.icon || 'fas fa-chart-bar'} me-2"></i>
                        <div>
                            <div class="fw-medium">${dashboard.title}</div>
                            <small class="text-muted">${dashboard.description || ''}</small>
                        </div>
                    </div>
                </td>
                <td>${dashboard.client_name || 'N/A'}</td>
                <td>
                    <span class="badge bg-primary">${dashboard.user_count || 0} USUÁRIOS</span>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-info me-1" onclick="manageDashboardUsers(${dashboard.id}, '${dashboard.title.replace(/'/g, "\\'")}')">
                        <i class="fas fa-users me-1"></i>
                        Gerenciar
                    </button>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editDashboard(${dashboard.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteDashboard(${dashboard.id}, '${dashboard.title}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
        
        $('#dashboardsTable').html(rows);
        
    } catch (error) {
        console.error('Erro ao carregar dashboards:', error);
        $('#dashboardsTable').html('<tr><td colspan="4" class="text-center text-danger">Erro ao carregar dados</td></tr>');
    }
}

async function loadUsers() {
    try {
        $('#usersTable').html('<tr><td colspan="6" class="text-center">Carregando...</td></tr>');
        
        const users = await apiClient.getUsers();
        
        if (users.length === 0) {
            $('#usersTable').html('<tr><td colspan="6" class="text-center text-muted">Nenhum usuário cadastrado</td></tr>');
            return;
        }
        
        const rows = users.map(user => `
            <tr>
                <td>${user.name}</td>
                <td>${user.email}</td>
                <td>${user.client_name || 'N/A'}</td>
                <td>
                    <span class="badge ${user.role === 'admin' ? 'bg-warning' : 'bg-info'}">
                        ${user.role === 'admin' ? 'ADMIN' : 'USUÁRIO'}
                    </span>
                </td>
                <td>
                    <span class="badge ${user.is_active ? 'bg-success' : 'bg-secondary'}">
                        ${user.is_active ? 'ATIVO' : 'INATIVO'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editUser(${user.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteUser(${user.id}, '${user.name}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
        
        $('#usersTable').html(rows);
        
    } catch (error) {
        console.error('Erro ao carregar usuários:', error);
        $('#usersTable').html('<tr><td colspan="6" class="text-center text-danger">Erro ao carregar dados</td></tr>');
    }
}

async function loadClients() {
    try {
        $('#clientsTable').html('<tr><td colspan="7" class="text-center">Carregando...</td></tr>');
        
        const clients = await apiClient.getClients();
        
        if (clients.length === 0) {
            $('#clientsTable').html('<tr><td colspan="7" class="text-center text-muted">Nenhum cliente cadastrado</td></tr>');
            return;
        }
        
        const rows = clients.map(client => `
            <tr>
                <td>
                    <div>
                        <div class="fw-medium">${client.company_name}</div>
                        ${client.fantasy_name ? `<small class="text-muted">${client.fantasy_name}</small>` : ''}
                    </div>
                </td>
                <td>${client.name}</td>
                <td>${client.email}</td>
                <td>
                    <span class="badge ${getBadgeClass(client.subscription_type)}">
                        ${client.subscription_type.toUpperCase()}
                    </span>
                </td>
                <td>
                    <span class="badge bg-primary">${client.user_count || 0} usuários</span>
                </td>
                <td>
                    <span class="badge bg-info">${client.dashboard_count || 0} dashboards</span>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editClient(${client.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteClient(${client.id}, '${client.company_name}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
        
        $('#clientsTable').html(rows);
        
    } catch (error) {
        console.error('Erro ao carregar clientes:', error);
        $('#clientsTable').html('<tr><td colspan="7" class="text-center text-danger">Erro ao carregar dados</td></tr>');
    }
}

async function loadClientsForDropdown(selectId) {
    try {
        const clients = await apiClient.getClients();
        const select = $(`#${selectId}`);
        
        select.html('<option value="">Selecione um cliente</option>');
        
        clients.forEach(client => {
            select.append(`<option value="${client.id}">${client.company_name}</option>`);
        });
        
    } catch (error) {
        console.error('Erro ao carregar clientes para dropdown:', error);
        $(`#${selectId}`).html('<option value="">Erro ao carregar clientes</option>');
    }
}

// ===== SAVE FUNCTIONS =====

async function saveUser() {
    try {
        // Coleta dados do formulário
        const userData = {
            name: $('#userName').val().trim(),
            email: $('#userEmail').val().trim(),
            password: $('#userPassword').val(),
            client_id: $('#userClient').val() || null,
            role: $('#userRole').val(),
            department: $('#userDepartment').val().trim() || null,
            phone: $('#userPhone').val().trim() || null,
            is_active: $('#userActive').is(':checked'),
            force_password_change: $('#userForcePasswordChange').is(':checked')
        };
        
        // Validações básicas
        if (!userData.name || !userData.email || !userData.password) {
            showToast('Por favor, preencha todos os campos obrigatórios', 'error');
            return;
        }
        
        if (userData.password.length < 8) {
            showToast('A senha deve ter pelo menos 8 caracteres', 'error');
            return;
        }
        
        // Mostra loading
        const saveBtn = $('button[onclick="saveUser()"]');
        const originalText = saveBtn.html();
        saveBtn.html('<i class="fas fa-spinner fa-spin me-2"></i>Salvando...').prop('disabled', true);
        
        // Chama API
        const response = await apiClient.createUser(userData);
        
        // Sucesso
        showToast('Usuário criado com sucesso!', 'success');
        closeModal('addUserModal');
        
        // Recarrega lista se estiver na seção de usuários
        if ($('#manage-users').is(':visible')) {
            loadUsers();
        }
        
        // Atualiza estatísticas
        loadOverviewData();
        
    } catch (error) {
        console.error('Erro ao salvar usuário:', error);
        showToast(error.message || 'Erro ao salvar usuário', 'error');
    } finally {
        // Remove loading
        $('button[onclick="saveUser()"]').html('Salvar Usuário').prop('disabled', false);
    }
}

async function saveClient() {
    try {
        // Coleta dados do formulário
        const clientData = {
            company_name: $('#clientName').val().trim(),
            fantasy_name: $('#clientFantasyName').val().trim() || null,
            cnpj: $('#clientCnpj').val().trim() || null,
            name: $('#clientContactName').val().trim(),
            email: $('#clientEmail').val().trim(),
            phone: $('#clientPhone').val().trim() || null,
            subscription_type: $('#clientPlan').val(),
            sector: $('#clientSector').val() || null,
            company_size: $('#clientSize').val() || null,
            primary_color: $('#clientPrimaryColor').val(),
            secondary_color: $('#clientSecondaryColor').val(),
            is_active: $('#clientActive').is(':checked')
        };
        
        // Validações básicas
        if (!clientData.company_name || !clientData.name || !clientData.email) {
            showToast('Por favor, preencha todos os campos obrigatórios', 'error');
            return;
        }
        
        // Mostra loading
        const saveBtn = $('button[onclick="saveClient()"]');
        const originalText = saveBtn.html();
        saveBtn.html('<i class="fas fa-spinner fa-spin me-2"></i>Salvando...').prop('disabled', true);
        
        // Chama API
        const response = await apiClient.createClient(clientData);
        
        // Sucesso
        showToast('Cliente criado com sucesso!', 'success');
        closeModal('addClientModal');
        
        // Recarrega lista se estiver na seção de clientes
        if ($('#manage-clients').is(':visible')) {
            loadClients();
        }
        
        // Atualiza estatísticas
        loadOverviewData();
        
    } catch (error) {
        console.error('Erro ao salvar cliente:', error);
        showToast(error.message || 'Erro ao salvar cliente', 'error');
    } finally {
        // Remove loading
        $('button[onclick="saveClient()"]').html('Salvar Cliente').prop('disabled', false);
    }
}

async function saveDashboard() {
    try {
        // Coleta dados do formulário
        const title = document.getElementById('dashboardTitle').value.trim();
        const description = document.getElementById('dashboardDescription').value.trim() || null;
        const client_id = document.getElementById('dashboardClient').value;
        const icon = document.getElementById('dashboardIcon').value;
        const url = document.getElementById('dashboardUrl').value.trim();
        const iframe_height = document.getElementById('dashboardHeight').value;
        const is_active = document.getElementById('dashboardActive').checked;
        
        // Coleta dados de briefing
        const business_context = document.getElementById('dashboardBusinessContext').value.trim() || null;
        const dashboard_objective = document.getElementById('dashboardObjective').value.trim() || null;
        const goals_metrics = document.getElementById('dashboardGoals').value.trim() || null;
        const data_description = document.getElementById('dashboardDataDescription').value.trim() || null;
        
        // Validações básicas
        if (!title || !client_id || !url) {
            showToast('Por favor, preencha todos os campos obrigatórios', 'error');
            return;
        }
        
        const dashboardData = {
            title,
            description,
            client_id: parseInt(client_id),
            icon,
            url: url,
            iframe_height,
            is_active,
            business_context,
            dashboard_objective,
            goals_metrics,
            data_description
        };
        
        // Mostra loading
        const saveBtn = document.querySelector('button[onclick="saveDashboard()"]');
        if (saveBtn) {
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Salvando...';
            saveBtn.disabled = true;
        }
        
        // Chama API
        const response = await fetch('/api/dashboards', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dashboardData)
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Erro ao salvar dashboard');
        }
        
        // Sucesso
        showToast('Dashboard criado com sucesso!', 'success');
        closeModal('addDashboardModal');
        
        // Recarrega lista
        loadDashboards();
        
    } catch (error) {
        console.error('Erro ao salvar dashboard:', error);
        showToast(error.message || 'Erro ao salvar dashboard', 'error');
    } finally {
        // Remove loading
        const saveBtn = document.querySelector('button[onclick="saveDashboard()"]');
        if (saveBtn) {
            saveBtn.innerHTML = 'Salvar Dashboard';
            saveBtn.disabled = false;
        }
    }
}

// ===== UTILITY FUNCTIONS =====

function getBadgeClass(subscriptionType) {
    switch(subscriptionType) {
        case 'basic': return 'bg-secondary';
        case 'premium': return 'bg-primary';
        case 'enterprise': return 'bg-success';
        default: return 'bg-secondary';
    }
}

function showDashboardPreview() {
    const iframeCode = $('#dashboardUrl').val().trim();
    const previewContainer = $('#dashboardPreviewModal');
    
    if (!iframeCode) {
        previewContainer.html(`
            <div class="text-center text-muted">
                <i class="fas fa-eye fa-2x mb-2"></i>
                <p>Cole o código iframe acima para ver o preview</p>
            </div>
        `);
        return;
    }
    
    // Tenta extrair URL do iframe
    const urlMatch = iframeCode.match(/src=["']([^"']+)["']/);
    if (urlMatch) {
        const url = urlMatch[1];
        previewContainer.html(`
            <div class="preview-frame">
                <iframe src="${url}" width="100%" height="300" frameborder="0"></iframe>
            </div>
            <small class="text-success mt-2 d-block">
                <i class="fas fa-check me-1"></i>
                Preview carregado com sucesso
            </small>
        `);
    } else {
        previewContainer.html(`
            <div class="text-center text-warning">
                <i class="fas fa-exclamation-triangle fa-2x mb-2"></i>
                <p>Código iframe inválido</p>
                <small>Verifique se o código está completo</small>
            </div>
        `);
    }
}

function showToast(message, type = 'info') {
    // Remove toasts existentes
    $('.toast-notification').remove();
    
    const toastClass = type === 'success' ? 'bg-success' : type === 'error' ? 'bg-danger' : 'bg-info';
    const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle';
    const iconColor = type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6';
    
    const toast = $(`
        <div class="toast-notification position-fixed animate__animated animate__fadeInRight" 
             style="top: 20px; right: 20px; z-index: 9999; min-width: 300px; max-width: 500px;">
            <div class="card border-0 shadow-lg">
                <div class="card-body d-flex align-items-center p-3" style="background: linear-gradient(135deg, ${iconColor}15 0%, ${iconColor}05 100%);">
                    <div class="flex-shrink-0 me-3">
                        <i class="fas fa-${icon}" style="font-size: 24px; color: ${iconColor};"></i>
                    </div>
                    <div class="flex-grow-1">
                        <p class="mb-0 fw-semibold" style="color: #1f2937;">${message}</p>
                    </div>
                    <button type="button" class="btn-close btn-close-sm ms-2" onclick="$(this).closest('.toast-notification').remove()"></button>
                </div>
            </div>
        </div>
    `);
    
    $('body').append(toast);
    
    // Remove após 5 segundos com animação
    setTimeout(() => {
        toast.removeClass('animate__fadeInRight').addClass('animate__fadeOutRight');
        setTimeout(() => toast.remove(), 500);
    }, 5000);
}

// Funções de edição e exclusão funcionais
function editDashboard(id) {
    fetch(`/api/dashboards/${id}`)
        .then(response => response.json())
        .then(dashboard => {
            document.getElementById('editDashboardId').value = dashboard.id;
            document.getElementById('editDashboardTitle').value = dashboard.title;
            document.getElementById('editDashboardDescription').value = dashboard.description || '';
            document.getElementById('editDashboardClient').value = dashboard.client_id;
            document.getElementById('editDashboardIframe').value = dashboard.iframe_url || '';
            document.getElementById('editDashboardActive').checked = dashboard.is_active;
            
            loadClientsForDropdown('editDashboardClient');
            showModal('editDashboardModal');
        })
        .catch(error => {
            console.error('Erro ao carregar dashboard:', error);
            showToast('Erro ao carregar dados do dashboard', 'error');
        });
}

function deleteDashboard(id, name) {
    confirmDelete('dashboard', id, name);
}

function updateDashboard() {
    const dashboardId = document.getElementById('editDashboardId').value;
    const dashboardData = {
        title: document.getElementById('editDashboardTitle').value,
        description: document.getElementById('editDashboardDescription').value,
        client_id: document.getElementById('editDashboardClient').value,
        iframe_url: document.getElementById('editDashboardIframe').value,
        is_active: document.getElementById('editDashboardActive').checked
    };

    fetch(`/api/dashboards/${dashboardId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dashboardData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.dashboard || data.message) {
            showToast(data.message || 'Dashboard atualizado com sucesso!', 'success');
            closeModal('editDashboardModal');
            loadDashboards();
        } else {
            showToast(data.error || 'Erro ao atualizar dashboard', 'error');
        }
    })
    .catch(error => {
        console.error('Erro ao atualizar dashboard:', error);
        showToast('Erro ao atualizar dashboard', 'error');
    });
}

function editUser(id) {
    fetch(`/api/users/${id}`)
        .then(response => response.json())
        .then(user => {
            document.getElementById('editUserId').value = user.id;
            document.getElementById('editUserName').value = user.name;
            document.getElementById('editUserEmail').value = user.email;
            document.getElementById('editUserClient').value = user.client_id || '';
            document.getElementById('editUserRole').value = user.role;
            document.getElementById('editUserActive').checked = user.is_active;
            
            loadClientsForDropdown('editUserClient');
            showModal('editUserModal');
        })
        .catch(error => {
            console.error('Erro ao carregar usuário:', error);
            showToast('Erro ao carregar dados do usuário', 'error');
        });
}

function deleteUser(id, name) {
    confirmDelete('user', id, name);
}

async function editClient(id) {
    try {
        const response = await apiClient.get(`/clients/${id}`);
        const client = response;
        
        // Preencher o formulário de edição
        document.getElementById('editClientId').value = client.id;
        document.getElementById('editClientName').value = client.company_name;  // Razão Social
        document.getElementById('editClientFantasyName').value = client.fantasy_name || '';
        document.getElementById('editClientCnpj').value = client.cnpj || '';
        document.getElementById('editClientContactName').value = client.name;  // Nome do contato
        document.getElementById('editClientContactEmail').value = client.email;  // Email do contato
        document.getElementById('editClientPhone').value = client.phone || '';
        document.getElementById('editClientPlan').value = client.subscription_type;  // subscription_type não subscription_plan
        document.getElementById('editClientSector').value = client.sector || '';
        document.getElementById('editClientActive').checked = client.is_active;
        
        showModal('editClientModal');
    } catch (error) {
        console.error('Erro ao carregar cliente:', error);
        showToast('Erro ao carregar dados do cliente', 'error');
    }
}

function deleteClient(id, name) {
    confirmDelete('client', id, name);
}

// Variáveis globais para controle de exclusão
let deleteType = '';
let deleteId = '';

function confirmDelete(type, id, name) {
    deleteType = type;
    deleteId = id;
    
    const messages = {
        user: `Tem certeza que deseja excluir o usuário "${name}"?`,
        client: `Tem certeza que deseja excluir o cliente "${name}"?`,
        dashboard: `Tem certeza que deseja excluir o dashboard "${name}"?`
    };
    
    document.getElementById('deleteConfirmMessage').textContent = messages[type];
    showModal('deleteConfirmModal');
}

function executeDelete() {
    const endpoints = {
        user: `/api/users/${deleteId}`,
        client: `/api/clients/${deleteId}`,
        dashboard: `/api/dashboards/${deleteId}`
    };

    fetch(endpoints[deleteType], {
        method: 'DELETE'
    })
    .then(response => response.json())
    .then(data => {
        if (data.message || data.success) {
            const itemName = deleteType === 'user' ? 'Usuário' : deleteType === 'client' ? 'Cliente' : 'Dashboard';
            showToast(`${itemName} excluído com sucesso!`, 'success');
            closeModal('deleteConfirmModal');
            
            // Recarregar a lista apropriada
            if (deleteType === 'user') loadUsers();
            else if (deleteType === 'client') loadClients();
            else if (deleteType === 'dashboard') loadDashboards();
        } else {
            showToast(data.error || 'Erro ao excluir item', 'error');
        }
    })
    .catch(error => {
        console.error('Erro ao excluir:', error);
        showToast('Erro ao excluir item', 'error');
    });
}

// Event listeners para formulários de edição
document.getElementById('editUserForm').addEventListener('submit', function(e) {
    e.preventDefault();
    updateUser();
});

document.getElementById('confirmDeleteBtn').addEventListener('click', function() {
    executeDelete();
});

function updateUser() {
    const userId = document.getElementById('editUserId').value;
    const userData = {
        name: document.getElementById('editUserName').value,
        email: document.getElementById('editUserEmail').value,
        client_id: document.getElementById('editUserClient').value || null,
        role: document.getElementById('editUserRole').value,
        is_active: document.getElementById('editUserActive').checked
    };

    fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.user || data.message) {
            showToast(data.message || 'Usuário atualizado com sucesso!', 'success');
            closeModal('editUserModal');
            loadUsers();
        } else {
            showToast(data.error || 'Erro ao atualizar usuário', 'error');
        }
    })
    .catch(error => {
        console.error('Erro ao atualizar usuário:', error);
        showToast('Erro ao atualizar usuário', 'error');
    });
}

function updateClient() {
    const clientId = document.getElementById('editClientId').value;
    const clientData = {
        company_name: document.getElementById('editClientName').value,  // Razão Social
        fantasy_name: document.getElementById('editClientFantasyName').value || null,
        cnpj: document.getElementById('editClientCnpj').value || null,
        name: document.getElementById('editClientContactName').value,  // Nome do contato
        email: document.getElementById('editClientContactEmail').value,  // Email do contato
        phone: document.getElementById('editClientPhone').value || null,
        subscription_type: document.getElementById('editClientPlan').value,  // subscription_type
        sector: document.getElementById('editClientSector').value || null,
        is_active: document.getElementById('editClientActive').checked
    };

    fetch(`/api/clients/${clientId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(clientData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.client || data.message) {
            showToast(data.message || 'Cliente atualizado com sucesso!', 'success');
            closeModal('editClientModal');
            loadClients();
        } else {
            showToast(data.error || 'Erro ao atualizar cliente', 'error');
        }
    })
    .catch(error => {
        console.error('Erro ao atualizar cliente:', error);
        showToast('Erro ao atualizar cliente', 'error');
    });
}

function logout() {
    authManager.logout();
}



/**
 * Carrega analytics e estatísticas
 */
async function loadAnalytics() {
    try {
        showToast('Carregando analytics...', 'info');
        
        const response = await fetch('/api/analytics/stats');
        const data = await response.json();
        
        if (data.success) {
            // Atualizar cards de estatísticas
            updateStatsCards(data.stats);
            
            // Criar gráficos
            if (data.charts.login_data && data.charts.login_data.length > 0) {
                createLoginChart(data.charts.login_data);
            }
            
            if (data.charts.top_dashboards && data.charts.top_dashboards.length > 0) {
                createTopDashboardsChart(data.charts.top_dashboards);
            }
            
            // Atualizar atividade recente
            updateRecentActivity(data.recent_activity);
            
            // Atualizar estatísticas de clientes
            updateClientStats(data.client_stats);
            
            showToast('Analytics carregados com sucesso!', 'success');
        } else {
            throw new Error(data.error || 'Erro ao carregar analytics');
        }
    } catch (error) {
        console.error('Erro ao carregar analytics:', error);
        showToast('Erro ao carregar analytics: ' + error.message, 'error');
    }
}

/**
 * Atualiza cards de estatísticas
 */
function updateStatsCards(stats) {
    // Atualizar números nos cards
    const statsElements = {
        'total-dashboards': stats.total_dashboards,
        'total-users': stats.total_users,
        'total-clients': stats.total_clients,
        'total-views': stats.total_views
    };

    Object.keys(statsElements).forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            // Animação de contagem
            animateNumber(element, parseInt(element.textContent) || 0, statsElements[id]);
        }
    });
}

/**
 * Anima números nos cards
 */
function animateNumber(element, start, end) {
    const duration = 1000; // 1 segundo
    const startTime = performance.now();
    
    const animate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        const current = Math.floor(start + (end - start) * progress);
        element.textContent = current.toLocaleString();
        
        if (progress < 1) {
            requestAnimationFrame(animate);
        }
    };
    
    requestAnimationFrame(animate);
}

/**
 * Cria gráfico de logins
 */
function createLoginChart(data) {
    // Verificar se Chart.js está disponível
    if (typeof Chart === 'undefined') {
        console.warn('Chart.js não está carregado');
        return;
    }

    const canvas = document.getElementById('loginChart');
    if (!canvas) {
        console.warn('Canvas loginChart não encontrado');
        return;
    }

    // Usar o chartManager se disponível, senão criar gráfico simples
    if (window.chartManager) {
        window.chartManager.createLoginChart('loginChart', data);
    } else {
        // Fallback simples
        const ctx = canvas.getContext('2d');
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(item => item.date),
                datasets: [{
                    label: 'Logins',
                    data: data.map(item => item.logins),
                    borderColor: '#2563eb',
                    backgroundColor: '#2563eb20',
                    borderWidth: 2,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }
}

/**
 * Cria gráfico de dashboards mais acessados
 */
function createTopDashboardsChart(data) {
    if (typeof Chart === 'undefined') return;

    const canvas = document.getElementById('topDashboardsChart');
    if (!canvas) return;

    if (window.chartManager) {
        window.chartManager.createTopDashboardsChart('topDashboardsChart', data);
    } else {
        // Fallback simples
        const ctx = canvas.getContext('2d');
        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(item => item.title.substring(0, 15) + '...'),
                datasets: [{
                    label: 'Visualizações',
                    data: data.map(item => item.views),
                    backgroundColor: '#059669'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }
}

/**
 * Atualiza seção de atividade recente
 */
function updateRecentActivity(activities) {
    const container = document.getElementById('recent-activity-list');
    if (!container) return;

    if (!activities || activities.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-4">Nenhuma atividade recente</p>';
        return;
    }

    const html = activities.map(activity => `
        <div class="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
            <div class="flex-shrink-0">
                <div class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <i class="fas fa-${getActivityIcon(activity.action)} text-blue-600 text-sm"></i>
                </div>
            </div>
            <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-gray-900 truncate">
                    ${activity.user_name}
                </p>
                <p class="text-sm text-gray-500 truncate">
                    ${activity.description}
                </p>
            </div>
            <div class="flex-shrink-0 text-xs text-gray-400">
                ${activity.created_at}
            </div>
        </div>
    `).join('');

    container.innerHTML = html;
}

/**
 * Retorna ícone baseado no tipo de ação
 */
function getActivityIcon(action) {
    const icons = {
        'login': 'sign-in-alt',
        'logout': 'sign-out-alt',
        'create_user': 'user-plus',
        'create_client': 'building',
        'create_dashboard': 'chart-bar',
        'edit_user': 'user-edit',
        'edit_client': 'edit',
        'edit_dashboard': 'chart-line',
        'delete_user': 'user-minus',
        'delete_client': 'trash',
        'delete_dashboard': 'trash-alt',
        'view_dashboard': 'eye'
    };
    return icons[action] || 'info-circle';
}

/**
 * Atualiza estatísticas de clientes
 */
function updateClientStats(clientStats) {
    const container = document.getElementById('client-stats-list');
    if (!container) return;

    if (!clientStats || clientStats.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-4">Nenhum cliente cadastrado</p>';
        return;
    }

    const html = clientStats.map(client => `
        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div class="flex-1">
                <h4 class="font-medium text-gray-900">${client.name}</h4>
                <p class="text-sm text-gray-500">
                    ${client.users} usuários • ${client.dashboards} dashboards
                </p>
            </div>
            <div class="flex-shrink-0">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPlanBadgeClass(client.plan)}">
                    ${client.plan.toUpperCase()}
                </span>
            </div>
        </div>
    `).join('');

    container.innerHTML = html;
}

/**
 * Retorna classe CSS para badge do plano
 */
function getPlanBadgeClass(plan) {
    const classes = {
        'basic': 'bg-gray-100 text-gray-800',
        'premium': 'bg-blue-100 text-blue-800',
        'enterprise': 'bg-purple-100 text-purple-800'
    };
    return classes[plan.toLowerCase()] || 'bg-gray-100 text-gray-800';
}

/**
 * Exporta relatório
 */
async function exportReport(type = 'general', format = 'json') {
    try {
        showToast('Gerando relatório...', 'info');
        
        const response = await fetch('/api/analytics/export', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ type, format })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Criar e baixar arquivo
            const blob = new Blob([JSON.stringify(data.data, null, 2)], { 
                type: 'application/json' 
            });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = data.filename;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            
            showToast('Relatório exportado com sucesso!', 'success');
        } else {
            throw new Error(data.error || 'Erro ao exportar relatório');
        }
    } catch (error) {
        console.error('Erro ao exportar relatório:', error);
        showToast('Erro ao exportar relatório: ' + error.message, 'error');
    }
}


// Funções de controle de modal
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        
        // Limpar formulários se necessário
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
        }
    }
}

// Fechar modal ao clicar fora dele
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}


// ===== MANAGE DASHBOARD USERS =====

async function manageDashboardUsers(dashboardId, dashboardTitle) {
    try {
        // Carregar usuários do cliente do dashboard
        const dashboard = await apiClient.getDashboard(dashboardId);
        const users = await apiClient.getUsers();
        
        // Filtrar usuários do mesmo cliente
        const clientUsers = users.filter(u => u.client_id === dashboard.client_id);
        
        if (clientUsers.length === 0) {
            showToast('Nenhum usuário disponível para este cliente', 'warning');
            return;
        }
        
        // Carregar permissões atuais
        const permissions = await apiClient.getDashboardPermissions(dashboardId);
        const permittedUserIds = permissions.map(p => p.user_id);
        
        // Criar modal dinamicamente
        const modalHtml = `
            <div id="manageDashboardUsersModal" class="modal" style="display: flex;">
                <div class="modal-dialog" style="max-width: 600px;">
                    <div class="modal-header">
                        <h5 class="modal-title">Gerenciar Usuários - ${dashboardTitle}</h5>
                        <button class="btn-close" onclick="closeModal('manageDashboardUsersModal')">&times;</button>
                    </div>
                    <div class="modal-body">
                        <p class="text-muted mb-3">Selecione os usuários que terão acesso a este dashboard:</p>
                        <div class="user-permissions-list">
                            ${clientUsers.map(user => `
                                <div class="form-check mb-2">
                                    <input 
                                        class="form-check-input" 
                                        type="checkbox" 
                                        id="user_${user.id}" 
                                        value="${user.id}"
                                        ${permittedUserIds.includes(user.id) ? 'checked' : ''}
                                    >
                                    <label class="form-check-label" for="user_${user.id}">
                                        <strong>${user.name}</strong>
                                        <br>
                                        <small class="text-muted">${user.email}</small>
                                    </label>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="closeModal('manageDashboardUsersModal')">
                            Cancelar
                        </button>
                        <button class="btn btn-primary" onclick="saveDashboardPermissions(${dashboardId})">
                            <i class="fas fa-save me-2"></i>
                            Salvar Permissões
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        // Remover modal anterior se existir
        $('#manageDashboardUsersModal').remove();
        
        // Adicionar novo modal
        $('body').append(modalHtml);
        
    } catch (error) {
        console.error('Erro ao gerenciar usuários do dashboard:', error);
        showToast('Erro ao carregar usuários: ' + error.message, 'error');
    }
}

async function saveDashboardPermissions(dashboardId) {
    try {
        // Coletar IDs dos usuários selecionados
        const selectedUserIds = [];
        $('.user-permissions-list input[type="checkbox"]:checked').each(function() {
            selectedUserIds.push(parseInt($(this).val()));
        });
        
        // Mostrar loading
        const saveBtn = $('button[onclick="saveDashboardPermissions(' + dashboardId + ')"]');
        const originalText = saveBtn.html();
        saveBtn.html('<i class="fas fa-spinner fa-spin me-2"></i>Salvando...').prop('disabled', true);
        
        // Salvar permissões
        await apiClient.updateDashboardPermissions(dashboardId, selectedUserIds);
        
        // Sucesso
        showToast('Permissões atualizadas com sucesso!', 'success');
        closeModal('manageDashboardUsersModal');
        
        // Recarregar lista de dashboards
        loadDashboards();
        
    } catch (error) {
        console.error('Erro ao salvar permissões:', error);
        showToast('Erro ao salvar permissões: ' + error.message, 'error');
        
        // Restaurar botão
        const saveBtn = $('button[onclick="saveDashboardPermissions(' + dashboardId + ')"]');
        saveBtn.html('<i class="fas fa-save me-2"></i>Salvar Permissões').prop('disabled', false);
    }
}


// ==================== FUNÇÕES DE FILTRO E PESQUISA ====================

// Variáveis globais para armazenar dados
let allDashboards = [];
let allUsers = [];
let allClients = [];

// Função para filtrar dashboards
function filterDashboards() {
    const searchTerm = $('#searchDashboards').val().toLowerCase();
    const clientFilter = $('#filterDashboardClient').val();
    
    const filtered = allDashboards.filter(dashboard => {
        const matchesSearch = dashboard.title.toLowerCase().includes(searchTerm) ||
                            (dashboard.description && dashboard.description.toLowerCase().includes(searchTerm));
        const matchesClient = !clientFilter || dashboard.client_id == clientFilter;
        
        return matchesSearch && matchesClient;
    });
    
    renderDashboardsTable(filtered);
}

// Função para filtrar usuários
function filterUsers() {
    const searchTerm = $('#searchUsers').val().toLowerCase();
    const clientFilter = $('#filterUserClient').val();
    const roleFilter = $('#filterUserRole').val();
    
    const filtered = allUsers.filter(user => {
        const matchesSearch = user.name.toLowerCase().includes(searchTerm) ||
                            user.email.toLowerCase().includes(searchTerm);
        const matchesClient = !clientFilter || user.client_id == clientFilter;
        const matchesRole = !roleFilter || user.role === roleFilter;
        
        return matchesSearch && matchesClient && matchesRole;
    });
    
    renderUsersTable(filtered);
}

// Função para filtrar clientes
function filterClients() {
    const searchTerm = $('#searchClients').val().toLowerCase();
    const planFilter = $('#filterClientPlan').val();
    
    const filtered = allClients.filter(client => {
        const matchesSearch = client.company_name.toLowerCase().includes(searchTerm) ||
                            (client.contact_name && client.contact_name.toLowerCase().includes(searchTerm)) ||
                            (client.contact_email && client.contact_email.toLowerCase().includes(searchTerm));
        const matchesPlan = !planFilter || client.plan === planFilter;
        
        return matchesSearch && matchesPlan;
    });
    
    renderClientsTable(filtered);
}

// Função auxiliar para renderizar tabela de dashboards
function renderDashboardsTable(dashboards) {
    if (dashboards.length === 0) {
        $('#dashboardsTable').html('<tr><td colspan="5" class="text-center">Nenhum dashboard encontrado</td></tr>');
        return;
    }
    
    const rows = dashboards.map(dashboard => `
        <tr>
            <td>
                <div class="fw-bold">${dashboard.title}</div>
                ${dashboard.description ? `<small class="text-muted">${dashboard.description}</small>` : ''}
            </td>
            <td>${dashboard.client_name || 'N/A'}</td>
            <td><span class="badge badge-info">${dashboard.user_count || 0} USUÁRIOS</span></td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="manageDashboardUsers(${dashboard.id})">
                    <i class="fas fa-users me-1"></i>
                    Gerenciar
                </button>
            </td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="viewDashboard(${dashboard.id})">
                    <i class="fas fa-eye me-1"></i>
                    Visualizar
                </button>
                <button class="btn btn-sm btn-outline-secondary" onclick="editDashboard(${dashboard.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteDashboard(${dashboard.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
    
    $('#dashboardsTable').html(rows);
}

// Função auxiliar para renderizar tabela de usuários
function renderUsersTable(users) {
    if (users.length === 0) {
        $('#usersTable').html('<tr><td colspan="6" class="text-center">Nenhum usuário encontrado</td></tr>');
        return;
    }
    
    const rows = users.map(user => `
        <tr>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${user.client_name || 'N/A'}</td>
            <td><span class="badge badge-${user.role === 'super_admin' ? 'danger' : user.role === 'admin' ? 'warning' : 'info'}">${getRoleLabel(user.role)}</span></td>
            <td><span class="badge badge-${user.is_active ? 'success' : 'secondary'}">${user.is_active ? 'Ativo' : 'Inativo'}</span></td>
            <td>
                <button class="btn btn-sm btn-outline-secondary" onclick="editUser(${user.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteUser(${user.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
    
    $('#usersTable').html(rows);
}

// Função auxiliar para renderizar tabela de clientes
function renderClientsTable(clients) {
    if (clients.length === 0) {
        $('#clientsTable').html('<tr><td colspan="7" class="text-center">Nenhum cliente encontrado</td></tr>');
        return;
    }
    
    const rows = clients.map(client => `
        <tr>
            <td>
                <div class="fw-bold">${client.company_name}</div>
                ${client.cnpj ? `<small class="text-muted">CNPJ: ${client.cnpj}</small>` : ''}
            </td>
            <td>${client.contact_name || 'N/A'}</td>
            <td>${client.contact_email || 'N/A'}</td>
            <td><span class="badge badge-${client.plan === 'enterprise' ? 'success' : client.plan === 'pro' ? 'primary' : 'secondary'}">${getPlanLabel(client.plan)}</span></td>
            <td><span class="badge badge-info">${client.user_count || 0}</span></td>
            <td><span class="badge badge-info">${client.dashboard_count || 0}</span></td>
            <td>
                <button class="btn btn-sm btn-outline-secondary" onclick="editClient(${client.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteClient(${client.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
    
    $('#clientsTable').html(rows);
}

// Função para visualizar dashboard (Super Admin)
async function viewDashboard(dashboardId) {
    try {
        const dashboard = await apiClient.getDashboard(dashboardId);
        
        // Extrair URL do iframe
        let iframeUrl = dashboard.url || dashboard.iframe_url || '';
        
        // Se for um código iframe completo, extrair apenas a URL
        if (iframeUrl.includes('<iframe')) {
            const srcMatch = iframeUrl.match(/src=["']([^"']+)["']/);
            if (srcMatch && srcMatch[1]) {
                iframeUrl = srcMatch[1];
            }
        }
        
        // Criar modal de visualização em tela cheia usando classes CSS
        const modalHtml = `
            <div id="viewDashboardModal" class="modal modal-fullscreen show">
                <div class="modal-dialog">
                    <div class="modal-header">
                        <h5 class="modal-title">${dashboard.title}</h5>
                        <button class="close" onclick="closeModal('viewDashboardModal')">&times;</button>
                    </div>
                    <div class="modal-body">
                        <iframe src="${iframeUrl}" allowfullscreen></iframe>
                    </div>
                </div>
            </div>
        `;
        
        // Remover modal anterior se existir
        $('#viewDashboardModal').remove();
        
        // Adicionar novo modal
        $('body').append(modalHtml);
        
    } catch (error) {
        console.error('Erro ao visualizar dashboard:', error);
        showToast('Erro ao carregar dashboard: ' + error.message, 'error');
    }
}

// Função auxiliar para obter label do papel
function getRoleLabel(role) {
    const labels = {
        'super_admin': 'Super Admin',
        'admin': 'Admin',
        'user': 'Usuário'
    };
    return labels[role] || role;
}

// Função auxiliar para obter label do plano
function getPlanLabel(plan) {
    const labels = {
        'basic': 'Básico',
        'pro': 'Profissional',
        'enterprise': 'Empresarial'
    };
    return labels[plan] || plan;
}

// Atualizar função loadDashboards para armazenar dados globalmente
const originalLoadDashboards = loadDashboards;
loadDashboards = async function() {
    try {
        allDashboards = await apiClient.getDashboards();
        
        // Popula filtro de clientes
        const clients = await apiClient.getClients();
        const clientOptions = clients.map(c => `<option value="${c.id}">${c.company_name}</option>`).join('');
        $('#filterDashboardClient').html('<option value="">Todos os Clientes</option>' + clientOptions);
        
        renderDashboardsTable(allDashboards);
    } catch (error) {
        console.error('Erro ao carregar dashboards:', error);
        $('#dashboardsTable').html('<tr><td colspan="5" class="text-center text-danger">Erro ao carregar dashboards</td></tr>');
    }
};

// Atualizar função loadUsers para armazenar dados globalmente
const originalLoadUsers = loadUsers;
loadUsers = async function() {
    try {
        allUsers = await apiClient.getUsers();
        
        // Popula filtro de clientes
        const clients = await apiClient.getClients();
        const clientOptions = clients.map(c => `<option value="${c.id}">${c.company_name}</option>`).join('');
        $('#filterUserClient').html('<option value="">Todos os Clientes</option>' + clientOptions);
        
        renderUsersTable(allUsers);
    } catch (error) {
        console.error('Erro ao carregar usuários:', error);
        $('#usersTable').html('<tr><td colspan="6" class="text-center text-danger">Erro ao carregar usuários</td></tr>');
    }
};

// Atualizar função loadClients para armazenar dados globalmente
const originalLoadClients = loadClients;
loadClients = async function() {
    try {
        allClients = await apiClient.getClients();
        renderClientsTable(allClients);
    } catch (error) {
        console.error('Erro ao carregar clientes:', error);
        $('#clientsTable').html('<tr><td colspan="7" class="text-center text-danger">Erro ao carregar clientes</td></tr>');
    }
};
