import OpenAI from 'https://cdn.jsdelivr.net/npm/openai@4.20.1/+esm';

const DefaultModels = [
    'gemini-2.5-pro',
    'gemini-2.5-flash',
    'gpt-5',
    'glm-4.5-air',
    'gpt-5-codex',
    'gpt-4o-mini'
];

class PromptWorkflowApp {
    constructor() {
        this.prompts = [];
        this.currentPromptIndex = null;
        this.globalConfig = {
            apiKey: '',
            baseURL: 'https://api.openai.com/v1',
            model: DefaultModels[0],
            temperature: 0.7,
            maxTokens: 1000,
        };
        this.variables = {};
        this.outputs = [];
        this.stepResults = {}; // 存储每个步骤的执行结果
        this.availableModels = []; // 动态获取的模型列表
        this.currentTab = 'editor';
        this.sidebarOpen = true; // 移动端侧边栏状态

        this.loadFromLocalStorage();
        this.render();
        this.fetchModels(); // 获取可用模型
    }

    // 添加新的 Prompt
    addPrompt() {
        const newPrompt = {
            id: Date.now(),
            name: `Prompt ${this.prompts.length + 1}`,
            content: '',
            config: {
                useGlobal: true,
                apiKey: '',
                baseURL: 'https://api.openai.com/v1',
                model: DefaultModels[0],
                temperature: 0.7,
                maxTokens: 1000,
            }
        };
        this.prompts.push(newPrompt);
        this.currentPromptIndex = this.prompts.length - 1;
        this.saveToLocalStorage();
        this.render();
    }

    // 删除 Prompt
    deletePrompt(index) {
        if (confirm('确定要删除这个 Prompt 吗？')) {
            this.prompts.splice(index, 1);
            if (this.currentPromptIndex >= this.prompts.length) {
                this.currentPromptIndex = this.prompts.length - 1;
            }
            this.saveToLocalStorage();
            this.render();
        }
    }

    // 选择 Prompt
    selectPrompt(index) {
        this.currentPromptIndex = index;
        this.render();
    }

    // 更新 Prompt
    updatePrompt(index, field, value) {
        if (this.prompts[index]) {
            if (field.startsWith('config.')) {
                const configField = field.split('.')[1];
                this.prompts[index].config[configField] = value;
            } else {
                this.prompts[index][field] = value;
            }
            this.saveToLocalStorage();
            this.render();
        }
    }

    // 更新全局配置
    updateGlobalConfig(field, value) {
        this.globalConfig[field] = value;
        this.saveToLocalStorage();
    }

    // 添加变量
    addVariable() {
        const key = prompt('请输入变量名（不含大括号）：');
        if (key && key.trim()) {
            this.variables[key.trim()] = '';
            this.saveToLocalStorage();
            this.render();
        }
    }

    // 更新变量
    updateVariable(key, value) {
        this.variables[key] = value;
        this.saveToLocalStorage();
    }

    // 删除变量
    deleteVariable(key) {
        delete this.variables[key];
        this.saveToLocalStorage();
        this.render();
    }

    // 从 JSON 更新变量
    updateVariablesFromJSON(jsonString) {
        try {
            const newVariables = JSON.parse(jsonString);
            if (typeof newVariables !== 'object' || Array.isArray(newVariables)) {
                throw new Error('变量必须是一个对象');
            }
            this.variables = newVariables;
            this.saveToLocalStorage();
            this.render();
            return true;
        } catch (error) {
            alert('JSON 格式错误: ' + error.message);
            return false;
        }
    }

    // 切换侧边栏（移动端）
    toggleSidebar() {
        this.sidebarOpen = !this.sidebarOpen;
        this.render();
    }

