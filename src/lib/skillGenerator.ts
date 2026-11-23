import { findTech } from '@/data/techCatalog'
import { getCareer } from '@/data/careers'
import type { Proficiency, SelectedTech, SkillLine } from '@/types/resume'

/** 熟练度 -> 开头动词。技术岗简历建议慎用「精通」，UI 里也会给出提示。 */
const LEVEL_VERB: Record<Proficiency, string> = {
  了解: '了解',
  熟悉: '熟悉',
  掌握: '掌握',
  精通: '精通'
}

/** 分类排序：语言基础 -> 计算机基础 -> 方向框架 -> 数据/中间件 -> 工程化 -> 专业领域 -> 通用 */
const CATEGORY_ORDER: Record<string, number> = {
  language: 0,
  cs: 1,
  frontend: 2,
  backend: 2,
  database: 3,
  middleware: 4,
  devops: 5,
  ai: 6,
  security: 6,
  product: 7,
  design: 7,
  business: 7,
  finance: 7,
  legal: 7,
  medical: 7,
  education: 7,
  research: 7,
  media: 7,
  org: 8,
  soft: 9
}

export interface ComboRule {
  id: string
  /** 限定岗位，留空表示通用 */
  careers?: string[]
  /** 需要同时命中的技术栈名称（支持别名） */
  requires: string[]
  /** 生成句子，可读取各技术栈的熟练度 */
  line: (level: (name: string) => Proficiency) => string
}

/**
 * 岗位 + 技术栈的组合描述规则。
 * 目标：把「一堆名词」变成「有能力边界的技术声明」，且句子可被用户二次编辑。
 */
