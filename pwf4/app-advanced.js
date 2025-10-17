/**
 * 高级功能：Prompt 节点管理、执行、API 调用
 */

// ============ Prompt 节点管理 ============
function addPromptNode() {
    const workflow = AppState.workflows.find(w => w.id === AppState.currentWorkflowId);
    if (!workflow) return;

    const node = {
        id: Date.now().toString(),
        name: `Prompt ${workflow.prompts.length + 1}`,
        prompt: '',
        config: {
            model: '',
            temperature: '',
            maxTokens: '',
            apiKey: '',
            baseURL: '',
            outputFormat: 'text', // text, json
            structuredOutput: false,
        },
        output: '',
        status: 'idle', // idle, running, success, error
        error: '',
    };

    workflow.prompts.push(node);
    saveToLocalStorage();
    renderWorkflowCanvas();
}

function deletePromptNode(nodeId) {
    const workflow = AppState.workflows.find(w => w.id === AppState.currentWorkflowId);
    if (workflow) {
        workflow.prompts = workflow.prompts.filter(p => p.id !== nodeId);
        saveToLocalStorage();
        renderWorkflowCanvas();
    }
}

function updatePromptNode(nodeId, updates) {
    const workflow = AppState.workflows.find(w => w.id === AppState.currentWorkflowId);
    const node = workflow?.prompts.find(p => p.id === nodeId);
    if (node) {
        Object.assign(node, updates);
        saveToLocalStorage();
    }
}

// ============ 渲染工作流画布 ============
function renderWorkflowCanvas() {
    const workflow = AppState.workflows.find(w => w.id === AppState.currentWorkflowId);
    const canvas = document.getElementById('workflow-canvas');

    if (!workflow) {
        canvas.innerHTML = '<div class="empty-state"><p>选择或创建工作流开始</p></div>';
        return;
    }

    if (workflow.prompts.length === 0) {
        canvas.innerHTML = `
            <div class="empty-state">
                <p>暂无 Prompt 节点</p>
                <button class="btn btn-primary" onclick="addPromptNode()" style="margin-top: 16px;">
                    添加 Prompt 节点
                </button>
            </div>
        `;
        return;
    }

    canvas.innerHTML = `
        <div style="margin-bottom: 16px;">
            <button class="btn btn-primary" onclick="addPromptNode()">+ 添加 Prompt 节点</button>
            <button class="btn" onclick="openGlobalConfigModal()" style="margin-left: 8px;">全局配置</button>
            <button class="btn" onclick="openVariablesModal()" style="margin-left: 8px;">变量管理</button>
        </div>
        ${workflow.prompts.map(node => renderPromptNode(node)).join('')}
    `;

    // 绑定事件
    workflow.prompts.forEach(node => {
        const nodeEl = document.querySelector(`[data-node-id="${node.id}"]`);
        if (nodeEl) {
            nodeEl.querySelector('.prompt-node-header').addEventListener('click', () => {
                toggleNodeExpanded(node.id);
            });

            const runBtn = nodeEl.querySelector('.btn-run-node');
            if (runBtn) {
                runBtn.addEventListener('click', () => runPromptNode(node.id));
            }

            const stopBtn = nodeEl.querySelector('.btn-stop-node');
            if (stopBtn) {
                stopBtn.addEventListener('click', () => stopPromptNode(node.id));
            }

            const configBtn = nodeEl.querySelector('.btn-config-node');
            if (configBtn) {
                configBtn.addEventListener('click', () => openNodeConfigPanel(node.id));
            }
        }
    });
}

