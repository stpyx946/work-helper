---
name: scaffold
description: 根据团队规范创建项目脚手架，支持 React/Vue/Node/Java 模板
level: project
triggers:
  - "创建项目"
  - "新建项目"
  - "项目脚手架"
  - "scaffold"
  - "init project"
agent: executor
model: sonnet
playwright: false
---

# 项目脚手架生成

根据用户选择的技术栈，从预定义模板创建完整的项目结构。

## 步骤

### Step 1: 收集需求

交互式询问：
- **项目类型**：React / Vue / Node.js API / Java Spring Boot
- **项目名称**：英文小写 + 连字符
- **TypeScript**：是否使用（默认 yes）
- **可选特性**：router, state-management, testing, docker

### Step 2: 读取模板

根据项目类型读取对应模板目录：
- React: `templates/scaffold/react-app/`
- Vue: `templates/scaffold/vue-app/`
- Node API: `templates/scaffold/node-api/`
- Java: `templates/scaffold/java-spring/`

使用 Read 工具读取模板中的文件列表和内容。

### Step 3: 生成项目结构

根据模板和用户输入，使用 Write 工具创建：
1. 项目目录结构
2. package.json / pom.xml（填入项目名称、描述）
3. tsconfig.json（如选择 TypeScript）
4. .eslintrc / .prettierrc / .editorconfig
5. .gitignore
6. README.md（项目说明 + 开发指南）

### Step 4: 生成 CI/CD 配置

创建 `.github/workflows/ci.yml`：
```yaml
name: CI
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4  # 或 setup-java
      - run: npm ci  # 或 mvn install
      - run: npm test
```

### Step 5: 输出摘要

展示创建的文件清单、项目结构树、下一步操作建议（如 `cd project && pnpm install`）。

## 输入

| 参数 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| type | 是 | - | react / vue / node / java |
| name | 是 | - | 项目名称 |
| typescript | 否 | true | 是否使用 TypeScript |
| features | 否 | [] | 可选特性列表 |

## 输出

- 完整的项目目录结构
- 配置文件
- README.md
- GitHub Actions CI 配置
