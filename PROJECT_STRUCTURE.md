# 📁 项目结构说明

## 文件清单

```
WebPromptWorkflow/
├── index.html              # 主 HTML 文件（应用入口）
├── app.js                  # 主应用逻辑（ES6 模块）
├── example-workflow.json   # 示例工作流配置
├── README.md              # 项目说明文档
├── GUIDE.md               # 详细使用指南
├── QUICKSTART.md          # 快速入门指南
├── PROJECT_STRUCTURE.md   # 本文件
└── .gitignore            # Git 忽略文件配置
```

## 文件说明

### 核心文件

#### `index.html`
- **作用**: 应用的主界面和入口点
- **技术**: HTML5 + CSS3
- **特点**: 
  - 响应式设计
  - 现代化 UI
  - 无需构建工具
  - 可直接在浏览器中打开

**主要组件：**
- 头部（Header）：应用标题和描述
- 侧边栏（Sidebar）：Prompt 列表管理
- 主内容区（Content Area）：
  - 编辑器标签页
  - 配置标签页
  - 输出标签页

#### `app.js`
- **作用**: 应用的核心逻辑
- **技术**: ES6+ JavaScript（模块化）
- **依赖**: OpenAI JavaScript SDK (CDN)

**主要类和方法：**

```javascript
class PromptWorkflowApp {
    // 数据管理
    - prompts[]              // Prompt 列表
    - variables{}            // 变量字典
    - globalConfig{}         // 全局配置
    - outputs[]              // 输出历史
    
    // Prompt 操作
    - addPrompt()           // 添加新 Prompt
    - deletePrompt()        // 删除 Prompt
    - updatePrompt()        // 更新 Prompt
    - selectPrompt()        // 选择 Prompt
    
    // 变量操作
    - addVariable()         // 添加变量
    - updateVariable()      // 更新变量
    - deleteVariable()      // 删除变量
    - replaceVariables()    // 替换 Prompt 中的变量
    
    // 执行操作
    - runPrompt()           // 运行单个 Prompt
    - runWorkflow()         // 运行整个工作流
    
    // 配置操作
    - updateGlobalConfig()  // 更新全局配置
    - getPromptConfig()     // 获取 Prompt 配置
    
    // 数据持久化
    - saveToLocalStorage()  // 保存到本地存储
    - loadFromLocalStorage() // 从本地存储加载
    - exportData()          // 导出 JSON
    - importData()          // 导入 JSON
    - resetAll()            // 重置所有数据
    
    // UI 渲染
    - render()              // 主渲染函数
    - renderPromptList()    // 渲染 Prompt 列表
    - renderEditor()        // 渲染编辑器
    - renderConfig()        // 渲染配置页面
    - renderOutput()        // 渲染输出
    - switchTab()           // 切换标签页
}
```

### 文档文件

#### `README.md`
- **目标读者**: 所有用户
- **内容**: 
  - 项目概述
  - 功能特性
  - 快速开始
  - 基本使用方法
  - 示例
  - 技术栈

#### `GUIDE.md`
- **目标读者**: 需要深入了解的用户
- **内容**:
  - 详细的界面介绍
  - 核心概念解释
  - 实战案例（4个完整案例）
  - 常见问题解答
  - 最佳实践

#### `QUICKSTART.md`
- **目标读者**: 新用户
- **内容**:
  - 5分钟快速上手
  - 分步骤指导
  - 常用操作速查
  - 实用技巧
  - 故障排除

#### `PROJECT_STRUCTURE.md`
- **目标读者**: 开发者
- **内容**: 
  - 项目结构说明
  - 文件功能描述
  - 代码架构
  - 扩展指南

### 配置文件

#### `example-workflow.json`
- **作用**: 示例工作流配置
- **用途**: 
  - 帮助新用户快速上手
  - 展示最佳实践
  - 作为模板参考

**结构：**
```json
{
  "prompts": [
    {
      "id": 唯一标识,
      "name": "Prompt 名称",
      "content": "Prompt 内容（可含变量）",
      "config": {
        "useGlobal": true/false,
        "model": "模型名称",
        "temperature": 0.7,
        "maxTokens": 1000
      }
    }
  ],
  "globalConfig": {
    "apiKey": "",
    "baseURL": "API 端点",
    "model": "默认模型",
    "temperature": 0.7,
    "maxTokens": 1000
  },
  "variables": {
    "变量名": "变量值"
  },
  "exportDate": "导出时间"
}
```

#### `.gitignore`
- **作用**: Git 版本控制忽略规则
- **忽略内容**:
  - 系统文件（.DS_Store, Thumbs.db）
  - 编辑器配置
  - 用户数据（包含 API Key 的文件）
  - 日志文件

## 数据流

### 1. 应用启动流程

```
浏览器打开 index.html
    ↓
加载 app.js (ES6 模块)
    ↓
从 CDN 加载 OpenAI SDK
    ↓
初始化 PromptWorkflowApp
    ↓
从 localStorage 加载数据
    ↓
渲染初始界面
```

### 2. 工作流执行流程