export const COMBO_RULES: ComboRule[] = [
  {
    id: 'backend-python-api',
    careers: ['backend', 'fullstack', 'data'],
    requires: ['Python', 'FastAPI'],
    line: (l) => `${LEVEL_VERB[l('Python')]} Python 后端开发，能够使用 FastAPI / Django 构建 RESTful 接口，并用 Pydantic 完成参数校验与接口文档`
  },
  {
    id: 'backend-java-spring',
    careers: ['backend'],
    requires: ['Java', 'Spring Boot'],
    line: (l) => `${LEVEL_VERB[l('Java')]} Java 服务端开发，能基于 Spring Boot 完成接口、持久层与事务管理，理解自动装配与常用 Starter`
  },
  {
    id: 'backend-mysql',
    requires: ['MySQL'],
    line: (l) => `${LEVEL_VERB[l('MySQL')]} MySQL 数据库设计与常用 SQL 优化，能通过索引与执行计划定位慢查询`
  },
  {
    id: 'backend-redis',
    requires: ['Redis'],
    line: (l) => `${LEVEL_VERB[l('Redis')]} Redis 缓存设计，了解缓存穿透、击穿与雪崩的常见应对方式`
  },
  {
    id: 'backend-mq',
    careers: ['backend'],
    requires: ['Kafka'],
    line: (l) => `${LEVEL_VERB[l('Kafka')]} 消息队列在异步解耦与削峰填谷中的使用场景，关注消息不丢与重复消费的处理`
  },
  {
    id: 'backend-microservice',
    careers: ['backend'],
    requires: ['Spring Cloud'],
    line: (l) => `${LEVEL_VERB[l('Spring Cloud')]} 微服务拆分与治理，涉及注册中心、网关、配置中心与熔断降级`
  },
  {
    id: 'frontend-vue',
    careers: ['frontend', 'fullstack'],
    requires: ['Vue 3'],
    line: (l) => `${LEVEL_VERB[l('Vue 3')]} Vue 3 组合式 API 与组件化开发，能独立完成从需求拆解到交互实现的闭环`
  },
  {
    id: 'frontend-react',
    careers: ['frontend', 'fullstack'],
    requires: ['React'],
    line: (l) => `${LEVEL_VERB[l('React')]} React 函数组件与 Hooks 开发，理解渲染机制与常见性能问题的处理方式`
  },
  {
    id: 'frontend-ts',
    careers: ['frontend', 'fullstack'],
    requires: ['TypeScript'],
    line: (l) => `${LEVEL_VERB[l('TypeScript')]} TypeScript 类型系统，能在前端工程中用类型约束降低协作与回归成本`
  },
  {
    id: 'frontend-build',
    careers: ['frontend'],
    requires: ['Vite'],
    line: (l) => `${LEVEL_VERB[l('Vite')]} 前端工程化，包括构建配置、代码分块与首屏体积优化`
  },
  {
    id: 'devops-docker-k8s',
    careers: ['devops', 'backend', 'fullstack'],
    requires: ['Docker', 'Kubernetes'],
    line: (l) => `${LEVEL_VERB[l('Docker')]} 容器化交付，能使用 Docker 打包服务并在 Kubernetes 上完成部署与滚动发布`
  },
  {
    id: 'devops-cicd',
    requires: ['CI/CD'],
    line: (l) => `${LEVEL_VERB[l('CI/CD')]} 自动化流水线搭建，把构建、测试与发布纳入同一条流程`
  },
  {
    id: 'data-sql',
    requires: ['SQL'],
    line: (l) => `${LEVEL_VERB[l('SQL')]} 复杂 SQL 编写与查询优化，能完成多表关联、窗口函数与执行计划分析`
  },
  {
    id: 'data-warehouse',
    careers: ['data'],
    requires: ['Spark / Hive'],
    line: (l) => `${LEVEL_VERB[l('Spark / Hive')]} 离线数仓与数据处理链路，包括分层建模、任务调度与数据质量校验`
  },
  {
    id: 'algo-pytorch',
    careers: ['algorithm'],
    requires: ['PyTorch'],
    line: (l) => `${LEVEL_VERB[l('PyTorch')]} 深度学习建模流程，能完成数据处理、模型训练、指标评估与结果分析`
  },
  {
    id: 'algo-llm',
    careers: ['algorithm', 'backend', 'fullstack'],
    requires: ['LangChain'],
    line: (l) => `${LEVEL_VERB[l('LangChain')]} 大模型应用开发，包括 Prompt 设计、RAG 向量检索与工具调用编排`
  },
  {
    id: 'pm-prd',
    careers: ['pm'],
    requires: ['需求分析'],
    line: (l) => `${LEVEL_VERB[l('需求分析')]} 需求收集与优先级管理，能输出结构清晰的 PRD 并推动跨职能团队落地`
  },
  {
    id: 'pm-data',
    careers: ['pm', 'data'],
    requires: ['数据分析'],
    line: (l) => `${LEVEL_VERB[l('数据分析')]} 漏斗、留存与 AB 实验分析，用数据验证方案效果并指导下一次迭代`
  },
  {
    id: 'design-system',
    careers: ['design'],
    requires: ['设计系统'],
    line: (l) => `${LEVEL_VERB[l('设计系统')]} 搭建与维护，统一栅格、色彩与组件状态，保证多端体验一致`
  },
  {
    id: 'cs-basics',
    requires: ['数据结构与算法'],
    line: (l) => `${LEVEL_VERB[l('数据结构与算法')]} 常见数据结构与算法，具备复杂度分析与手写实现的训练量`
  },
  {
    id: 'cs-network',
    requires: ['计算机网络'],
    line: (l) => `${LEVEL_VERB[l('计算机网络')]} TCP/IP 分层模型与 HTTP/HTTPS 工作原理，能定位常见的网络性能问题`
  },
  {
    id: 'cs-os',
    requires: ['操作系统'],
    line: (l) => `${LEVEL_VERB[l('操作系统')]} 操作系统核心机制，包括进程与线程调度、内存管理与 IO 模型`
  },
  {
    id: 'git-collab',
    requires: ['Git'],
    line: (l) => `${LEVEL_VERB[l('Git')]} 团队协作流程，包括分支管理、Code Review 与冲突解决`
  },
  {
    id: 'security-web-pentest',
    careers: ['security', 'devops', 'backend'],
    requires: ['Web 安全', '渗透测试'],
    line: (l) => `${LEVEL_VERB[l('渗透测试')]} 渗透测试与 Web 安全防护，能完成漏洞验证、修复建议与复测闭环`
  },
  {
    id: 'operation-growth-loop',
    careers: ['operation', 'marketing', 'pm'],
    requires: ['用户增长', '活动策划'],
    line: (l) => `${LEVEL_VERB[l('用户增长')]} 用户增长与活动策划，能从拉新、激活到留存拆解指标并复盘活动 ROI`
  },
  {
    id: 'operation-content',
    careers: ['operation', 'content'],
    requires: ['内容运营'],
    line: (l) => `${LEVEL_VERB[l('内容运营')]} 内容运营与账号矩阵管理，用阅读、互动与转化数据指导选题`
  },
  {
    id: 'marketing-campaign',
    careers: ['marketing', 'operation'],
    requires: ['品牌策划', '市场调研'],
    line: (l) => `${LEVEL_VERB[l('品牌策划')]} 品牌策划与市场调研，能输出传播主题、媒介组合与预算分配方案`
  },
  {
    id: 'sales-key-account',
    careers: ['sales', 'freelance'],
    requires: ['商务谈判', '客户关系管理'],
    line: (l) => `${LEVEL_VERB[l('商务谈判')]} 大客户经营与商务谈判，覆盖方案报价、合同条款、续约与回款`
  },
  {
    id: 'finance-valuation',
    careers: ['finance', 'consulting'],
    requires: ['财务建模', '财务报表分析'],
    line: (l) => `${LEVEL_VERB[l('财务建模')]} 财务建模与报表分析，能完成三张表联动、估值与敏感性分析`
  },
  {
    id: 'legal-contract-compliance',
    careers: ['legal', 'hr', 'finance'],
    requires: ['合同审查', '合规体系'],
    line: (l) => `${LEVEL_VERB[l('合同审查')]} 合同审查与合规体系建设，能前置识别条款风险并给出可执行修改意见`
  },
  {
    id: 'medical-clinical',
    careers: ['medical'],
    requires: ['临床诊疗'],
    line: (l) => `${LEVEL_VERB[l('临床诊疗')]} 临床诊疗规范与病历书写，重视患者沟通与医疗安全`
  },
  {
    id: 'education-course',
    careers: ['education'],
    requires: ['教学设计', '课程研发'],
    line: (l) => `${LEVEL_VERB[l('教学设计')]} 教学设计与课程研发，能按学情分层设计教案、作业与评价方式`
  },
  {
    id: 'research-paper',
    careers: ['research', 'algorithm', 'medical'],
    requires: ['论文写作', '实验设计'],
    line: (l) => `${LEVEL_VERB[l('论文写作')]} 学术论文写作与实验设计，能完成投稿、审稿回复与结果可重复性验证`
  },
  {
    id: 'media-video',
    careers: ['content', 'marketing', 'operation'],
    requires: ['短视频制作', '视频剪辑'],
    line: (l) => `${LEVEL_VERB[l('短视频制作')]} 短视频全流程制作，从选题脚本到拍摄剪辑，并以完播与转化数据迭代`
  },
  {
    id: 'hr-recruit-performance',
    careers: ['hr', 'management'],
    requires: ['招聘配置', '绩效管理'],
    line: (l) => `${LEVEL_VERB[l('招聘配置')]} 招聘配置与绩效管理，能建立人才画像、结构化面试与绩效校准机制`
  },
  {
    id: 'management-team',
    careers: ['management', 'consulting', 'freelance'],
    requires: ['团队管理', '流程优化'],
    line: (l) => `${LEVEL_VERB[l('团队管理')]} 团队管理与流程优化，擅长目标拆解、梯队建设与 SOP 沉淀`
  },
  {
    id: 'civil-writing',
    careers: ['civil', 'hr'],
    requires: ['公文写作', '行政统筹'],
    line: (l) => `${LEVEL_VERB[l('公文写作')]} 公文写作与行政统筹，材料规范、流程清晰，能牵头大型会议与活动`
  },
  {
    id: 'pm-research-prototype',
    careers: ['pm', 'design'],
    requires: ['原型设计', '用户研究'],
    line: (l) => `${LEVEL_VERB[l('原型设计')]} 用户研究与原型设计，能把访谈洞察转化为可交互方案并验证关键路径`
  },
  {
    id: 'data-visualization',
    careers: ['data', 'pm', 'operation', 'finance'],
    requires: ['数据可视化'],
    line: (l) => `${LEVEL_VERB[l('数据可视化')]} 报表与看板搭建，统一指标口径，让业务方能自助取数`
  }
]

