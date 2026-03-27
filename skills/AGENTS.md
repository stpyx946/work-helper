# Skills 全局上下文

本目录包含 work-helper 插件的所有 Skills，按功能分类：

## 目录结构

- `dev/` - 开发类 Skills（scaffold, api-design, component-dev, code-gen, test-gen, deploy）
- `arch/` - 架构类 Skills（arch-design, tech-select, adr, arch-review）
- `feishu/` - 飞书文档类 Skills（prd, tech-doc, weekly-report, meeting-notes, requirement）
- `workflow/` - 工作流类 Skills（daily-standup, sprint-plan, progress-update, retrospective, task-pilot, context-loader, follow-up, notify-config）

## Skill 规范

每个 Skill 由 `SKILL.md` 定义，使用 YAML frontmatter：

```yaml
---
name: skill-name
description: 一句话描述
level: project
triggers:
  - "触发关键词"
agent: executor
model: sonnet
playwright: false
---
```

## 模板引用

Skills 通过 Agent Read 工具读取 `templates/` 下的模板文件，Agent 理解模板结构后直接完成变量替换和内容生成。模板文件使用 `.md` 后缀，变量用 `{{variable}}` 占位。

## Playwright 调用

需要操作飞书的 Skill 通过 Bash 工具调用 `scripts/feishu-*.mjs` 脚本，脚本接受 JSON 参数，输出 JSON 结果。

## 通知集成

Skill 完成后可通过 `node scripts/notify.mjs` 发送 Webhook 通知。
