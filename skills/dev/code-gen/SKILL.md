---
name: code-gen
description: 根据项目规范和上下文生成符合团队风格的代码
level: project
triggers:
  - "代码生成"
  - "生成代码"
  - "code gen"
  - "codegen"
  - "生成模块"
agent: executor
model: sonnet
playwright: false
---

# 代码生成

根据已有项目代码风格和架构模式，生成 CRUD、Service、Controller、Repository、DTO 等样板代码。

## 步骤

### Step 1: 分析项目上下文

使用 Read/Glob 工具扫描当前项目：
- 识别技术栈（React/Vue/Node/Java）
- 识别代码风格（命名规范、目录结构、导入风格）
- 识别已有的模式（如 Controller-Service-Repository 分层）

### Step 2: 收集需求

交互式询问：
- **生成类型**：
  - 前端：React 组件 / Vue 组件 / Hook / Store / Page
  - 后端：Controller / Service / Repository / DTO / Middleware
  - 全栈：CRUD 模块（前后端联动）
- **实体/模块名称**：如 User, Product, Order
- **字段定义**：如 `name:string, age:number, email:string`
- **额外选项**：是否生成测试、是否生成接口文档

### Step 3: 读取代码模板

根据生成类型读取参考模板：
- `templates/code/react-component.md`
- `templates/code/vue-component.md`
- `templates/code/api-controller.md`
- `templates/code/unit-test.md`

Agent 读取模板后理解结构，结合项目上下文生成符合规范的代码。

### Step 4: 生成代码

使用 Write 工具创建代码文件，确保：
- 遵循项目已有的代码风格
- 导入路径正确
- 类型定义完整（TypeScript）
- 错误处理符合项目规范

### Step 5: 可选 - 生成测试

如用户选择生成测试，额外创建：
- 单元测试文件（与源文件同目录或 `__tests__/` 下）
- Mock 数据
- 基本的 happy path + edge case 测试用例

### Step 6: 输出摘要

展示生成的文件列表、关键代码片段预览、集成建议。

## 输入

| 参数 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| type | 是 | - | component / controller / service / crud |
| name | 是 | - | 实体/模块名称 |
| fields | 否 | - | 字段定义（name:type 格式） |
| withTest | 否 | true | 是否生成测试 |

## 输出

- 源代码文件
- 类型定义文件（如 types.ts）
- 测试文件（可选）