function levelOf(techs: SelectedTech[], name: string): Proficiency {
  const hit = techs.find((t) => t.name === name)
  return hit ? hit.proficiency : '熟悉'
}

function matchRequires(techs: SelectedTech[], requires: string[]): boolean {
  const names = new Set(techs.map((t) => t.name))
  return requires.every((r) => names.has(r) || names.has(normalize(r)))
}

function normalize(name: string): string {
  return findTech(name)?.name ?? name
}

/** 单技术栈描述句 */
export function techSentence(tech: SelectedTech): string {
  const item = findTech(tech.name)
  if (!item) return `${LEVEL_VERB[tech.proficiency]} ${tech.name}`
  const custom = item.levels?.[tech.proficiency]
  if (custom) return custom
  return `${LEVEL_VERB[tech.proficiency]} ${item.subject}`
}

/**
 * 根据岗位 + 技术栈生成技能描述。
 * 返回顺序稳定：组合句在前，随后是未覆盖到的单技术栈句。
 */
export function generateSkillLines(careerId: string, techs: SelectedTech[]): SkillLine[] {
  const career = getCareer(careerId)
  const lines: SkillLine[] = []
  const covered = new Set<string>()
  const level = (name: string) => levelOf(techs, name)

  const sorted = [...techs].sort(
    (a, b) => (CATEGORY_ORDER[a.category] ?? 8) - (CATEGORY_ORDER[b.category] ?? 8)
  )

  for (const rule of COMBO_RULES) {
    if (rule.careers && career && !rule.careers.includes(career.id)) continue
    if (!matchRequires(sorted, rule.requires)) continue
    rule.requires.forEach((r) => covered.add(normalize(r)))
    lines.push({ id: `combo:${rule.id}`, text: rule.line(level), source: rule.id, edited: false })
  }

  for (const tech of sorted) {
    if (covered.has(tech.name)) continue
    lines.push({
      id: `tech:${tech.name}`,
      text: techSentence(tech),
      source: tech.name,
      edited: false
    })
  }

  return lines
}