    // 替换 Prompt 中的变量和步骤引用
    replaceVariables(text, currentStepIndex = null) {
        let result = text;

        // 替换普通变量
        for (const [key, value] of Object.entries(this.variables)) {
            const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
            result = result.replace(regex, value);
        }

        // 替换步骤引用 {{step1}}, {{step2}} 等
        if (currentStepIndex !== null) {
            for (let i = 0; i < currentStepIndex; i++) {
                const stepKey = `step${i + 1}`;
                const stepResult = this.stepResults[i] || '';
                const regex = new RegExp(`\\{\\{\\s*${stepKey}\\s*\\}\\}`, 'g');
                result = result.replace(regex, stepResult);
            }
        }

        return result;
    }

    // 动态获取可用模型列表
    async fetchModels() {
        if (!this.globalConfig.apiKey) {
            // 如果没有 API Key，使用默认模型列表
            this.availableModels = DefaultModels;
            return;
        }

        try {
            const openai = new OpenAI({
                apiKey: this.globalConfig.apiKey,
                baseURL: this.globalConfig.baseURL,
                dangerouslyAllowBrowser: true
            });

            const response = await openai.models.list();
            this.availableModels = response.data
                .map(model => model.id)
                .sort()
                .reverse(); // 新模型在前

            if (this.availableModels.length === 0) {
                // 如果没有获取到模型，使用默认列表
                this.availableModels = DefaultModels;
            }

            this.render();
        } catch (error) {
            console.error('获取模型列表失败:', error);
            // 使用默认模型列表
            this.availableModels = DefaultModels;
        }
    }

    // 获取 Prompt 的配置（包括 API Key 和 Base URL）
    getPromptConfig(prompt) {
        if (prompt.config.useGlobal) {
            return {
                apiKey: this.globalConfig.apiKey,
                baseURL: this.globalConfig.baseURL,
                model: this.globalConfig.model,
                temperature: this.globalConfig.temperature,
                max_tokens: this.globalConfig.maxTokens,
            };
        } else {
            return {
                apiKey: prompt.config.apiKey || this.globalConfig.apiKey,
                baseURL: prompt.config.baseURL || this.globalConfig.baseURL,
                model: prompt.config.model,
                temperature: prompt.config.temperature,
                max_tokens: prompt.config.maxTokens,
            };
        }
    }

    // 运行单个 Prompt（支持流式输出）
    async runPrompt(index) {
        const prompt = this.prompts[index];
        if (!prompt) return;

        const config = this.getPromptConfig(prompt);

        if (!config.apiKey) {
            alert('请先在配置中设置 API Key！');
            this.switchTab('config');
            return;
        }

        const processedContent = this.replaceVariables(prompt.content, index);

        this.addOutput(`🚀 开始执行: ${prompt.name}`, 'running');
        this.addOutput(`📝 处理后的 Prompt:\n${processedContent}`, 'info');

        try {
            const openai = new OpenAI({
                apiKey: config.apiKey,
                baseURL: config.baseURL,
                dangerouslyAllowBrowser: true
            });

            // 使用流式输出
            const stream = await openai.chat.completions.create({
                model: config.model,
                messages: [
                    { role: 'user', content: processedContent }
                ],
                temperature: config.temperature,
                max_tokens: config.max_tokens,
                stream: true, // 启用流式输出
            });

            // 创建一个流式输出项
            const outputId = this.addStreamingOutput(`✨ ${prompt.name} 正在响应...`, 'streaming');
            let fullResult = '';

            // 处理流式响应
            for await (const chunk of stream) {
                const content = chunk.choices[0]?.delta?.content || '';
                if (content) {
                    fullResult += content;
                    this.updateStreamingOutput(outputId, fullResult);
                }
            }

            // 流式输出完成
            this.finalizeStreamingOutput(outputId, `✅ ${prompt.name} 执行成功`, 'success');

            this.stepResults[index] = fullResult; // 保存步骤结果
            return fullResult;
        } catch (error) {
            this.addOutput(`❌ ${prompt.name} 执行失败:\n${error.message}`, 'error');
            throw error;
        }
    }

