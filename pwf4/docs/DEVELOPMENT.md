# Prompt 工作流编辑器 - 开发文档

## 项目结构

```
pwf4/
├── index.html              # 主 HTML 文件
├── styles.css              # 样式文件
├── app.js                  # 核心应用逻辑
├── app-advanced.js         # 高级功能（节点管理、配置）
├── app-executor.js         # 执行引擎（API 调用、流式处理）
└── docs/
    ├── PRODUCT.md          # 产品文档
    ├── DESIGN.md           # 设计文档
    ├── DEVELOPMENT.md      # 开发文档
    └── USAGE.md            # 使用文档
```

## 开发环境

### 要求
- 现代浏览器（Chrome 90+, Firefox 88+, Safari 14+）
- 文本编辑器（VS Code 推荐）
- 本地 HTTP 服务器（用于测试）

### 启动开发服务器
```bash
# 使用 Python 3
python -m http.server 8000

# 或使用 Node.js http-server
npx http-server

# 或使用 VS Code Live Server 扩展
```

然后访问 `http://localhost:8000`

## 代码规范

### 命名规范
- **变量**：camelCase（如 `currentWorkflowId`）
- **常量**：UPPER_SNAKE_CASE（如 `API_TIMEOUT`）
- **函数**：camelCase（如 `renderWorkflowList`）
- **类**：PascalCase（如 `AppState`）
- **CSS 类**：kebab-case（如 `prompt-node`）

### 注释规范
```javascript
// 单行注释
// 用于简单说明

/**
 * 多行注释
 * 用于函数、模块说明
 * @param {type} name - 参数说明
 * @returns {type} 返回值说明
 */
```

### 代码风格
- 使用 2 空格缩进
- 使用分号结尾
- 使用单引号字符串
- 避免 var，使用 const/let

## 核心 API

### AppState 对象
```javascript
AppState.workflows          // 工作流数组
AppState.currentWorkflowId  // 当前工作流 ID
AppState.globalConfig       // 全局配置
AppState.variables          // 全局变量
AppState.models             // 可用模型列表
```

### 工作流管理函数
```javascript
createNewWorkflow(name)     // 创建新工作流
selectWorkflow(id)          // 选择工作流
deleteWorkflow(id)          // 删除工作流
renameWorkflow(id)          // 重命名工作流
```

### 节点管理函数
```javascript
addPromptNode()             // 添加节点
deletePromptNode(id)        // 删除节点
updatePromptNode(id, updates) // 更新节点
toggleNodeExpanded(id)      // 切换节点展开状态
```

### 执行函数
```javascript
runPromptNode(id)           // 执行单个节点
runAllPrompts()             // 执行所有节点
stopPromptNode(id)          // 停止执行
```

### 配置函数
```javascript
openGlobalConfigModal()     // 打开全局配置
saveGlobalConfig()          // 保存全局配置
openVariablesModal()        // 打开变量管理
saveVariables()             // 保存变量
```

### 工具函数
```javascript
replaceVariables(prompt, nodes)  // 替换变量
getEffectiveConfig(node)         // 获取有效配置
callOpenAIAPI(prompt, config)    // 调用 OpenAI API
handleStreamResponse(response, nodeId) // 处理流式响应
fetchModelList()             // 获取模型列表
```

## 添加新功能

### 添加新的 Prompt 节点属性
1. 在 `addPromptNode()` 中添加属性
2. 在 `renderPromptNode()` 中显示属性
3. 在 `openNodeConfigPanel()` 中添加配置项

### 添加新的全局配置项
1. 在 `AppState.globalConfig` 中添加属性
2. 在 `openGlobalConfigModal()` 中添加表单项
3. 在 `saveGlobalConfig()` 中保存属性

### 添加新的执行功能
1. 在 `app-executor.js` 中添加函数
2. 在 `runPromptNode()` 或 `runAllPrompts()` 中调用
3. 更新 UI 显示执行状态

## 调试技巧

### 浏览器开发者工具
```javascript
// 查看应用状态
console.log(AppState);

// 查看工作流
console.log(AppState.workflows);

// 查看执行状态
console.log(ExecutionState);

// 查看本地存储
console.log(localStorage.getItem('pwf-state'));
```

### 常见问题

**问题**：API 调用失败
- 检查 API Key 是否正确
- 检查 Base URL 是否正确
- 检查网络连接
- 查看浏览器控制台错误信息

**问题**：变量替换不工作
- 检查变量名是否正确
- 检查变量值是否为空
- 检查 Prompt 中的引用格式是否正确

**问题**：流式输出不显示
- 检查浏览器是否支持 ReadableStream
- 检查 API 是否返回流式响应
- 查看网络标签页的响应内容

## 测试

### 手动测试清单
- [ ] 创建工作流
- [ ] 添加 Prompt 节点
- [ ] 配置全局参数
- [ ] 配置节点参数
- [ ] 定义变量
- [ ] 执行单个节点
- [ ] 执行所有节点
- [ ] 停止执行
- [ ] 导出工作流
- [ ] 导入工作流
- [ ] 响应式布局（桌面/平板/移动）
- [ ] 深浅色模式切换

### 自动化测试
建议使用 Jest + Puppeteer 进行自动化测试

## 部署

### 静态部署
由于是纯 HTML 应用，可以部署到任何静态服务器：
- GitHub Pages
- Netlify
- Vercel
- 自建 Web 服务器

### 部署步骤
1. 将所有文件上传到服务器
2. 配置 HTTPS（推荐）
3. 配置 CORS（如果需要）
4. 测试应用功能

## 性能优化建议

### 代码优化
- 使用事件委托减少事件监听器
- 缓存 DOM 查询结果
- 避免频繁的 DOM 操作

### 存储优化
- 定期清理过期数据
- 压缩存储的 JSON 数据
- 考虑使用 IndexedDB 存储大量数据

### 网络优化
- 启用 gzip 压缩
- 使用 CDN 加速
- 缓存静态资源

## 安全建议

- 不要在代码中硬编码 API Key
- 使用 HTTPS 传输敏感数据
- 验证用户输入
- 定期更新依赖项
- 考虑添加用户认证

## 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