/**
 * 重新生成时保留用户手工编辑过的句子：
 * 1) 已编辑的句子按原顺序排在前面（用户内容优先）；
 * 2) 新生成的句子追加在后面，已存在的同 id 句子会被最新文本替换。
 */
export function mergeSkillLines(existing: SkillLine[], generated: SkillLine[]): SkillLine[] {
  const manual = existing.filter((l) => l.edited)
  const manualIds = new Set(manual.map((l) => l.id))
  const fresh = generated
    .filter((l) => !manualIds.has(l.id))
    .map((l) => {
      // 未编辑过的句子直接采用最新生成结果，但保留原 id 以便后续 diff
      const prev = existing.find((e) => e.id === l.id)
      return prev ? { ...l, id: prev.id } : l
    })
  return [...manual, ...fresh]
}

/** 岗位推荐技能标签（用于「一键添加推荐」） */
export function recommendedForCareer(careerId: string): { techs: SelectedTech[]; tags: string[] } {
  const career = getCareer(careerId)
  if (!career) return { techs: [], tags: [] }
  const techs = career.recommendedTech
    .map((name) => {
      const item = findTech(name)
      return item ? { name: item.name, category: item.category, proficiency: '熟悉' as Proficiency } : null
    })
    .filter(Boolean) as SelectedTech[]
  return { techs, tags: career.recommendedTags }
}
