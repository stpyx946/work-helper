/**
 * 里程碑视图生成脚本
 *
 * 使用方式：
 *   node scripts/feishu-milestone.mjs --project "3D模型站"
 *   node scripts/feishu-milestone.mjs --project "3D模型站" --milestones '[{"name":"需求冻结","date":"2026-04-10","deliverables":"PRD文档、原型图","status":"completed"}]'
 */

const args = process.argv.slice(2);
const params = {};
for (let i = 0; i < args.length; i += 2) {
  const key = args[i].replace(/^--/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  params[key] = args[i + 1];
}

const STATUS_MAP = {
  completed: { emoji: '✅', text: '已完成' },
  in_progress: { emoji: '🔄', text: '进行中' },
  pending: { emoji: '⏳', text: '待开始' },
};

const DEFAULT_MILESTONES = [
  { name: '需求冻结', date: '2026-04-10', deliverables: 'PRD文档、原型图', status: 'completed' },
  { name: '设计定稿', date: '2026-04-25', deliverables: 'UI设计稿、高保真原型', status: 'in_progress' },
  { name: '开发完成', date: '2026-05-20', deliverables: '前后端代码、接口文档', status: 'pending' },
  { name: '测试通过', date: '2026-06-05', deliverables: '测试报告、Bug修复', status: 'pending' },
  { name: '正式上线', date: '2026-06-15', deliverables: '生产环境部署、用户手册', status: 'pending' },
];

function generateMilestone(projectName, milestones) {
  const lines = [
    `# ${projectName} - 项目里程碑`,
    '',
  ];

  for (const m of milestones) {
    const { emoji, text } = STATUS_MAP[m.status] || STATUS_MAP.pending;
    lines.push(`### ${emoji} ${m.name} (${m.date})`);
    lines.push(`**交付物**：${m.deliverables}`);
    lines.push(`**状态**：${text}`);
    lines.push('');
  }

  return lines.join('\n');
}

function main() {
  const projectName = params.project || '我的项目';

  let milestones = DEFAULT_MILESTONES;
  if (params.milestones) {
    try {
      milestones = JSON.parse(params.milestones);
    } catch (e) {
      console.error('Invalid milestones JSON:', e.message);
      process.exit(1);
    }
  }

  const output = generateMilestone(projectName, milestones);
  console.log(output);
}

main();
