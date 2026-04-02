# Work-Helper 项目指令

> **注意**: 飞书自动化能力已集成到 sp-governance 插件，本项目保持独立可用。
> 本项目中的飞书相关代码（scripts/feishu-*.mjs、playwright/、skills/feishu/）持续维护，可与 sp-governance 能力共存互补。
> 集成日期: 2026-04-01


本项目是一个 Claude Code 本地插件，通过 Skills + Templates + Playwright 自动化日常工作。

## 架构

- **Skills**（skills/）：SKILL.md 工作流编排，通过触发词匹配激活
- **Templates**（templates/）：Markdown 模板，Agent 直接渲染（无模板引擎）
- **Playwright**（playwright/ + scripts/）：浏览器自动化操作飞书
- **Config**（config/）：对话式配置

## 硬约束

- 不使用飞书官方开放平台 API（无管理员权限）
- 不使用 MCP Server
- 飞书操作通过 Playwright 浏览器自动化（feishu.cn 中国区企业版）
- 浏览器上下文请求（复用 Cookie）属于"模拟用户操作"，允许使用

## 技术栈

- 运行时：Node.js >= 20
- 浏览器自动化：Playwright
- Markdown->HTML：marked
- HTML->Markdown：turndown
- 模板渲染：Agent 直接渲染（读取 .md 模板 + 变量替换）

## 飞书 Skills 双模式

- **本地模式**（默认）：生成 Markdown 到 output/
- **自动模式**（需 Playwright）：自动创建飞书文档并粘贴内容

## 通知

所有 Skill 执行结果可通过 Webhook 推送（飞书群机器人）：
```bash
node scripts/notify.mjs --event skill_completed --data '{"skill":"xxx"}'
```

## 文件约定

- Skill 定义：skills/{category}/{name}/SKILL.md
- 模板文件：templates/{category}/{name}.md（Agent 渲染，不用 Handlebars）
- Playwright 脚本：scripts/feishu-*.mjs（JSON stdin/stdout 接口）
- 配置：config/work-helper.json（敏感，已 gitignore）