    // 运行整个工作流
    async runWorkflow() {
        if (this.prompts.length === 0) {
            alert('请先添加至少一个 Prompt！');
            return;
        }

        this.clearOutput();
        this.stepResults = {}; // 清空之前的步骤结果
        this.switchTab('output');
        this.addOutput(`🎯 开始执行工作流，共 ${this.prompts.length} 个步骤`, 'info');

        for (let i = 0; i < this.prompts.length; i++) {
            try {
                await this.runPrompt(i);
                this.addOutput(`\n${'='.repeat(60)}\n`, 'info');
            } catch (error) {
                this.addOutput(`⚠️ 工作流在第 ${i + 1} 步中断`, 'error');
                break;
            }
        }

        this.addOutput(`🏁 工作流执行完成`, 'info');
    }

    // 添加输出
    addOutput(content, type = 'info') {
        const timestamp = new Date().toLocaleTimeString();
        this.outputs.push({
            timestamp,
            content,
            type
        });
        this.renderOutput();
    }

    // 添加流式输出项
    addStreamingOutput(title, type = 'streaming') {
        const timestamp = new Date().toLocaleTimeString();
        const outputId = Date.now();
        this.outputs.push({
            id: outputId,
            timestamp,
            title,
            content: '',
            type,
            isStreaming: true
        });
        this.renderOutput();
        return outputId;
    }

    // 更新流式输出内容
    updateStreamingOutput(outputId, content) {
        const output = this.outputs.find(o => o.id === outputId);
        if (output) {
            output.content = content;
            // 只更新这一个输出项，避免整个页面重新渲染
            this.updateSingleOutput(outputId, content);
        }
    }

    // 完成流式输出
    finalizeStreamingOutput(outputId, title, type = 'success') {
        const output = this.outputs.find(o => o.id === outputId);
        if (output) {
            output.isStreaming = false;
            output.title = title;
            output.type = type;
            this.renderOutput();
        }
    }

    // 更新单个输出项（优化性能）
    updateSingleOutput(outputId, content) {
        const outputEl = document.querySelector(`[data-output-id="${outputId}"] .output-content`);
        if (outputEl) {
            outputEl.textContent = content;
            // 自动滚动到底部
            const outputArea = document.getElementById('outputArea');
            outputArea.scrollTop = outputArea.scrollHeight;
        }
    }

    // 清空输出
    clearOutput() {
        this.outputs = [];
        this.renderOutput();
    }