```
用户点击"运行工作流"
    ↓
清空输出区域
    ↓
遍历所有 Prompt
    ↓
对每个 Prompt:
    ├─ 替换变量
    ├─ 获取配置
    ├─ 调用 OpenAI API
    ├─ 显示结果
    └─ 如果失败则中断
    ↓
显示完成状态
```

### 3. 数据持久化流程

```
用户修改数据
    ↓
触发 update 方法
    ↓
更新内存中的数据
    ↓
调用 saveToLocalStorage()
    ↓
序列化为 JSON
    ↓
保存到 localStorage
    ↓
重新渲染界面
```

## 技术架构

### 前端架构

```
┌─────────────────────────────────────┐
│         用户界面层 (HTML/CSS)        │
├─────────────────────────────────────┤
│       应用逻辑层 (app.js)           │
│  ┌──────────┬──────────┬──────────┐ │
│  │ 数据管理 │ UI 渲染  │ API 调用 │ │
│  └──────────┴──────────┴──────────┘ │
├─────────────────────────────────────┤
│      第三方库 (OpenAI SDK)          │
├─────────────────────────────────────┤
│    浏览器 API (localStorage, etc)   │
└─────────────────────────────────────┘
```

### 状态管理

应用使用简单的类属性来管理状态：

```javascript
{
    prompts: [],           // Prompt 列表
    variables: {},         // 变量字典
    globalConfig: {},      // 全局配置
    outputs: [],           // 输出历史
    currentPromptIndex: 0, // 当前选中的 Prompt
    currentTab: 'editor'   // 当前标签页
}
```

所有状态变更都会：
1. 更新内存中的数据
2. 保存到 localStorage
3. 触发 UI 重新渲染

### API 集成

```javascript
// 创建 OpenAI 客户端
const openai = new OpenAI({
    apiKey: this.globalConfig.apiKey,
    baseURL: this.globalConfig.baseURL,
    dangerouslyAllowBrowser: true  // 允许浏览器直接调用
});

// 调用 Chat Completions API
const response = await openai.chat.completions.create({
    model: config.model,
    messages: [{ role: 'user', content: processedContent }],
    temperature: config.temperature,
    max_tokens: config.max_tokens,
});
```

## 扩展指南

### 添加新功能

#### 1. 添加新的配置选项

**步骤：**
1. 在 `globalConfig` 中添加默认值
2. 在 `renderConfig()` 中添加 UI 控件
3. 在 `getPromptConfig()` 中处理新配置
4. 在 API 调用时使用新配置

**示例：添加 `top_p` 参数**

```javascript
// 1. 添加默认值
this.globalConfig = {
    // ... 其他配置
    topP: 1.0,
};

// 2. 在 renderConfig() 中添加 UI
<div class="form-group">
    <label class="form-label">Top P</label>
    <input type="number" class="form-input" 
           value="${this.globalConfig.topP}" 
           min="0" max="1" step="0.1"
           onchange="app.updateGlobalConfig('topP', parseFloat(this.value))">
</div>

// 3. 在 API 调用时使用
const response = await openai.chat.completions.create({
    // ... 其他参数
    top_p: config.topP,
});
```

#### 2. 添加新的变量功能

**示例：支持系统变量（如当前日期）**

```javascript
replaceVariables(text) {
    let result = text;
    
    // 替换用户变量
    for (const [key, value] of Object.entries(this.variables)) {
        const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
        result = result.replace(regex, value);
    }
    
    // 替换系统变量
    result = result.replace(/\{\{\s*DATE\s*\}\}/g, new Date().toLocaleDateString());
    result = result.replace(/\{\{\s*TIME\s*\}\}/g, new Date().toLocaleTimeString());
    
    return result;
}
```

#### 3. 添加新的导出格式

**示例：导出为 Markdown**

```javascript
exportAsMarkdown() {
    let markdown = `# Prompt 工作流\n\n`;
    markdown += `导出时间: ${new Date().toLocaleString()}\n\n`;
    
    this.prompts.forEach((prompt, index) => {
        markdown += `## ${index + 1}. ${prompt.name}\n\n`;
        markdown += `\`\`\`\n${prompt.content}\n\`\`\`\n\n`;
    });
    
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
}
```

### 性能优化建议

1. **虚拟滚动**: 如果 Prompt 列表很长，考虑实现虚拟滚动
2. **防抖处理**: 对频繁的输入事件添加防抖
3. **懒加载**: 只在需要时渲染标签页内容
4. **缓存**: 缓存 API 响应（可选）

### 安全性增强

1. **API Key 加密**: 使用 Web Crypto API 加密存储
2. **输入验证**: 验证用户输入，防止注入攻击
3. **CSP**: 添加 Content Security Policy
4. **HTTPS**: 在生产环境使用 HTTPS

## 浏览器兼容性

### 最低要求

- Chrome 61+
- Firefox 60+
- Safari 11+
- Edge 79+

### 使用的现代特性

- ES6 Modules
- Async/Await
- Template Literals
- Arrow Functions
- Destructuring
- LocalStorage API
- Fetch API (通过 OpenAI SDK)

## 许可证

MIT License - 可自由使用、修改和分发

---

**如需更多信息，请查看其他文档文件或提交 Issue。** 📚

