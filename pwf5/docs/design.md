# 设计文档

## 架构
- 单文件 `index.html` 内含样式与模块化脚本，零依赖。
- 状态存储：`localStorage`（键 `pw5`）。
- 数据结构：
```json
{
  "workflows":[{
    "id":"...","name":"...",
    "globals":{"baseURL":"","apiKey":"","model":"","temperature":0},
    "gvars":{},
    "steps":[{"id":"step1","name":"...","prompt":"...","edges":[{"to":"step2","when":"ctx.score>0.5"}],"cfg":{},"vars":{},"out":""}]
  }],
  "models":["gpt-4o", "gpt-4o-mini"],
  "current":0,
  "theme":"light|" 
}
```

## DAG 与条件
- `edges: [{to, when}]`，当 `when` 为空或在 `with(ctx){...}` 环境下为真，则跳转到 `to`。
- `ctx` 包含：全局变量、节点局部变量、`{ stepId: 输出 }` 映射。

## 渲染
- 三栏自适应：左工作流/全局配置；中间步骤与输出；右栏选中节点配置。
- 移动端通过 `body.show-left/show-right` 滑出栏。

## 流式
- 使用 OpenAI JS SDK `stream: true`，按增量渲染输出；`AbortController` 支持停止。

## SEO/AEO
- 语义化结构、OG/Twitter 元信息、JSON-LD（WebApplication / FAQPage）。
- 关键词覆盖：Prompt 工作流、AI 编排、LLM Pipeline、Answer Engine Optimization。