    // 切换标签页
    switchTab(tabName) {
        this.currentTab = tabName;

        // 更新标签按钮状态
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.tab').forEach(tab => {
            if (tab.textContent.includes(tabName === 'editor' ? '编辑器' : tabName === 'config' ? '配置' : '输出')) {
                tab.classList.add('active');
            }
        });

        // 显示对应内容
        document.getElementById('editorTab').style.display = tabName === 'editor' ? 'block' : 'none';
        document.getElementById('configTab').style.display = tabName === 'config' ? 'block' : 'none';
        document.getElementById('outputTab').style.display = tabName === 'output' ? 'block' : 'none';

        if (tabName === 'config') {
            this.renderConfig();
        }
    }

    // 切换变量 JSON 编辑器
    toggleVariableJsonEditor() {
        const editor = document.getElementById('variableJsonEditor');
        const textarea = document.getElementById('variableJsonTextarea');

        if (editor.style.display === 'none') {
            // 显示编辑器，更新内容
            textarea.value = JSON.stringify(this.variables, null, 2);
            editor.style.display = 'block';
        } else {
            // 隐藏编辑器
            editor.style.display = 'none';
        }
    }

    // 保存变量 JSON
    saveVariableJson() {
        const textarea = document.getElementById('variableJsonTextarea');
        if (this.updateVariablesFromJSON(textarea.value)) {
            this.toggleVariableJsonEditor();
        }
    }

    // 保存到本地存储
    saveToLocalStorage() {
        localStorage.setItem('promptWorkflow', JSON.stringify({
            prompts: this.prompts,
            globalConfig: this.globalConfig,
            variables: this.variables,
        }));
    }

    // 从本地存储加载
    loadFromLocalStorage() {
        const saved = localStorage.getItem('promptWorkflow');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                this.prompts = data.prompts || [];
                this.globalConfig = { ...this.globalConfig, ...data.globalConfig };
                this.variables = data.variables || {};
            } catch (e) {
                console.error('加载数据失败:', e);
            }
        }
    }

    // 渲染 Prompt 列表
    renderPromptList() {
        const listEl = document.getElementById('promptList');
        
        if (this.prompts.length === 0) {
            listEl.innerHTML = '<div style="text-align: center; color: #9ca3af; padding: 20px; font-size: 13px;">暂无 Prompt<br>点击上方按钮添加</div>';
            return;
        }

        listEl.innerHTML = this.prompts.map((prompt, index) => `
            <div class="prompt-item ${index === this.currentPromptIndex ? 'active' : ''}" 
                 onclick="app.selectPrompt(${index})">
                <div class="prompt-item-header">
                    <div class="prompt-item-title">${this.escapeHtml(prompt.name)}</div>
                    <div class="prompt-item-actions">
                        <button class="icon-btn" onclick="event.stopPropagation(); app.runPrompt(${index})" title="运行">
                            ▶️
                        </button>
                        <button class="icon-btn" onclick="event.stopPropagation(); app.deletePrompt(${index})" title="删除">
                            🗑️
                        </button>
                    </div>
                </div>
                <div class="prompt-item-preview">
                    ${this.escapeHtml(prompt.content.substring(0, 50))}${prompt.content.length > 50 ? '...' : ''}
                </div>
            </div>
        `).join('');
    }

    // 渲染编辑器
    renderEditor() {
        const editorEl = document.getElementById('editorContent');
        
        if (this.currentPromptIndex === null || !this.prompts[this.currentPromptIndex]) {
            editorEl.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📝</div>
                    <div>请从左侧选择或添加一个 Prompt</div>
                </div>
            `;
            return;
        }

        const prompt = this.prompts[this.currentPromptIndex];
        
        editorEl.innerHTML = `
            <div class="section">
                <div class="form-group">
                    <label class="form-label">Prompt 名称</label>
                    <input type="text" class="form-input" value="${this.escapeHtml(prompt.name)}"
                           onchange="app.updatePrompt(${this.currentPromptIndex}, 'name', this.value)">
                </div>

                <div class="form-group">
                    <label class="form-label">Prompt 内容
                        <span style="color: #9ca3af; font-size: 12px;">
                            （使用 {{变量名}} 引用变量，使用 {{step1}}, {{step2}} 引用前面步骤的结果）
                        </span>
                    </label>
                    <textarea class="form-textarea" style="min-height: 200px;"
                              onchange="app.updatePrompt(${this.currentPromptIndex}, 'content', this.value)">${this.escapeHtml(prompt.content)}</textarea>
                </div>

                <div class="collapsible">
                    <div class="collapsible-header" onclick="this.parentElement.classList.toggle('open')">
                        <span>⚙️ Prompt 配置</span>
                        <span>${prompt.config.useGlobal ? '使用全局配置' : '自定义配置'}</span>
                    </div>
                    <div class="collapsible-content">
                        <div class="form-group">
                            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                <input type="checkbox" ${prompt.config.useGlobal ? 'checked' : ''}
                                       onchange="app.updatePrompt(${this.currentPromptIndex}, 'config.useGlobal', this.checked)">
                                <span class="form-label" style="margin: 0;">使用全局配置</span>
                            </label>
                        </div>

                        ${!prompt.config.useGlobal ? `
                            <div class="form-group">
                                <label class="form-label">API Key</label>
                                <input type="password" class="form-input"
                                       value="${this.escapeHtml(prompt.config.apiKey || '')}"
                                       onchange="app.updatePrompt(${this.currentPromptIndex}, 'config.apiKey', this.value)"
                                       placeholder="留空则使用全局 API Key">
                                <small style="color: #9ca3af; font-size: 12px;">可选，留空则使用全局配置</small>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Base URL</label>
                                <input type="text" class="form-input"
                                       value="${this.escapeHtml(prompt.config.baseURL || '')}"
                                       onchange="app.updatePrompt(${this.currentPromptIndex}, 'config.baseURL', this.value)"
                                       placeholder="留空则使用全局 Base URL">
                                <small style="color: #9ca3af; font-size: 12px;">可选，留空则使用全局配置</small>
                            </div>

                            <div class="config-grid">
                                <div class="form-group">
                                    <label class="form-label">模型</label>
                                    <select class="form-select"
                                            onchange="app.updatePrompt(${this.currentPromptIndex}, 'config.model', this.value)">
                                        ${this.availableModels.length > 0 ?
                                            this.availableModels.map(model =>
                                                `<option value="${model}" ${prompt.config.model === model ? 'selected' : ''}>${model}</option>`
                                            ).join('') :
                                            `<option value="${prompt.config.model}" selected>${prompt.config.model}</option>`
                                        }
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Temperature</label>
                                    <input type="number" class="form-input" value="${prompt.config.temperature}"
                                           min="0" max="2" step="0.1"
                                           onchange="app.updatePrompt(${this.currentPromptIndex}, 'config.temperature', parseFloat(this.value))">
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Max Tokens</label>
                                    <input type="number" class="form-input" value="${prompt.config.maxTokens}"
                                           onchange="app.updatePrompt(${this.currentPromptIndex}, 'config.maxTokens', parseInt(this.value))">
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>

                <div style="margin-top: 30px; display: flex; gap: 10px;">
                    <button class="btn btn-success" onclick="app.runPrompt(${this.currentPromptIndex})">
                        ▶️ 运行此 Prompt
                    </button>
                    <button class="btn btn-primary" onclick="app.runWorkflow()">
                        🚀 运行整个工作流
                    </button>
                </div>
            </div>
        `;
    }

    // 渲染配置页面
    renderConfig() {
        const configEl = document.getElementById('configContent');

        configEl.innerHTML = `
            <div class="section">
                <div class="section-title">🌐 全局配置</div>
                <p style="color: #6b7280; font-size: 14px; margin-bottom: 20px;">
                    这些配置将应用到所有使用全局配置的 Prompt
                </p>

                <div class="form-group">
                    <label class="form-label">API Key *</label>
                    <input type="password" class="form-input"
                           value="${this.escapeHtml(this.globalConfig.apiKey)}"
                           onchange="app.updateGlobalConfig('apiKey', this.value)"
                           placeholder="sk-...">
                    <small style="color: #9ca3af; font-size: 12px;">您的 OpenAI API Key</small>
                </div>

                <div class="form-group">
                    <label class="form-label">Base URL</label>
                    <input type="text" class="form-input"
                           value="${this.escapeHtml(this.globalConfig.baseURL)}"
                           onchange="app.updateGlobalConfig('baseURL', this.value)"
                           placeholder="https://api.openai.com/v1">
                    <small style="color: #9ca3af; font-size: 12px;">可以使用自定义的 API 端点</small>
                </div>

                <div class="config-grid">
                    <div class="form-group">
                        <label class="form-label">默认模型</label>
                        <div style="display: flex; gap: 8px;">
                            <select class="form-select" style="flex: 1;"
                                    onchange="app.updateGlobalConfig('model', this.value)">
                                ${this.availableModels.length > 0 ?
                                    this.availableModels.map(model =>
                                        `<option value="${model}" ${this.globalConfig.model === model ? 'selected' : ''}>${model}</option>`
                                    ).join('') :
                                    `<option value="${this.globalConfig.model}" selected>${this.globalConfig.model}</option>`
                                }
                            </select>
                            <button class="btn btn-secondary btn-small" onclick="app.fetchModels()" title="刷新模型列表">
                                🔄
                            </button>
                        </div>
                        <small style="color: #9ca3af; font-size: 12px;">点击刷新按钮获取最新模型列表</small>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Temperature (0-2)</label>
                        <input type="number" class="form-input"
                               value="${this.globalConfig.temperature}"
                               min="0" max="2" step="0.1"
                               onchange="app.updateGlobalConfig('temperature', parseFloat(this.value))">
                        <small style="color: #9ca3af; font-size: 12px;">控制输出的随机性</small>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Max Tokens</label>
                        <input type="number" class="form-input"
                               value="${this.globalConfig.maxTokens}"
                               onchange="app.updateGlobalConfig('maxTokens', parseInt(this.value))">
                        <small style="color: #9ca3af; font-size: 12px;">最大生成的 token 数量</small>
                    </div>
                </div>
            </div>

            <div class="section" style="margin-top: 30px;">
                <div class="section-title">🔤 全局变量管理</div>
                <p style="color: #6b7280; font-size: 14px; margin-bottom: 20px;">
                    在所有 Prompt 中使用 {{变量名}} 来引用这些变量
                </p>

                <div style="margin-bottom: 15px; display: flex; gap: 10px;">
                    <button class="btn btn-secondary btn-small" onclick="app.addVariable()">
                        ➕ 添加变量
                    </button>
                    <button class="btn btn-secondary btn-small" onclick="app.toggleVariableJsonEditor()">
                        📝 JSON 编辑
                    </button>
                </div>

                <div id="variableJsonEditor" style="display: none; margin-bottom: 20px;">
                    <div class="form-group">
                        <label class="form-label">JSON 格式编辑变量</label>
                        <textarea id="variableJsonTextarea" class="form-textarea" style="min-height: 150px; font-family: monospace;">${this.escapeHtml(JSON.stringify(this.variables, null, 2))}</textarea>
                        <div style="margin-top: 10px; display: flex; gap: 10px;">
                            <button class="btn btn-success btn-small" onclick="app.saveVariableJson()">
                                ✅ 保存
                            </button>
                            <button class="btn btn-secondary btn-small" onclick="app.toggleVariableJsonEditor()">
                                ❌ 取消
                            </button>
                        </div>
                    </div>
                </div>

                <div class="variables-grid">
                    ${Object.entries(this.variables).length > 0 ?
                        Object.entries(this.variables).map(([key, value]) => `
                            <div class="variable-item">
                                <input type="text" class="form-input" value="${this.escapeHtml(key)}" disabled>
                                <input type="text" class="form-input" value="${this.escapeHtml(value)}"
                                       onchange="app.updateVariable('${key}', this.value)"
                                       placeholder="变量值">
                                <button class="icon-btn" onclick="app.deleteVariable('${key}')" title="删除">
                                    🗑️
                                </button>
                            </div>
                        `).join('') :
                        '<div style="text-align: center; color: #9ca3af; padding: 20px; font-size: 13px;">暂无变量，点击上方按钮添加</div>'
                    }
                </div>
            </div>

            <div class="section" style="margin-top: 30px;">
                <div style="padding: 20px; background: #fef3c7; border-radius: 8px; border-left: 4px solid #f59e0b;">
                    <div style="font-weight: 600; color: #92400e; margin-bottom: 8px;">💡 提示</div>
                    <ul style="color: #78350f; font-size: 13px; margin-left: 20px;">
                        <li>API Key 会保存在浏览器本地存储中</li>
                        <li>可以使用兼容 OpenAI API 的其他服务（如 Azure OpenAI）</li>
                        <li>每个 Prompt 可以选择使用全局配置或自定义配置</li>
                        <li>使用 {{step1}}, {{step2}} 等引用前面步骤的执行结果</li>
                    </ul>
                </div>

                <div style="margin-top: 20px;">
                    <button class="btn btn-danger" onclick="app.exportData()">
                        📥 导出数据
                    </button>
                    <button class="btn btn-secondary" onclick="app.importData()">
                        📤 导入数据
                    </button>
                    <button class="btn btn-secondary" onclick="app.resetAll()">
                        🔄 重置所有数据
                    </button>
                </div>
            </div>
        `;
    }

    // 渲染输出
    renderOutput() {
        const outputEl = document.getElementById('outputArea');

        if (this.outputs.length === 0) {
            outputEl.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📭</div>
                    <div>暂无输出，运行工作流后将显示结果</div>
                </div>
            `;
            return;
        }

        outputEl.innerHTML = this.outputs.map(output => {
            // 流式输出项
            if (output.isStreaming) {
                return `
                    <div class="output-item streaming" data-output-id="${output.id}">
                        <div class="output-title">
                            [${output.timestamp}] ${this.getStatusBadge(output.type)}
                            ${output.title}
                        </div>
                        <div class="output-content streaming-content">${this.escapeHtml(output.content)}<span class="cursor">▊</span></div>
                    </div>
                `;
            }
            // 普通输出项
            return `
                <div class="output-item" data-output-id="${output.id || ''}">
                    <div class="output-title">
                        [${output.timestamp}] ${this.getStatusBadge(output.type)}
                        ${output.title || ''}
                    </div>
                    <div class="output-content">${this.escapeHtml(output.content)}</div>
                </div>
            `;
        }).join('');

        // 自动滚动到底部
        outputEl.scrollTop = outputEl.scrollHeight;
    }

    // 获取状态徽章
    getStatusBadge(type) {
        const badges = {
            'running': '<span class="status-badge status-running">运行中</span>',
            'streaming': '<span class="status-badge status-streaming">实时响应</span>',
            'success': '<span class="status-badge status-success">成功</span>',
            'error': '<span class="status-badge status-error">错误</span>',
            'info': '<span class="status-badge" style="background: #e5e7eb; color: #374151;">信息</span>',
        };
        return badges[type] || badges.info;
    }

    // 导出数据
    exportData() {
        const data = {
            prompts: this.prompts,
            globalConfig: this.globalConfig,
            variables: this.variables,
            exportDate: new Date().toISOString(),
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `prompt-workflow-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    // 导入数据
    importData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    try {
                        const data = JSON.parse(event.target.result);
                        if (confirm('导入数据将覆盖当前所有数据，确定继续吗？')) {
                            this.prompts = data.prompts || [];
                            this.globalConfig = { ...this.globalConfig, ...data.globalConfig };
                            this.variables = data.variables || {};
                            this.saveToLocalStorage();
                            this.render();
                            alert('导入成功！');
                        }
                    } catch (error) {
                        alert('导入失败：文件格式错误');
                    }
                };
                reader.readAsText(file);
            }
        };
        input.click();
    }

    // 重置所有数据
    resetAll() {
        if (confirm('确定要重置所有数据吗？此操作不可恢复！')) {
            if (confirm('再次确认：真的要删除所有 Prompt、配置和变量吗？')) {
                this.prompts = [];
                this.variables = {};
                this.outputs = [];
                this.currentPromptIndex = null;
                this.globalConfig = {
                    apiKey: '',
                    baseURL: 'https://api.openai.com/v1',
                    model: DefaultModels[0],
                    temperature: 0.7,
                    maxTokens: 1000,
                };
                localStorage.removeItem('promptWorkflow');
                this.render();
                alert('已重置所有数据');
            }
        }
    }

    // HTML 转义
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // 主渲染函数
    render() {
        this.renderPromptList();
        this.renderEditor();
        if (this.currentTab === 'config') {
            this.renderConfig();
        }
        if (this.currentTab === 'output') {
            this.renderOutput();
        }

        // 更新移动端侧边栏状态
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            if (this.sidebarOpen) {
                sidebar.classList.add('mobile-visible');
                sidebar.classList.remove('mobile-hidden');
            } else {
                sidebar.classList.remove('mobile-visible');
                sidebar.classList.add('mobile-hidden');
            }
        }
    }
}

// 初始化应用
window.app = new PromptWorkflowApp();


