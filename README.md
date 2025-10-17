# 🚀 Prompt 工作流管理器 v2.1

一个功能强大的单页应用，用于管理和执行 AI Prompt 工作流。支持变量替换、步骤引用、多步骤执行、灵活配置、**流式输出**等功能。

> 📢 **v2.1 新功能**：🌊 **流式输出（实时响应）** - AI 回复像 ChatGPT 一样逐字显示！
>
> 📢 **v2.0 功能**：动态模型列表、单独 API 配置、JSON 变量编辑、移动端优化、步骤结果引用！
>
> 查看 [STREAMING_OUTPUT_GUIDE.md](STREAMING_OUTPUT_GUIDE.md) 了解流式输出功能
> 查看 [UPDATE_NOTES.md](UPDATE_NOTES.md) 了解 v2.0 更新内容

## ✨ 主要功能

### 1. **Prompt 管理**
- ✅ 创建、编辑、删除多个 Prompt
- ✅ 支持单个执行或按顺序执行整个工作流
- ✅ 直观的列表视图和编辑器
- 🆕 支持引用前面步骤的执行结果

### 2. **变量系统**
- ✅ 在 Prompt 中使用 `{{变量名}}` 语法
- ✅ 动态替换变量值
- ✅ 可视化变量管理界面
- 🆕 全局变量管理（配置页面）
- 🆕 JSON 格式批量编辑变量
- 🆕 使用 `{{step1}}`, `{{step2}}` 引用前面步骤的结果

### 3. **灵活配置**
- ✅ 全局配置：应用到所有 Prompt
- ✅ 单独配置：每个 Prompt 可以自定义配置
- 🆕 每个 Prompt 可以使用独立的 API Key
- 🆕 每个 Prompt 可以使用独立的 Base URL
- ✅ 支持配置项：
  - API Key（全局 + 单独）
  - Base URL（全局 + 单独，支持自定义端点）
  - 模型选择（动态获取可用模型）
  - Temperature
  - Max Tokens

### 4. **OpenAI 集成**
- ✅ 使用官方 OpenAI JavaScript SDK
- ✅ 支持自定义 Base URL（兼容其他 OpenAI API 服务）
- ✅ 实时执行和输出显示
- 🆕 **流式输出（Streaming）** - AI 回复实时逐字显示
- 🆕 动态获取可用模型列表
- 🆕 支持混合使用多个 API 服务

### 5. **数据管理**
- ✅ 自动保存到浏览器本地存储
- ✅ 导出/导入 JSON 格式数据
- ✅ 一键重置所有数据

### 6. **移动端支持** 🆕
- 📱 完全响应式设计
- 📱 汉堡菜单控制侧边栏
- 📱 优化的触摸操作
- 📱 自适应布局（手机/平板/桌面）

## 🚀 快速开始

### 方法 1：直接打开（推荐）

1. 克隆或下载此项目
2. 使用现代浏览器直接打开 `index.html`
3. 开始使用！

### 方法 2：使用本地服务器

```bash
# 使用 Python
python -m http.server 8000

# 或使用 Node.js
npx serve

# 或使用 PHP
php -S localhost:8000
```

然后在浏览器中访问 `http://localhost:8000`

## 📖 使用指南

### 第一步：配置 API

1. 点击顶部的 **⚙️ 配置** 标签
2. 输入您的 OpenAI API Key
3. （可选）自定义 Base URL 和其他参数
4. 配置会自动保存

### 第二步：创建 Prompt

1. 点击左侧的 **➕ 添加 Prompt** 按钮
2. 输入 Prompt 名称和内容
3. 在内容中使用 `{{变量名}}` 来引用变量

### 第三步：设置变量

1. 在编辑器中展开 **🔤 变量管理** 部分
2. 点击 **➕ 添加变量** 添加新变量
3. 为每个变量设置值

### 第四步：执行工作流

**单个执行：**
- 点击 Prompt 列表中的 ▶️ 按钮
- 或在编辑器中点击 **▶️ 运行此 Prompt**

**工作流执行：**
- 点击 **🚀 运行整个工作流** 按钮
- 所有 Prompt 将按顺序执行

### 第五步：查看结果

1. 切换到 **📤 输出** 标签
2. 查看每个 Prompt 的执行结果
3. 结果会显示时间戳和状态

## 💡 使用示例

### 示例 1：内容创作工作流

**Prompt 1: 生成主题**
```
请为一篇关于{{topic}}的文章生成5个吸引人的标题
```

**Prompt 2: 撰写大纲**
```
基于主题"{{topic}}"，创建一个详细的文章大纲，包含引言、3个主要部分和结论
```

**Prompt 3: 撰写内容**
```
根据主题"{{topic}}"和以下大纲，撰写一篇800字的文章
```

**变量设置：**
- `topic`: "人工智能在教育中的应用"

### 示例 2：代码审查工作流

**Prompt 1: 代码分析**
```
分析以下{{language}}代码的潜在问题：
{{code}}
```

**Prompt 2: 优化建议**
```
为以下{{language}}代码提供性能优化建议：
{{code}}
```

**Prompt 3: 重构代码**
```
重构以下{{language}}代码，使其更加简洁和高效：
{{code}}
```

**变量设置：**
- `language`: "Python"
- `code`: "你的代码片段"

## 🔧 高级功能

### 自定义 Base URL

如果您使用的是兼容 OpenAI API 的其他服务（如 Azure OpenAI、本地部署的模型等），可以在配置中修改 Base URL：

```
默认: https://api.openai.com/v1
Azure: https://your-resource.openai.azure.com/
自定义: https://your-custom-endpoint.com/v1
```

### Prompt 独立配置

每个 Prompt 可以选择：
- **使用全局配置**：继承全局设置
- **自定义配置**：使用独立的模型、temperature 等参数

这样可以在同一个工作流中使用不同的模型或参数。

### 数据导出/导入

**导出：**
1. 进入配置页面
2. 点击 **📥 导出数据**
3. 保存 JSON 文件

**导入：**
1. 进入配置页面
2. 点击 **📤 导入数据**
3. 选择之前导出的 JSON 文件

## 🛡️ 安全说明

- API Key 存储在浏览器的 localStorage 中
- 数据不会发送到除 OpenAI API 之外的任何服务器
- 建议不要在公共计算机上使用
- 定期导出数据作为备份

## 🎨 技术栈

- **前端**: 纯 HTML + CSS + JavaScript（无框架依赖）
- **AI SDK**: OpenAI JavaScript SDK (v4.20.1)
- **存储**: LocalStorage
- **模块化**: ES6 Modules

## 📝 注意事项

1. **浏览器兼容性**: 需要支持 ES6 Modules 的现代浏览器
2. **CORS**: 使用 `dangerouslyAllowBrowser: true` 允许浏览器直接调用 API
3. **API 费用**: 每次调用都会消耗 OpenAI API 配额，请注意使用
4. **数据持久化**: 数据保存在浏览器本地，清除浏览器数据会丢失

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 🔗 相关链接

- [OpenAI API 文档](https://platform.openai.com/docs/api-reference)
- [OpenAI JavaScript SDK](https://github.com/openai/openai-node)

---

**享受使用 Prompt 工作流管理器！** 🎉

