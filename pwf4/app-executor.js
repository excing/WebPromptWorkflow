/**
 * 执行引擎：处理 Prompt 执行、流式输出、变量替换
 */

// 执行状态
const ExecutionState = {
    running: false,
    currentNodeId: null,
    abortController: null,
    stepResults: {}, // 存储每个步骤的结果
};

// ============ 执行单个 Prompt 节点 ============
async function runPromptNode(nodeId) {
    const workflow = AppState.workflows.find(w => w.id === AppState.currentWorkflowId);
    const node = workflow?.prompts.find(p => p.id === nodeId);
    if (!node) return;

    ExecutionState.running = true;
    ExecutionState.currentNodeId = nodeId;
    ExecutionState.abortController = new AbortController();

    updatePromptNode(nodeId, { status: 'running', output: '', error: '' });
    renderWorkflowCanvas();

    try {
        // 替换变量
        const prompt = replaceVariables(node.prompt, workflow.prompts);

        // 获取配置
        const config = getEffectiveConfig(node);

        // 调用 API
        const output = await callOpenAIAPI(prompt, config);

        // 保存结果
        ExecutionState.stepResults[nodeId] = output;
        updatePromptNode(nodeId, { status: 'success', output: output });
    } catch (error) {
        if (error.name !== 'AbortError') {
            updatePromptNode(nodeId, { status: 'error', error: error.message });
        }
    } finally {
        ExecutionState.running = false;
        ExecutionState.currentNodeId = null;
        renderWorkflowCanvas();
    }
}

// ============ 执行全部 Prompt ============
async function runAllPrompts() {
    const workflow = AppState.workflows.find(w => w.id === AppState.currentWorkflowId);
    if (!workflow || workflow.prompts.length === 0) return;

    ExecutionState.running = true;
    ExecutionState.abortController = new AbortController();

    // 重置所有节点
    workflow.prompts.forEach(node => {
        updatePromptNode(node.id, { status: 'idle', output: '', error: '' });
    });

    try {
        // 依次执行每个节点
        for (const node of workflow.prompts) {
            if (ExecutionState.abortController.signal.aborted) break;
            await runPromptNode(node.id);
        }
    } finally {
        ExecutionState.running = false;
        ExecutionState.currentNodeId = null;
    }
}

// ============ 停止执行 ============
function stopPromptNode(nodeId) {
    if (ExecutionState.abortController) {
        ExecutionState.abortController.abort();
    }
}

// ============ 变量替换 ============
function replaceVariables(prompt, nodes) {
    let result = prompt;

    // 替换全局变量
    Object.entries(AppState.variables).forEach(([key, value]) => {
        result = result.replace(new RegExp(`{{${key}}}`, 'g'), value);
    });

    // 替换步骤结果
    nodes.forEach((node, index) => {
        const stepName = `step${index + 1}`;
        const stepResult = ExecutionState.stepResults[node.id] || '';
        result = result.replace(new RegExp(`{{${stepName}}}`, 'g'), stepResult);
    });

    return result;
}

// ============ 获取有效配置 ============
function getEffectiveConfig(node) {
    return {
        apiKey: node.config.apiKey || AppState.globalConfig.apiKey,
        baseURL: node.config.baseURL || AppState.globalConfig.baseURL,
        model: node.config.model || AppState.globalConfig.model,
        temperature: node.config.temperature !== '' ? parseFloat(node.config.temperature) : AppState.globalConfig.temperature,
        maxTokens: node.config.maxTokens !== '' ? parseInt(node.config.maxTokens) : AppState.globalConfig.maxTokens,
        outputFormat: node.config.outputFormat,
        structuredOutput: node.config.structuredOutput,
    };
}

// ============ OpenAI API 调用 ============
async function callOpenAIAPI(prompt, config) {
    if (!config.apiKey) {
        throw new Error('未配置 API Key');
    }

    const url = `${config.baseURL}/chat/completions`;

    const messages = [
        { role: 'user', content: prompt }
    ];

    // 如果需要结构化输出
    if (config.structuredOutput && config.outputFormat === 'json') {
        messages[0].content += '\n\n请以 JSON 格式返回结果。';
    }

    const requestBody = {
        model: config.model,
        messages: messages,
        temperature: config.temperature,
        max_tokens: config.maxTokens,
        stream: true, // 启用流式输出
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify(requestBody),
        signal: ExecutionState.abortController?.signal,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || `API 错误: ${response.status}`);
    }

    // 处理流式响应
    return await handleStreamResponse(response, ExecutionState.currentNodeId);
}

// ============ 处理流式响应 ============
async function handleStreamResponse(response, nodeId) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullContent = '';

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') continue;

                    try {
                        const json = JSON.parse(data);
                        const content = json.choices?.[0]?.delta?.content || '';
                        fullContent += content;

                        // 实时更新输出
                        const node = AppState.workflows
                            .find(w => w.id === AppState.currentWorkflowId)
                            ?.prompts.find(p => p.id === nodeId);
                        if (node) {
                            node.output = fullContent;
                            renderWorkflowCanvas();
                        }
                    } catch (e) {
                        // 忽略解析错误
                    }
                }
            }
        }
    } finally {
        reader.releaseLock();
    }

    return fullContent;
}

// ============ 获取模型列表 ============
async function fetchModelList() {
    try {
        if (!AppState.globalConfig.apiKey) {
            console.warn('未配置 API Key，无法获取模型列表');
            return;
        }

        const url = `${AppState.globalConfig.baseURL}/models`;
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${AppState.globalConfig.apiKey}`,
            },
        });

        if (response.ok) {
            const data = await response.json();
            AppState.models = data.data
                .map(m => m.id)
                .filter(id => id.includes('gpt'))
                .sort();
        }
    } catch (error) {
        console.error('获取模型列表失败:', error);
    }
}

// 应用启动时获取模型列表
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(fetchModelList, 1000);
});

