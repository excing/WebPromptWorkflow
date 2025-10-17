# 开发文档

## 运行
- 直接双击 `pwt5/index.html` 或通过静态服务器打开。
- 首次进入：在左侧“全局配置”设置 Base URL（可留空为默认）与 API Key。
- 点击“拉取模型”动态获取模型列表（也可手输模型名）。

## 代码结构
- 所有逻辑在 `index.html` 的 `<script type="module">` 中：
  - 状态与持久化：`state` + `localStorage`
  - 渲染：`render*` 系列函数
  - 执行：`runStep` / `runAll`（流式 + 停止）
  - 模型：`fetchModels()`
  - 模板解析：`previewPrompt()` + `makeCtx()`

## 约定
- 未设置的节点配置自动继承全局配置。
- 变量高亮以 `[缺失:var]` 标识，并在预览中着色。
- 条件表达式运行于 `with(ctx){...}`，仅可访问 `ctx` 数据。

## 扩展建议
- 导入导出校验器（JSON Schema）
- 图编辑器（拖拽连线）
- 多模型并行与重试策略
- 更细粒度断点与回放

