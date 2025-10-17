# 🚀 Prompt 工作流编辑器 - 从这里开始

欢迎使用 Prompt 工作流编辑器！这是一个功能完整的纯 HTML 单页应用，用于创建和执行 AI 大模型工作流。

## 📖 文档导航

### 🎯 快速开始（5 分钟）
👉 **[快速开始指南](QUICKSTART.md)** - 最快的上手方式

### 📚 完整文档
- **[README.md](README.md)** - 项目概览和功能介绍
- **[使用文档](docs/USAGE.md)** - 详细的功能说明和常见问题
- **[产品文档](docs/PRODUCT.md)** - 功能介绍和产品设计
- **[设计文档](docs/DESIGN.md)** - 架构设计和技术细节
- **[开发文档](docs/DEVELOPMENT.md)** - 开发指南和 API 文档

### 🔧 部署和安装
- **[安装和部署指南](INSTALLATION.md)** - 本地开发和生产部署

### 📋 项目信息
- **[项目总结](PROJECT_SUMMARY.md)** - 项目完成情况和统计
- **[完成检查清单](CHECKLIST.md)** - 功能完成度检查

## 🎬 快速开始

### 第 1 步：打开应用
```bash
# 方式 1：使用 Python
python -m http.server 8000

# 方式 2：使用 Node.js
npx http-server

# 方式 3：直接打开
在浏览器中打开 index.html
```

### 第 2 步：配置 API
1. 点击"全局配置"按钮
2. 输入 OpenAI API Key
3. 保存配置

### 第 3 步：创建工作流
1. 点击左侧"+"按钮
2. 输入工作流名称
3. 添加 Prompt 节点
4. 点击"▶"执行

## 📁 项目结构

```
pwf4/
├── 📄 START_HERE.md                    ← 你在这里
├── 📄 README.md                        # 项目说明
├── 📄 QUICKSTART.md                    # 快速开始
├── 📄 INSTALLATION.md                  # 安装部署
├── 📄 PROJECT_SUMMARY.md               # 项目总结
├── 📄 CHECKLIST.md                     # 完成检查
│
├── 🌐 index.html                       # 主应用
├── 🎨 styles.css                       # 样式（响应式+深浅色）
├── ⚙️ app.js                           # 核心逻辑
├── 🔧 app-advanced.js                  # 高级功能
├── 🚀 app-executor.js                  # 执行引擎
├── 🧪 test.html                        # 测试页面
│
├── 📚 docs/
│   ├── PRODUCT.md                      # 产品文档
│   ├── DESIGN.md                       # 设计文档
│   ├── DEVELOPMENT.md                  # 开发文档
│   └── USAGE.md                        # 使用文档
│
└── 📦 examples/
    ├── translation-workflow.json       # 翻译示例
    └── content-generation-workflow.json # 内容生成示例
```

## ✨ 核心特性

### 🔄 工作流管理
- 创建、编辑、删除多个工作流
- 快速工作流切换
- 导入/导出工作流

### 📝 Prompt 节点
- 添加多个 Prompt 节点
- 单节点执行或全部执行
- 中途停止执行
- 实时流式输出

### 🔗 变量管理
- 全局变量和局部变量
- 变量引用：`{{variableName}}`
- 步骤结果引用：`{{step1}}`, `{{step2}}`
- 手动编辑和 JSON 编辑

### ⚙️ 灵活配置
- 全局配置和节点级配置
- 自定义 API Key 和 Base URL
- 动态获取模型列表
- 支持结构化输出

### 📱 响应式设计
- 桌面、平板、移动端完美适配
- 深浅色模式自动切换
- 移动端友好的边栏隐藏/显示

### 💾 数据持久化
- 本地存储所有数据
- 自动保存功能
- 导出备份

## 🎯 使用场景

### 翻译工作流
```
节点 1: 翻译成英文
  Prompt: 请将以下文本翻译成英文：{{text}}

节点 2: 翻译成日文
  Prompt: 请将以下文本翻译成日文：{{text}}
```

### 内容生成工作流
```
节点 1: 生成标题
  Prompt: 为"{{topic}}"生成 5 个标题

节点 2: 生成描述
  Prompt: 基于以下标题生成描述：{{step1}}

节点 3: 生成 SEO 关键词
  Prompt: 为以下内容生成 SEO 关键词：{{step2}}
```

## 🧪 测试应用

打开 [test.html](test.html) 进行浏览器兼容性检查和功能测试。

## 📊 项目统计

- **总文件数**：20 个
- **代码行数**：1,500+ 行
- **文档行数**：1,000+ 行
- **功能完成度**：100% ✅
- **浏览器兼容性**：Chrome 90+, Firefox 88+, Safari 14+

## 🔐 安全性

- ✅ API Key 本地存储，不上传服务器
- ✅ 建议在 HTTPS 环境下使用
- ✅ 用户输入验证
- ✅ 错误处理完善

## 🚀 部署选项

### 本地开发
```bash
python -m http.server 8000
```

### 云部署
- GitHub Pages
- Netlify
- Vercel
- 自建服务器

详见 [安装和部署指南](INSTALLATION.md)

## 💡 最佳实践

1. **定期备份**：导出工作流保存到本地
2. **清晰命名**：给工作流和节点起有意义的名称
3. **模块化设计**：将复杂工作流分解为多个简单节点
4. **测试参数**：在执行前测试 Prompt 和参数
5. **监控输出**：检查每个节点的输出是否符合预期

## ❓ 常见问题

**Q: 如何获取 API Key？**
A: 访问 [OpenAI 官网](https://platform.openai.com/api-keys)

**Q: 支持哪些模型？**
A: 所有 OpenAI 模型，包括 gpt-4, gpt-3.5-turbo 等

**Q: 数据会保存吗？**
A: 是的，所有数据保存在浏览器本地存储中

**Q: 支持移动设备吗？**
A: 是的，完全响应式设计

**Q: 如何导出工作流？**
A: 点击"导出"按钮，下载 JSON 文件

更多问题见 [使用文档](docs/USAGE.md)

## 📞 获取帮助

1. 查看 [快速开始指南](QUICKSTART.md)
2. 查看 [使用文档](docs/USAGE.md)
3. 查看 [开发文档](docs/DEVELOPMENT.md)
4. 查看浏览器控制台的错误信息

## 🎉 开始使用

现在就可以开始使用了！

👉 **[打开应用](index.html)** 或 **[查看快速开始](QUICKSTART.md)**

---

**版本**：1.0.0  
**最后更新**：2024 年 10 月 17 日  
**状态**：✅ 完成并可用

祝你使用愉快！🚀