function renderPromptNode(node) {
    const statusClass = node.status === 'success' ? 'success' : node.status === 'error' ? 'error' : '';
    const statusText = {
        idle: '待执行',
        running: '执行中...',
        success: '成功',
        error: '错误',
    }[node.status];

    return `
        <div class="prompt-node" data-node-id="${node.id}">
            <div class="prompt-node-header">
                <span class="prompt-node-title">${node.name}</span>
                <span class="prompt-node-status ${statusClass}">${statusText}</span>
                <div style="display: flex; gap: 4px; margin-left: 8px;">
                    <button class="btn-icon btn-run-node" title="执行">▶</button>
                    <button class="btn-icon btn-stop-node" title="停止" style="display: ${node.status === 'running' ? 'flex' : 'none'};">⏹</button>
                    <button class="btn-icon btn-config-node" title="配置">⚙</button>
                    <button class="btn-icon" onclick="deletePromptNode('${node.id}')" title="删除">🗑</button>
                </div>
            </div>
            <div class="prompt-node-body">
                <div class="prompt-node-section">
                    <div class="prompt-node-section-title">Prompt</div>
                    <textarea placeholder="输入 Prompt，支持 {{step1}}, {{step2}} 等变量引用" 
                        onchange="updatePromptNode('${node.id}', {prompt: this.value})">${node.prompt}</textarea>
                </div>
                <div class="prompt-node-section">
                    <div class="prompt-node-section-title">输出</div>
                    <div style="background-color: var(--bg-primary); padding: 12px; border-radius: 4px; border: 1px solid var(--border-color); min-height: 100px; max-height: 300px; overflow-y: auto; white-space: pre-wrap; word-break: break-word; font-family: monospace; font-size: 12px;">
                        ${node.output || '(无输出)'}
                    </div>
                </div>
                ${node.error ? `
                    <div class="prompt-node-section">
                        <div class="prompt-node-section-title" style="color: var(--error-color);">错误</div>
                        <div style="background-color: rgba(239, 68, 68, 0.1); padding: 12px; border-radius: 4px; color: var(--error-color); font-size: 12px;">
                            ${node.error}
                        </div>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

function toggleNodeExpanded(nodeId) {
    const nodeEl = document.querySelector(`[data-node-id="${nodeId}"]`);
    if (nodeEl) {
        const body = nodeEl.querySelector('.prompt-node-body');
        body.classList.toggle('expanded');
    }
}

// ============ 节点配置面板 ============
function openNodeConfigPanel(nodeId) {
    const workflow = AppState.workflows.find(w => w.id === AppState.currentWorkflowId);
    const node = workflow?.prompts.find(p => p.id === nodeId);
    if (!node) return;

    const panel = document.getElementById('config-panel');

    // 创建配置更新函数
    const updateConfig = (key, value) => {
        const newConfig = { ...node.config, [key]: value };
        updatePromptNode(nodeId, { config: newConfig });
    };

    panel.innerHTML = `
        <div class="form-group">
            <label>节点名称</label>
            <input type="text" value="${node.name}" onchange="updatePromptNode('${nodeId}', {name: this.value})">
        </div>
        <div class="form-group">
            <label>模型</label>
            <select onchange="window.updateNodeConfig('${nodeId}', 'model', this.value)">
                <option value="">使用全局配置</option>
                ${AppState.models.map(m => `<option value="${m}" ${node.config.model === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
        </div>
        <div class="form-group">
            <label>温度 (0-2)</label>
            <input type="number" min="0" max="2" step="0.1" value="${node.config.temperature}"
                onchange="window.updateNodeConfig('${nodeId}', 'temperature', this.value)">
        </div>
        <div class="form-group">
            <label>最大 Token</label>
            <input type="number" value="${node.config.maxTokens}"
                onchange="window.updateNodeConfig('${nodeId}', 'maxTokens', this.value)">
        </div>
        <div class="form-group">
            <label>API Key (留空使用全局)</label>
            <input type="password" value="${node.config.apiKey}"
                onchange="window.updateNodeConfig('${nodeId}', 'apiKey', this.value)">
        </div>
        <div class="form-group">
            <label>Base URL (留空使用全局)</label>
            <input type="text" value="${node.config.baseURL}"
                onchange="window.updateNodeConfig('${nodeId}', 'baseURL', this.value)">
        </div>
        <div class="form-group">
            <label>输出格式</label>
            <select onchange="window.updateNodeConfig('${nodeId}', 'outputFormat', this.value)">
                <option value="text" ${node.config.outputFormat === 'text' ? 'selected' : ''}>文本</option>
                <option value="json" ${node.config.outputFormat === 'json' ? 'selected' : ''}>JSON</option>
            </select>
        </div>
        <div class="form-group">
            <label>
                <input type="checkbox" ${node.config.structuredOutput ? 'checked' : ''}
                    onchange="window.updateNodeConfig('${nodeId}', 'structuredOutput', this.checked)">
                结构化输出
            </label>
        </div>
    `;

    AppState.sidebarRightVisible = true;
    updateSidebarVisibility();
}

// 全局函数用于更新节点配置
window.updateNodeConfig = function(nodeId, key, value) {
    const workflow = AppState.workflows.find(w => w.id === AppState.currentWorkflowId);
    const node = workflow?.prompts.find(p => p.id === nodeId);
    if (node) {
        node.config[key] = value;
        saveToLocalStorage();
        renderWorkflowCanvas();
    }
};

// ============ 全局配置 ============
function openGlobalConfigModal() {
    const form = document.getElementById('global-config-form');
    form.innerHTML = `
        <div class="form-group">
            <label>API Key</label>
            <input type="password" id="config-api-key" value="${AppState.globalConfig.apiKey}">
        </div>
        <div class="form-group">
            <label>Base URL</label>
            <input type="text" id="config-base-url" value="${AppState.globalConfig.baseURL}">
        </div>
        <div class="form-group">
            <label>模型</label>
            <select id="config-model">
                ${AppState.models.map(m => `<option value="${m}" ${AppState.globalConfig.model === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
        </div>
        <div class="form-group">
            <label>温度 (0-2)</label>
            <input type="number" id="config-temperature" min="0" max="2" step="0.1" value="${AppState.globalConfig.temperature}">
        </div>
        <div class="form-group">
            <label>最大 Token</label>
            <input type="number" id="config-max-tokens" value="${AppState.globalConfig.maxTokens}">
        </div>
    `;
    openModal('modal-global-config');
}

function saveGlobalConfig() {
    AppState.globalConfig = {
        apiKey: document.getElementById('config-api-key').value,
        baseURL: document.getElementById('config-base-url').value,
        model: document.getElementById('config-model').value,
        temperature: parseFloat(document.getElementById('config-temperature').value),
        maxTokens: parseInt(document.getElementById('config-max-tokens').value),
    };
    saveToLocalStorage();
    closeModal();
    alert('全局配置已保存');
}

// ============ 变量管理 ============
function openVariablesModal() {
    const manualPanel = document.getElementById('variables-manual');
    manualPanel.innerHTML = `
        <div id="variables-list"></div>
        <button class="btn" onclick="addVariable()" style="margin-top: 12px;">+ 添加变量</button>
    `;

    renderVariablesList();
    openModal('modal-variables');
}

function renderVariablesList() {
    const list = document.getElementById('variables-list');
    list.innerHTML = Object.entries(AppState.variables).map(([key, value]) => `
        <div class="form-group">
            <div style="display: flex; gap: 8px; align-items: center;">
                <input type="text" value="${key}" placeholder="变量名" style="flex: 1;" 
                    onchange="renameVariable('${key}', this.value)">
                <button class="btn-icon" onclick="deleteVariable('${key}')" title="删除">🗑</button>
            </div>
            <textarea placeholder="变量值" onchange="AppState.variables['${key}'] = this.value">${value}</textarea>
        </div>
    `).join('');
}

function addVariable() {
    const name = prompt('输入变量名:');
    if (name && !AppState.variables.hasOwnProperty(name)) {
        AppState.variables[name] = '';
        renderVariablesList();
    }
}

function deleteVariable(name) {
    delete AppState.variables[name];
    renderVariablesList();
}

function renameVariable(oldName, newName) {
    if (newName && newName !== oldName) {
        AppState.variables[newName] = AppState.variables[oldName];
        delete AppState.variables[oldName];
    }
}

function saveVariables() {
    // 处理 JSON 编辑
    const jsonEditor = document.getElementById('variables-json-editor');
    if (jsonEditor.value) {
        try {
            AppState.variables = JSON.parse(jsonEditor.value);
        } catch (e) {
            alert('JSON 格式错误：' + e.message);
            return;
        }
    }
    saveToLocalStorage();
    closeModal();
    alert('变量已保存');
}

// ============ 占位符 ============
function runPromptNode(nodeId) {
    // 将在 app-executor.js 中实现
}

function runAllPrompts() {
    // 将在 app-executor.js 中实现
}

function stopPromptNode(nodeId) {
    // 将在 app-executor.js 中实现
}

