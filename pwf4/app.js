/**
 * Prompt 工作流编辑器 - 主应用程序
 * 支持多工作流、变量管理、流式输出、条件分支等功能
 */

// ============ 全局状态管理 ============
const AppState = {
    workflows: [],
    currentWorkflowId: null,
    globalConfig: {
        apiKey: '',
        baseURL: 'https://api.openai.com/v1',
        model: 'gpt-4',
        temperature: 0.7,
        maxTokens: 2000,
    },
    variables: {},
    models: [],
    sidebarLeftVisible: false,
    sidebarRightVisible: false,
};

// ============ 初始化应用 ============
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    loadFromLocalStorage();
    renderWorkflowList();
});

function initializeApp() {
    // 从 localStorage 恢复状态
    const saved = localStorage.getItem('pwf-state');
    if (saved) {
        const state = JSON.parse(saved);
        AppState.workflows = state.workflows || [];
        AppState.globalConfig = state.globalConfig || AppState.globalConfig;
        AppState.variables = state.variables || {};
    }

    // 如果没有工作流，创建一个默认的
    if (AppState.workflows.length === 0) {
        createNewWorkflow('默认工作流');
    }
}

function setupEventListeners() {
    // 左侧边栏
    document.getElementById('btn-new-workflow').addEventListener('click', () => {
        const name = prompt('输入工作流名称:', '新工作流');
        if (name) createNewWorkflow(name);
    });

    // 主区域
    document.getElementById('btn-import').addEventListener('click', importWorkflow);
    document.getElementById('btn-export').addEventListener('click', exportWorkflow);
    document.getElementById('btn-run-all').addEventListener('click', runAllPrompts);

    // 右侧边栏
    document.getElementById('btn-close-right').addEventListener('click', () => {
        AppState.sidebarRightVisible = false;
        updateSidebarVisibility();
    });

    // 菜单按钮
    document.getElementById('btn-menu-left').addEventListener('click', () => {
        AppState.sidebarLeftVisible = !AppState.sidebarLeftVisible;
        updateSidebarVisibility();
    });

    document.getElementById('btn-menu-right').addEventListener('click', () => {
        AppState.sidebarRightVisible = !AppState.sidebarRightVisible;
        updateSidebarVisibility();
    });

    // 模态框事件
    setupModalEvents();
}

function setupModalEvents() {
    // 全局配置模态框
    document.getElementById('btn-close-global-config').addEventListener('click', closeModal);
    document.getElementById('btn-cancel-global-config').addEventListener('click', closeModal);
    document.getElementById('btn-save-global-config').addEventListener('click', saveGlobalConfig);

    // 变量管理模态框
    document.getElementById('btn-close-variables').addEventListener('click', closeModal);
    document.getElementById('btn-cancel-variables').addEventListener('click', closeModal);
    document.getElementById('btn-save-variables').addEventListener('click', saveVariables);

    // 标签页切换
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabName = e.target.dataset.tab;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            e.target.classList.add('active');
            document.getElementById(tabName).classList.add('active');
        });
    });

    // 文件输入
    document.getElementById('file-input').addEventListener('change', handleFileImport);
}

// ============ 工作流管理 ============
function createNewWorkflow(name) {
    const workflow = {
        id: Date.now().toString(),
        name: name,
        prompts: [],
        createdAt: new Date().toISOString(),
    };
    AppState.workflows.push(workflow);
    selectWorkflow(workflow.id);
    saveToLocalStorage();
    renderWorkflowList();
}

function selectWorkflow(workflowId) {
    AppState.currentWorkflowId = workflowId;
    renderWorkflowList();
    renderWorkflowCanvas();
    updateMainHeader();
}

function deleteWorkflow(workflowId) {
    if (confirm('确定要删除此工作流吗？')) {
        AppState.workflows = AppState.workflows.filter(w => w.id !== workflowId);
        if (AppState.currentWorkflowId === workflowId) {
            AppState.currentWorkflowId = AppState.workflows[0]?.id || null;
        }
        saveToLocalStorage();
        renderWorkflowList();
        renderWorkflowCanvas();
    }
}

function renameWorkflow(workflowId) {
    const workflow = AppState.workflows.find(w => w.id === workflowId);
    if (workflow) {
        const newName = prompt('输入新名称:', workflow.name);
        if (newName) {
            workflow.name = newName;
            saveToLocalStorage();
            renderWorkflowList();
            updateMainHeader();
        }
    }
}

// ============ 渲染函数 ============
function renderWorkflowList() {
    const list = document.getElementById('workflow-list');
    list.innerHTML = AppState.workflows.map(workflow => `
        <div class="workflow-item ${workflow.id === AppState.currentWorkflowId ? 'active' : ''}">
            <span class="workflow-item-name" onclick="selectWorkflow('${workflow.id}')">${workflow.name}</span>
            <div class="workflow-item-actions">
                <button class="btn-icon" onclick="renameWorkflow('${workflow.id}')" title="重命名">✎</button>
                <button class="btn-icon" onclick="deleteWorkflow('${workflow.id}')" title="删除">🗑</button>
            </div>
        </div>
    `).join('');
}

function updateMainHeader() {
    const workflow = AppState.workflows.find(w => w.id === AppState.currentWorkflowId);
    document.getElementById('workflow-title').textContent = workflow?.name || '未选择工作流';
}

function updateSidebarVisibility() {
    const sidebarLeft = document.querySelector('.sidebar-left');
    const sidebarRight = document.querySelector('.sidebar-right');
    
    if (AppState.sidebarLeftVisible) {
        sidebarLeft.classList.add('visible');
    } else {
        sidebarLeft.classList.remove('visible');
    }

    if (AppState.sidebarRightVisible) {
        sidebarRight.classList.add('visible');
    } else {
        sidebarRight.classList.remove('visible');
    }
}

// ============ 存储管理 ============
function saveToLocalStorage() {
    const state = {
        workflows: AppState.workflows,
        globalConfig: AppState.globalConfig,
        variables: AppState.variables,
    };
    localStorage.setItem('pwf-state', JSON.stringify(state));
}

function loadFromLocalStorage() {
    // 已在 initializeApp 中处理
}

// ============ 导入/导出 ============
function exportWorkflow() {
    const workflow = AppState.workflows.find(w => w.id === AppState.currentWorkflowId);
    if (!workflow) return;

    const data = {
        workflow: workflow,
        globalConfig: AppState.globalConfig,
        variables: AppState.variables,
        exportedAt: new Date().toISOString(),
    };

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workflow.name}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function importWorkflow() {
    document.getElementById('file-input').click();
}

function handleFileImport(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target.result);
            if (data.workflow) {
                data.workflow.id = Date.now().toString();
                AppState.workflows.push(data.workflow);
                if (data.globalConfig) AppState.globalConfig = data.globalConfig;
                if (data.variables) AppState.variables = data.variables;
                saveToLocalStorage();
                renderWorkflowList();
                selectWorkflow(data.workflow.id);
                alert('工作流导入成功！');
            }
        } catch (error) {
            alert('导入失败：' + error.message);
        }
    };
    reader.readAsText(file);
    e.target.value = '';
}

// ============ 模态框管理 ============
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal() {
    document.querySelectorAll('.modal').forEach(m => m.classList.remove('active'));
}

// ============ 占位符 ============
function renderWorkflowCanvas() {
    // 将在 app-advanced.js 中实现
}

function runAllPrompts() {
    // 将在 app-advanced.js 中实现
}

function saveGlobalConfig() {
    // 将在 app-advanced.js 中实现
}

function saveVariables() {
    // 将在 app-advanced.js 中实现
}

