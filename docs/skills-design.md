# Work Helper - Skills 清单与实施路线图

## 目录

1. [概述](#概述)
2. [Skills 架构规范](#skills-架构规范)
3. [开发类 Skills（skills/dev/）](#开发类-skills)
4. [架构类 Skills（skills/arch/）](#架构类-skills)
5. [飞书文档类 Skills（skills/feishu/）](#飞书文档类-skills)
6. [工作流类 Skills（skills/workflow/）](#工作流类-skills)
7. [Skills 依赖关系图](#skills-依赖关系图)
8. [分阶段实施路线图](#分阶段实施路线图)
9. [模板清单](#模板清单)

---

## 概述

本项目采用 **纯 Skills + Templates** 架构（无 MCP Server），通过 Claude Code 原生 Skill 机制实现研发效能辅助。飞书操作通过 Playwright 浏览器自动化完成（feishu.cn 中国区），不依赖飞书 API，无需管理员权限。

### 技术约束

| 约束项 | 说明 |
|--------|------|
| 架构模式 | Skills + Templates，无 MCP Server |
| 飞书交互 | Playwright 浏览器自动化（feishu.cn） |
| 前端技术栈 | React / Vue |
| 后端技术栈 | Node.js / Java (Spring Boot) |
| CI/CD | GitHub Actions |
| 使用范围 | 团队共享 |
| 飞书权限 | 无 API 权限、无管理员权限 |

### Skill 规范格式

每个 Skill 由一个 `SKILL.md` 文件定义，使用 YAML frontmatter 描述元数据：

```yaml
---
name: skill-name
description: Skill 描述
level: project          # project | user
triggers:
  - "触发关键词1"
  - "触发关键词2"
agent: executor         # 推荐使用的 agent 类型
model: sonnet           # 推荐模型：haiku / sonnet / opus
playwright: false       # 是否依赖 Playwright
---
```

---

## 开发类 Skills

### 1. scaffold - 项目脚手架

```yaml
---
name: scaffold
description: 根据团队规范创建项目脚手架，支持 React/Vue/Node/Java 模板
level: project
triggers:
  - "创建项目"
  - "新建项目"
  - "项目脚手架"
  - "scaffold"
agent: executor
model: sonnet
playwright: false
---
```

**工作流步骤：**

1. **收集需求**：交互式询问项目类型（React / Vue / Node / Java Spring Boot）、项目名称、是否需要 TypeScript
2. **选择模板**：根据项目类型加载对应模板 `templates/scaffold/{type}/`
3. **生成项目结构**：创建目录结构、配置文件（package.json / pom.xml / tsconfig 等）
4. **初始化规范文件**：生成 .editorconfig、.eslintrc、.prettierrc、.gitignore
5. **配置 CI/CD**：生成 `.github/workflows/ci.yml` 基础配置
6. **输出摘要**：展示创建的文件清单和下一步操作建议

**输入：**
- `type`: 项目类型（react / vue / node / java）
- `name`: 项目名称
- `typescript`: 是否使用 TypeScript（默认 true）
- `features`: 可选特性列表（router, state-management, testing 等）

**输出：**
- 完整的项目目录结构
- 配置文件
- README.md 使用说明

**模板路径：** `templates/scaffold/react/`, `templates/scaffold/vue/`, `templates/scaffold/node/`, `templates/scaffold/java/`

---

### 2. api-design - RESTful API 设计

```yaml
---
name: api-design
description: 设计 RESTful API 并输出 OpenAPI 3.0 规范文档
level: project
triggers:
  - "设计API"
  - "API设计"
  - "接口设计"
  - "api design"
agent: architect
model: opus
playwright: false
---
```

**工作流步骤：**

1. **需求分析**：根据用户描述提取资源模型和业务操作
2. **资源建模**：定义 RESTful 资源、URI 路径、HTTP 方法映射
3. **Schema 定义**：设计请求/响应 JSON Schema（含分页、错误格式）
4. **生成 OpenAPI 规范**：输出 `openapi.yaml`，符合 OpenAPI 3.0 规范
5. **生成示例**：为每个端点生成请求/响应示例
6. **代码桩生成**（可选）：根据 OpenAPI 生成 Controller/Router 代码桩

**输入：**
- `domain`: 业务领域描述
- `resources`: 核心资源列表（可选，可从描述中提取）
- `auth`: 认证方式（JWT / Session / OAuth2）
- `target`: 目标框架（express / spring-boot / koa）

**输出：**
- `docs/api/openapi.yaml` - OpenAPI 3.0 规范文件
- `docs/api/README.md` - API 概览文档
- 可选：Controller/Router 代码桩

**模板路径：** `templates/api/openapi.yaml.hbs`, `templates/api/controller.hbs`

---

### 3. component-dev - 前端组件开发

```yaml
---
name: component-dev
description: 辅助前端组件开发，生成组件代码、样式、测试和文档
level: project
triggers:
  - "创建组件"
  - "新建组件"
  - "组件开发"
  - "component"
agent: executor
model: sonnet
playwright: false
---
```

**工作流步骤：**

1. **确定组件信息**：名称、类型（展示型 / 容器型 / 表单型）、框架（React / Vue）
2. **生成组件代码**：基于模板生成组件主文件（.tsx / .vue）
3. **生成样式文件**：CSS Modules / SCSS / Styled Components
4. **生成测试文件**：单元测试（Jest / Vitest）
5. **生成 Story 文件**（可选）：Storybook story
6. **更新索引**：自动更新 index.ts 导出

**输入：**
- `name`: 组件名称（PascalCase）
- `framework`: react / vue
- `type`: display / container / form
- `props`: 组件 Props 描述（可选）
- `storybook`: 是否生成 Storybook story（默认 false）

**输出：**
- 组件主文件（.tsx / .vue）
- 样式文件
- 测试文件
- 可选 Storybook story

**模板路径：** `templates/component/react/`, `templates/component/vue/`

---

### 4. code-gen - 样板代码生成

```yaml
---
name: code-gen
description: 根据项目规范和约定生成样板代码（CRUD、Service、Repository 等）
level: project
triggers:
  - "生成代码"
  - "代码生成"
  - "code gen"
  - "生成CRUD"
agent: executor
model: sonnet
playwright: false
---
```

**工作流步骤：**

1. **分析项目结构**：扫描项目确定技术栈、代码规范、目录结构
2. **确定生成目标**：CRUD / Service / Repository / DTO / Controller
3. **收集实体信息**：实体名称、字段定义、关联关系
4. **代码生成**：基于模板和项目规范生成代码文件
5. **代码检查**：确保生成代码符合项目 lint 规则
6. **汇总输出**：展示生成的文件列表和关键代码片段

**输入：**
- `entity`: 实体名称
- `fields`: 字段定义列表（name, type, required, description）
- `operations`: 需要的操作（crud / read-only / custom）
- `target`: 目标层（controller / service / repository / all）

**输出：**
- 对应层的代码文件
- DTO / VO 类型定义
- 数据库迁移文件（可选）

**模板路径：** `templates/codegen/node/`, `templates/codegen/java/`

---

### 5. test-gen - 测试用例生成

```yaml
---
name: test-gen
description: 分析现有代码自动生成单元测试、集成测试用例
level: project
triggers:
  - "生成测试"
  - "写测试"
  - "test gen"
  - "添加测试"
agent: test-engineer
model: sonnet
playwright: false
---
```

**工作流步骤：**

1. **分析目标代码**：读取目标文件，分析函数签名、分支逻辑、依赖关系
2. **识别测试场景**：正常路径、边界条件、异常情况、Mock 需求
3. **生成测试代码**：基于测试框架（Jest / Vitest / JUnit）生成测试文件
4. **生成 Mock/Fixture**：为外部依赖生成 Mock，为测试数据生成 Fixture
5. **运行验证**：执行生成的测试确保可运行
6. **覆盖率报告**：输出覆盖率预估

**输入：**
- `target`: 目标文件路径或目录
- `framework`: jest / vitest / junit（自动检测）
- `type`: unit / integration / both
- `coverage`: 目标覆盖率（默认 80%）

**输出：**
- 测试文件（`*.test.ts` / `*.spec.ts` / `*Test.java`）
- Mock 文件
- Fixture 数据文件

**模板路径：** `templates/test/jest/`, `templates/test/vitest/`, `templates/test/junit/`

---

### 6. deploy - CI/CD 配置生成

```yaml
---
name: deploy
description: 生成 GitHub Actions CI/CD 工作流配置
level: project
triggers:
  - "配置CI"
  - "配置部署"
  - "deploy"
  - "CI/CD"
  - "github actions"
agent: executor
model: sonnet
playwright: false
---
```

**工作流步骤：**

1. **分析项目**：检测项目类型、包管理器、构建工具、测试框架
2. **选择流水线模板**：CI（lint + test + build）/ CD（deploy）/ 完整流水线
3. **配置环境变量**：提示需要配置的 GitHub Secrets
4. **生成工作流文件**：输出 `.github/workflows/*.yml`
5. **生成辅助脚本**：Dockerfile（可选）、部署脚本
6. **输出配置说明**：GitHub Secrets 配置指南

**输入：**
- `type`: ci / cd / full
- `platform`: 部署平台（docker / k8s / cloud-run / vercel / 自定义）
- `branches`: 触发分支配置
- `environments`: 环境列表（dev / staging / production）

**输出：**
- `.github/workflows/ci.yml`
- `.github/workflows/cd.yml`（如需）
- `Dockerfile`（如需）
- 配置说明文档

**模板路径：** `templates/deploy/github-actions/`, `templates/deploy/docker/`

---

## 架构类 Skills

### 7. arch-design - 架构设计文档

```yaml
---
name: arch-design
description: 生成架构设计文档，使用 C4 模型 + Mermaid 图
level: project
triggers:
  - "架构设计"
  - "系统设计"
  - "arch design"
agent: architect
model: opus
playwright: false
---
```

**工作流步骤：**

1. **需求梳理**：明确系统范围、关键质量属性、约束条件
2. **C4 Context 图**：绘制系统上下文图（Mermaid）
3. **C4 Container 图**：绘制容器级架构图
4. **C4 Component 图**：绘制核心模块组件图
5. **关键决策记录**：记录架构决策（ADR 格式）
6. **输出文档**：生成完整的架构设计 Markdown 文档

**输入：**
- `system`: 系统名称
- `description`: 系统描述和目标
- `requirements`: 功能/非功能需求列表
- `constraints`: 技术约束

**输出：**
- `docs/architecture/system-design.md` - 架构设计文档
- 内嵌 Mermaid C4 模型图
- 架构决策记录

**模板路径：** `templates/arch/design.md.hbs`, `templates/arch/c4-diagram.hbs`

---

### 8. tech-select - 技术选型报告

```yaml
---
name: tech-select
description: 生成技术选型分析报告，多维度对比候选方案
level: project
triggers:
  - "技术选型"
  - "tech selection"
  - "方案对比"
agent: architect
model: opus
playwright: false
---
```

**工作流步骤：**

1. **明确选型维度**：功能满足度、性能、社区活跃度、学习曲线、维护成本、许可证
2. **收集候选方案**：列出候选技术/框架
3. **多维度评估**：逐维度打分（1-5）并说明理由
4. **对比矩阵**：生成对比表格
5. **推荐结论**：给出推荐方案及理由
6. **风险提示**：列出选型风险和缓解策略

**输入：**
- `category`: 选型类别（框架 / 数据库 / 中间件 / 工具等）
- `candidates`: 候选方案列表
- `criteria`: 评估维度和权重（可选）
- `context`: 项目上下文和约束

**输出：**
- `docs/tech-selection/{category}-report.md` - 技术选型报告

**模板路径：** `templates/arch/tech-selection.md.hbs`

---

### 9. adr - 架构决策记录

```yaml
---
name: adr
description: 创建和管理架构决策记录（Architecture Decision Records）
level: project
triggers:
  - "架构决策"
  - "ADR"
  - "决策记录"
agent: architect
model: sonnet
playwright: false
---
```

**工作流步骤：**

1. **确定决策主题**：标题、状态（proposed / accepted / deprecated / superseded）
2. **描述上下文**：决策背景和驱动因素
3. **列出候选方案**：可选方案及优劣分析
4. **记录决策**：选定方案及理由
5. **影响分析**：决策带来的影响和后果
6. **编号归档**：自动编号，存入 `docs/adr/` 目录

**输入：**
- `title`: 决策标题
- `context`: 决策背景
- `options`: 候选方案列表（可选）
- `action`: create / list / update / supersede

**输出：**
- `docs/adr/NNNN-{title}.md` - ADR 文档（自动编号）

**模板路径：** `templates/arch/adr.md.hbs`

---

### 10. arch-review - 架构评审清单

```yaml
---
name: arch-review
description: 生成架构评审清单，系统性检查架构质量
level: project
triggers:
  - "架构评审"
  - "架构检查"
  - "arch review"
agent: code-reviewer
model: opus
playwright: false
---
```

**工作流步骤：**

1. **读取架构文档**：加载现有架构设计文档
2. **分析代码结构**：扫描项目目录结构和依赖关系
3. **逐项检查**：按评审维度逐项检查
   - 职责分离、模块边界
   - 可扩展性、可测试性
   - 安全性、性能
   - 错误处理、可观测性
4. **生成评审报告**：输出评审结果、问题列表、改进建议
5. **优先级排序**：按严重程度排序改进建议

**输入：**
- `scope`: 评审范围（full / module:{name}）
- `focus`: 重点关注领域（security / performance / scalability / all）

**输出：**
- `docs/reviews/arch-review-{date}.md` - 评审报告

**模板路径：** `templates/arch/review-checklist.md.hbs`

---

## 飞书文档类 Skills

> 飞书类 Skills 采用双模式设计：
> - **本地模式**（默认）：生成 Markdown 文件到本地
> - **发布模式**（可选）：通过 Playwright 自动化发布到飞书文档

### 11. prd - PRD 编写

```yaml
---
name: prd
description: 编写产品需求文档（PRD），支持本地 Markdown 生成 + 可选 Playwright 自动发布到飞书
level: project
triggers:
  - "写PRD"
  - "产品需求"
  - "需求文档"
  - "prd"
agent: analyst
model: opus
playwright: true  # 可选，发布到飞书时需要
---
```

**工作流步骤：**

1. **需求收集**：交互式收集产品背景、目标用户、核心场景
2. **需求结构化**：按 PRD 模板组织内容
   - 背景与目标
   - 用户画像
   - 功能需求（按优先级 P0/P1/P2）
   - 非功能需求
   - 交互流程（Mermaid 流程图）
   - 数据指标
   - 排期建议
3. **生成文档**：输出 Markdown 格式 PRD
4. **评审建议**：自动检查 PRD 完整性，提出补充建议
5. **发布到飞书**（可选）：通过 Playwright 自动化操作
   - 打开飞书文档编辑器
   - 粘贴 Markdown 内容
   - 设置标题和目录
   - 分享链接

**输入：**
- `title`: PRD 标题
- `background`: 产品背景描述
- `goals`: 产品目标
- `publish`: 是否发布到飞书（默认 false）
- `feishu_space`: 飞书知识库空间（发布时需要）

**输出：**
- `docs/prd/{title}.md` - 本地 PRD 文档
- 飞书文档链接（如已发布）

**模板路径：** `templates/feishu/prd.md.hbs`

---

### 12. tech-doc - 技术设计文档

```yaml
---
name: tech-doc
description: 编写技术设计文档，支持本地生成 + 可选发布到飞书
level: project
triggers:
  - "技术文档"
  - "技术设计"
  - "技术方案"
  - "tech doc"
agent: architect
model: opus
playwright: true  # 可选
---
```

**工作流步骤：**

1. **关联 PRD**：引用对应的 PRD 文档
2. **方案设计**：
   - 整体架构方案
   - 数据模型设计（ER 图 / Mermaid）
   - 接口设计（关键 API 列表）
   - 时序图（核心流程 Mermaid 时序图）
3. **技术细节**：
   - 技术选型说明
   - 兼容性方案
   - 性能方案
   - 安全方案
4. **实施计划**：任务拆解、依赖关系、里程碑
5. **风险评估**：技术风险及应对措施
6. **发布到飞书**（可选）：Playwright 自动化发布

**输入：**
- `title`: 文档标题
- `prd_ref`: 关联 PRD 路径（可选）
- `scope`: 设计范围描述
- `publish`: 是否发布到飞书（默认 false）

**输出：**
- `docs/tech/{title}.md` - 本地技术设计文档
- 飞书文档链接（如已发布）

**模板路径：** `templates/feishu/tech-doc.md.hbs`

---

### 13. weekly-report - 周报/月报

```yaml
---
name: weekly-report
description: 从 git log 自动汇总生成周报/月报，支持发布到飞书
level: project
triggers:
  - "写周报"
  - "周报"
  - "月报"
  - "weekly report"
agent: writer
model: haiku
playwright: true  # 可选
---
```

**工作流步骤：**

1. **收集 Git 数据**：
   - 读取指定时间范围的 git log
   - 统计 commit 数量、变更文件数、代码行数变化
   - 按功能模块分类提交记录
2. **补充信息**：交互式询问额外工作内容（会议、协调、学习等）
3. **生成报告**：
   - 本周完成工作（从 git log 自动提取）
   - 关键成果和数据
   - 遇到的问题和解决方案
   - 下周计划
4. **格式化输出**：按团队周报模板格式化
5. **发布到飞书**（可选）：Playwright 自动化发布

**输入：**
- `type`: weekly / monthly
- `period`: 时间范围（默认本周 / 本月）
- `repos`: Git 仓库路径列表（默认当前仓库）
- `extras`: 额外工作内容
- `publish`: 是否发布到飞书（默认 false）

**输出：**
- `docs/reports/weekly-{date}.md` 或 `monthly-{date}.md`
- 飞书文档链接（如已发布）

**模板路径：** `templates/feishu/weekly-report.md.hbs`, `templates/feishu/monthly-report.md.hbs`

---

### 14. meeting-notes - 会议纪要

```yaml
---
name: meeting-notes
description: 结构化记录会议纪要，支持发布到飞书
level: project
triggers:
  - "会议纪要"
  - "记录会议"
  - "meeting notes"
agent: writer
model: haiku
playwright: true  # 可选
---
```

**工作流步骤：**

1. **基本信息**：会议主题、时间、参与者、会议类型
2. **内容记录**：
   - 议题列表
   - 讨论要点
   - 决策事项
   - 待办事项（who / what / when）
3. **格式化**：按会议纪要模板生成结构化文档
4. **生成待办跟踪表**：提取 Action Items 生成跟踪清单
5. **发布到飞书**（可选）：Playwright 自动化发布

**输入：**
- `topic`: 会议主题
- `type`: standup / review / planning / general
- `attendees`: 参与者列表
- `content`: 会议内容（可以是非结构化文本）
- `publish`: 是否发布到飞书（默认 false）

**输出：**
- `docs/meetings/{date}-{topic}.md` - 会议纪要
- 待办事项清单

**模板路径：** `templates/feishu/meeting-notes.md.hbs`

---

### 15. requirement - 需求梳理与跟进

```yaml
---
name: requirement
description: 需求梳理、拆解和跟进管理
level: project
triggers:
  - "需求梳理"
  - "需求拆解"
  - "拆解需求"
  - "requirement"
agent: analyst
model: opus
playwright: true  # 可选
---
```

**工作流步骤：**

1. **需求收集**：原始需求描述、来源、优先级
2. **需求分析**：
   - 用户故事拆解（Epic -> Story -> Task）
   - 验收标准定义（Given-When-Then）
   - 依赖关系识别
3. **优先级排序**：使用 MoSCoW 或加权评分法
4. **工作量估算**：按 Story Points 或人天估算
5. **生成需求卡片**：为每个 Story 生成标准化需求卡片
6. **发布到飞书**（可选）：Playwright 自动化创建飞书文档

**输入：**
- `source`: 原始需求描述
- `epic`: 所属 Epic 名称
- `priority_method`: moscow / weighted（默认 moscow）
- `publish`: 是否发布到飞书（默认 false）

**输出：**
- `docs/requirements/{epic}/` - 需求文档目录
  - `overview.md` - 需求概览
  - `stories/` - User Story 文件
- 飞书文档链接（如已发布）

**模板路径：** `templates/feishu/requirement.md.hbs`, `templates/feishu/user-story.md.hbs`

---

## 工作流类 Skills

### 16. daily-standup - 每日站会

```yaml
---
name: daily-standup
description: 自动准备每日站会内容（昨日完成、今日计划、阻塞项）
level: project
triggers:
  - "站会"
  - "standup"
  - "每日站会"
  - "daily"
agent: writer
model: haiku
playwright: false
---
```

**工作流步骤：**

1. **收集昨日工作**：
   - 从 git log 提取昨日提交记录
   - 从本地任务文件读取已完成任务
2. **整理今日计划**：
   - 从任务清单读取待办事项
   - 交互式确认/调整今日计划
3. **识别阻塞项**：交互式询问是否有阻塞/风险
4. **格式化输出**：按站会三段式格式生成内容
5. **保存记录**：归档到 `docs/standup/` 目录

**输入：**
- `repo`: Git 仓库路径（默认当前目录）
- `author`: Git 作者过滤（默认当前用户）
- `tasks_file`: 任务文件路径（可选）

**输出：**
- 终端输出站会内容
- `docs/standup/{date}.md` - 站会记录归档

**模板路径：** `templates/workflow/standup.md.hbs`

---

### 17. sprint-plan - 迭代规划

```yaml
---
name: sprint-plan
description: 辅助迭代规划，进行任务分配和排期
level: project
triggers:
  - "迭代规划"
  - "sprint计划"
  - "sprint plan"
  - "排期"
agent: planner
model: opus
playwright: false
---
```

**工作流步骤：**

1. **收集需求池**：从需求文档中加载待排期需求
2. **评估工作量**：辅助进行 Story Point 评估
3. **团队容量计算**：确认团队成员和可用人天
4. **任务分配**：根据技能匹配和负载均衡建议分配方案
5. **生成迭代计划**：
   - Sprint 目标
   - 任务列表（含分配、估点、优先级）
   - 里程碑和交付时间点
   - 风险清单
6. **生成甘特图**：使用 Mermaid 甘特图可视化排期

**输入：**
- `sprint_name`: 迭代名称（如 Sprint 23）
- `duration`: 迭代周期（默认 2 周）
- `team`: 团队成员列表及可用天数
- `backlog`: 需求池路径或需求列表

**输出：**
- `docs/sprints/{sprint_name}.md` - 迭代计划文档
- Mermaid 甘特图

**模板路径：** `templates/workflow/sprint-plan.md.hbs`

---

### 18. progress-update - 项目进度更新

```yaml
---
name: progress-update
description: 生成项目进度报告，汇总各模块完成情况
level: project
triggers:
  - "项目进度"
  - "进度更新"
  - "progress"
agent: writer
model: haiku
playwright: false
---
```

**工作流步骤：**

1. **收集数据**：
   - Git 提交统计
   - 任务完成率（从 Sprint 计划中读取）
   - CI/CD 构建状态
2. **分析进度**：
   - 各模块完成百分比
   - 里程碑达成情况
   - 燃尽图数据（如有）
3. **风险预警**：
   - 延期风险识别
   - 资源瓶颈提示
4. **生成报告**：进度总览 + 详细数据 + 风险项 + 下一步行动

**输入：**
- `sprint_ref`: 关联的 Sprint 计划路径
- `period`: 统计时间范围
- `modules`: 关注的模块列表（可选）

**输出：**
- `docs/progress/{date}-update.md` - 进度报告
- 进度数据摘要（终端输出）

**模板路径：** `templates/workflow/progress.md.hbs`

---

### 19. retrospective - 复盘总结

```yaml
---
name: retrospective
description: 辅助迭代复盘，生成复盘报告
level: project
triggers:
  - "复盘"
  - "retro"
  - "retrospective"
  - "迭代总结"
agent: analyst
model: sonnet
playwright: false
---
```

**工作流步骤：**

1. **数据回顾**：
   - Sprint 目标达成率
   - 计划 vs 实际完成对比
   - 关键指标（提交频率、Bug 数量、构建成功率）
2. **团队反馈收集**：交互式收集
   - What went well（做得好的）
   - What didn't go well（待改进的）
   - Action items（改进措施）
3. **根因分析**：对主要问题进行 5-Why 分析
4. **改进计划**：生成可执行的改进 Action Items
5. **归档**：生成复盘报告并归档

**输入：**
- `sprint_ref`: 关联的 Sprint 计划路径
- `feedback`: 团队反馈内容（可选，可交互式收集）

**输出：**
- `docs/retro/{sprint_name}-retro.md` - 复盘报告

**模板路径：** `templates/workflow/retrospective.md.hbs`

---

## Skills 依赖关系图

```mermaid
graph TB
    subgraph "开发流程"
        scaffold --> component-dev
        scaffold --> code-gen
        api-design --> code-gen
        code-gen --> test-gen
        test-gen --> deploy
    end

    subgraph "架构流程"
        tech-select --> arch-design
        arch-design --> adr
        arch-design --> arch-review
    end

    subgraph "需求到交付"
        requirement --> prd
        prd --> tech-doc
        tech-doc --> sprint-plan
        sprint-plan --> daily-standup
        daily-standup --> progress-update
        progress-update --> retrospective
    end

    subgraph "飞书发布"
        prd -.->|Playwright| feishu-publish
        tech-doc -.->|Playwright| feishu-publish
        weekly-report -.->|Playwright| feishu-publish
        meeting-notes -.->|Playwright| feishu-publish
        requirement -.->|Playwright| feishu-publish
    end

    prd --> api-design
    tech-doc --> arch-design
    sprint-plan --> scaffold
```

---

## 分阶段实施路线图

### Phase 1 - MVP（第 1 周）：纯本地 Skills，验证框架

**目标：** 搭建 Skill 框架基础设施，实现核心本地 Skills，验证可用性。

**基础设施：**
- [ ] Skill 框架搭建：SKILL.md 解析、触发词匹配、模板引擎集成
- [ ] 模板引擎选型与集成（推荐 Handlebars）
- [ ] 基础目录结构创建

**实现的 Skills（8 个，不含 Playwright）：**

| 优先级 | Skill | 理由 |
|--------|-------|------|
| P0 | `scaffold` | 项目起步必需，验证模板系统 |
| P0 | `code-gen` | 日常高频使用，验证代码生成能力 |
| P0 | `test-gen` | 日常高频使用，提升测试覆盖率 |
| P0 | `api-design` | 接口设计是开发起点 |
| P1 | `component-dev` | 前端开发高频操作 |
| P1 | `arch-design` | 架构文档标准化 |
| P1 | `adr` | 决策记录轻量且独立 |
| P1 | `daily-standup` | 每日使用，验证 git log 集成 |

**交付物：**
- `skills/dev/` 目录下 5 个可用 Skill
- `skills/arch/` 目录下 2 个可用 Skill
- `skills/workflow/` 目录下 1 个可用 Skill
- 对应的 Handlebars 模板文件
- 基础使用文档

**验收标准：**
- 每个 Skill 可通过触发词正确调用
- 模板渲染输出符合预期格式
- 生成的代码可通过 lint 检查

---

### Phase 2 - 飞书集成（第 2-3 周）：Playwright 自动化

**目标：** 实现 Playwright 飞书自动化基础能力，完成飞书文档类 Skills。

**第 2 周 - Playwright 基础 + 核心飞书 Skills：**

| 任务 | 说明 |
|------|------|
| Playwright 基础设施 | 浏览器启动/关闭、Cookie 持久化、登录态管理 |
| 飞书页面适配 | feishu.cn 页面元素选择器、常用操作封装 |
| `prd` Skill（含发布） | PRD 生成 + Playwright 发布到飞书文档 |
| `tech-doc` Skill（含发布） | 技术文档生成 + 飞书发布 |
| `deploy` Skill | GitHub Actions 配置生成 |

**第 3 周 - 剩余飞书 Skills + 完善：**

| 任务 | 说明 |
|------|------|
| `weekly-report` Skill | 周报生成 + 飞书发布 |
| `meeting-notes` Skill | 会议纪要 + 飞书发布 |
| `requirement` Skill | 需求梳理 + 飞书发布 |
| `tech-select` Skill | 技术选型报告 |
| `arch-review` Skill | 架构评审清单 |
| Playwright 稳定性优化 | 重试机制、错误恢复、超时处理 |

**交付物：**
- Playwright 飞书自动化基础库（`lib/playwright/feishu/`）
- `skills/feishu/` 目录下 5 个可用 Skill（均支持双模式）
- 剩余 `skills/dev/` 和 `skills/arch/` Skills
- Playwright 登录态管理方案
- 飞书自动化操作手册

**验收标准：**
- Playwright 可稳定登录飞书并保持会话
- 文档可正确发布到飞书指定知识库
- Markdown 内容在飞书中格式正确（标题、列表、代码块、表格）
- 发布失败时有明确错误提示和回退机制

---

### Phase 3 - 完善（第 4 周+）：工作流串联 + 高级功能

**目标：** 实现工作流串联、高级功能、团队协作能力。

**第 4 周 - 工作流 Skills + 串联：**

| 任务 | 说明 |
|------|------|
| `sprint-plan` Skill | 迭代规划 |
| `progress-update` Skill | 进度报告 |
| `retrospective` Skill | 复盘总结 |
| 工作流编排 | Skills 之间的数据传递和串联（如 requirement -> prd -> tech-doc） |
| 项目上下文管理 | 跨 Skill 共享项目配置和上下文信息 |

**第 5 周+ - 高级功能：**

| 任务 | 说明 |
|------|------|
| 团队配置管理 | 团队成员、项目配置的集中管理 |
| 模板定制化 | 支持团队自定义模板覆盖默认模板 |
| 飞书增强 | 飞书表格操作、多维表格联动 |
| 历史数据分析 | 基于 git 和文档历史的趋势分析 |
| 批量操作 | 批量生成测试、批量更新文档等 |

**交付物：**
- `skills/workflow/` 目录下全部 4 个 Skill
- 工作流编排引擎
- 团队配置管理方案
- 完整用户文档
- 团队使用培训材料

**验收标准：**
- 完整的 "需求 -> 设计 -> 开发 -> 测试 -> 部署" 工作流可串联执行
- 团队成员可独立使用所有 Skills
- Playwright 飞书自动化稳定率 > 95%

---

## 模板清单

所有模板存放在 `templates/` 目录下，使用 Handlebars（.hbs）格式：

```
templates/
├── scaffold/
│   ├── react/              # React 项目脚手架模板
│   │   ├── package.json.hbs
│   │   ├── tsconfig.json.hbs
│   │   ├── vite.config.ts.hbs
│   │   └── src/
│   ├── vue/                # Vue 项目脚手架模板
│   │   ├── package.json.hbs
│   │   ├── tsconfig.json.hbs
│   │   ├── vite.config.ts.hbs
│   │   └── src/
│   ├── node/               # Node.js 项目脚手架模板
│   │   ├── package.json.hbs
│   │   ├── tsconfig.json.hbs
│   │   └── src/
│   └── java/               # Java Spring Boot 项目脚手架模板
│       ├── pom.xml.hbs
│       ├── application.yml.hbs
│       └── src/
├── api/
│   ├── openapi.yaml.hbs    # OpenAPI 3.0 规范模板
│   ├── controller.hbs      # Controller 代码桩模板
│   └── router.hbs          # Router 代码桩模板
├── component/
│   ├── react/
│   │   ├── component.tsx.hbs
│   │   ├── component.test.tsx.hbs
│   │   ├── component.module.scss.hbs
│   │   └── component.stories.tsx.hbs
│   └── vue/
│       ├── component.vue.hbs
│       ├── component.test.ts.hbs
│       └── component.stories.ts.hbs
├── codegen/
│   ├── node/
│   │   ├── controller.hbs
│   │   ├── service.hbs
│   │   ├── repository.hbs
│   │   ├── dto.hbs
│   │   └── migration.hbs
│   └── java/
│       ├── Controller.java.hbs
│       ├── Service.java.hbs
│       ├── Repository.java.hbs
│       ├── Entity.java.hbs
│       └── DTO.java.hbs
├── test/
│   ├── jest/
│   │   ├── unit.test.hbs
│   │   └── integration.test.hbs
│   ├── vitest/
│   │   ├── unit.test.hbs
│   │   └── integration.test.hbs
│   └── junit/
│       ├── UnitTest.java.hbs
│       └── IntegrationTest.java.hbs
├── deploy/
│   ├── github-actions/
│   │   ├── ci.yml.hbs
│   │   ├── cd.yml.hbs
│   │   └── release.yml.hbs
│   └── docker/
│       ├── Dockerfile.node.hbs
│       ├── Dockerfile.java.hbs
│       └── docker-compose.yml.hbs
├── arch/
│   ├── design.md.hbs       # 架构设计文档模板
│   ├── tech-selection.md.hbs # 技术选型报告模板
│   ├── adr.md.hbs          # ADR 模板
│   ├── review-checklist.md.hbs # 架构评审清单模板
│   └── c4-diagram.hbs      # C4 模型 Mermaid 模板
├── feishu/
│   ├── prd.md.hbs          # PRD 模板
│   ├── tech-doc.md.hbs     # 技术设计文档模板
│   ├── weekly-report.md.hbs # 周报模板
│   ├── monthly-report.md.hbs # 月报模板
│   ├── meeting-notes.md.hbs # 会议纪要模板
│   ├── requirement.md.hbs  # 需求概览模板
│   └── user-story.md.hbs   # User Story 模板
└── workflow/
    ├── standup.md.hbs       # 站会内容模板
    ├── sprint-plan.md.hbs   # 迭代计划模板
    ├── progress.md.hbs      # 进度报告模板
    └── retrospective.md.hbs # 复盘报告模板
```

---

## 附录：Skills 总览表

| # | 分类 | Skill 名称 | Agent | Model | Playwright | Phase |
|---|------|-----------|-------|-------|------------|-------|
| 1 | dev | scaffold | executor | sonnet | No | 1 |
| 2 | dev | api-design | architect | opus | No | 1 |
| 3 | dev | component-dev | executor | sonnet | No | 1 |
| 4 | dev | code-gen | executor | sonnet | No | 1 |
| 5 | dev | test-gen | test-engineer | sonnet | No | 1 |
| 6 | dev | deploy | executor | sonnet | No | 2 |
| 7 | arch | arch-design | architect | opus | No | 1 |
| 8 | arch | tech-select | architect | opus | No | 3 |
| 9 | arch | adr | architect | sonnet | No | 1 |
| 10 | arch | arch-review | code-reviewer | opus | No | 3 |
| 11 | feishu | prd | analyst | opus | Optional | 2 |
| 12 | feishu | tech-doc | architect | opus | Optional | 2 |
| 13 | feishu | weekly-report | writer | haiku | Optional | 3 |
| 14 | feishu | meeting-notes | writer | haiku | Optional | 3 |
| 15 | feishu | requirement | analyst | opus | Optional | 2 |
| 16 | workflow | daily-standup | writer | haiku | No | 1 |
| 17 | workflow | sprint-plan | planner | opus | No | 3 |
| 18 | workflow | progress-update | writer | haiku | No | 3 |
| 19 | workflow | retrospective | analyst | sonnet | No | 3 |

**总计：19 个 Skills**
- Phase 1（第 1 周）：8 个纯本地 Skills
- Phase 2（第 2-3 周）：5 个 Skills（含 Playwright 飞书集成）
- Phase 3（第 4 周+）：6 个 Skills + 工作流串联
