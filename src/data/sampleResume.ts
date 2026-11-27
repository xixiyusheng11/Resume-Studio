import type { CustomSection, FieldKey, ResumeData } from '@/types/resume'
import { BUILTIN_SECTIONS } from '@/types/resume'
import { DESIGN_INDEX, DEFAULT_DESIGN_ID } from '@/data/designs'
import { presetTokens } from '@/utils/design'
import { uid } from '@/utils/id'

export const DATA_VERSION = 2

export const DEFAULT_FIELDS: Record<FieldKey, boolean> = {
  phone: true,
  email: true,
  city: true,
  jobStatus: true,
  expectedSalary: true,
  website: true,
  github: true,
  years: true,
  photo: true
}

/** 新建草稿时的排版字段直接取自默认模板，避免两套默认值不一致 */
function metaForDesign(designId: string) {
  const t = presetTokens(DESIGN_INDEX[designId])
  return {
    designId,
    templateId: designId,
    themeColor: t.themeColor,
    fontSize: t.fontSize,
    lineHeight: t.lineHeight,
    showPhoto: t.photoShow,
    sectionOrder: [...BUILTIN_SECTIONS] as string[],
    margin: t.margin,
    overrides: {},
    keepPersonalization: true,
    fields: { ...DEFAULT_FIELDS },
    titles: {} as Record<string, string>,
    hidden: [] as string[],
    presets: []
  }
}

export function createEmptyResume(): ResumeData {
  return {
    version: DATA_VERSION,
    updatedAt: new Date().toISOString(),
    basic: {
      name: '',
      jobIntention: '',
      phone: '',
      email: '',
      city: '',
      website: '',
      github: '',
      jobStatus: '应届毕业生',
      expectedSalary: '',
      yearsOfExperience: '',
      photo: null,
      photoShape: 'square'
    },
    careerId: '',
    techs: [],
    skillTags: [],
    skillLines: [],
    educations: [],
    experiences: [],
    projects: [],
    awards: [],
    customSections: [],
    summary: '',
    meta: metaForDesign(DEFAULT_DESIGN_ID)
  }
}

export type SamplePersona = 'backend' | 'agent' | 'product' | 'design' | 'finance'

/** 让「载入示例」与当前职业方向一致，而不是固定给后端 */
export function personaForCareer(careerId: string): SamplePersona {
  const map: Partial<Record<string, SamplePersona>> = {
    backend: 'backend',
    fullstack: 'backend',
    'agent-dev': 'agent',
    algorithm: 'agent',
    pm: 'product',
    design: 'design',
    finance: 'finance'
  }
  return map[careerId] ?? 'backend'
}

export const SAMPLE_PERSONAS: { id: SamplePersona; label: string; desc: string }[] = [
  { id: 'backend', label: '后端工程师', desc: '3 年经验 · 交易链路 · 技术岗模板' },
  { id: 'agent', label: 'AI Agent 工程师', desc: '3 年经验 · 智能体与 RAG · 技术模板' },
  { id: 'product', label: '产品经理', desc: '5 年经验 · B 端增长 · 色带模板' },
  { id: 'design', label: 'UI/UX 设计师', desc: '4 年经验 · 设计系统 · 侧栏模板' },
  { id: 'finance', label: '财务分析', desc: '6 年经验 · 预算与建模 · 衬线模板' }
]

function section(title: string, kind: CustomSection['kind'], rows: [string, string, string, string][]): CustomSection {
  return {
    id: `custom:${uid('sec')}`,
    title,
    kind,
    items: rows.map(([t, sub, period, detail]) => ({
      id: uid('item'),
      title: t,
      subtitle: sub,
      period,
      detail,
      bullets: []
    }))
  }
}

/** 示例数据：内容遵循「动词开头 + 方法/技术 + 量化结果」 */
export function createSampleResume(persona: SamplePersona = 'backend'): ResumeData {
  const base = createEmptyResume()
  const sample =
    persona === 'product'
      ? productSample(base)
      : persona === 'design'
        ? designSample(base)
        : persona === 'finance'
          ? financeSample(base)
          : persona === 'agent'
            ? agentSample(base)
            : backendSample(base)

  // 自定义模块统一带 custom: 前缀，并保证出现在模块顺序里（否则不会渲染）
  sample.customSections = sample.customSections.map((s) => ({
    ...s,
    id: s.id.startsWith('custom:') ? s.id : `custom:${s.id}`
  }))
  for (const s of sample.customSections) {
    if (!sample.meta.sectionOrder.includes(s.id)) sample.meta.sectionOrder.push(s.id)
  }
  return sample
}

function backendSample(base: ResumeData): ResumeData {
  return {
    ...base,
    basic: {
      ...base.basic,
      name: '林知远',
      jobIntention: 'Java 后端开发工程师',
      phone: '138-0000-1234',
      email: 'linzhiyuan@example.com',
      city: '杭州',
      website: 'https://linzhiyuan.dev',
      github: 'https://github.com/linzhiyuan',
      jobStatus: '离职-随时到岗',
      expectedSalary: '18-25K',
      yearsOfExperience: '3 年经验',
      photo: null,
      photoShape: 'square'
    },
    careerId: 'backend',
    techs: [
      { name: 'Java', category: 'language', proficiency: '掌握' },
      { name: 'SQL', category: 'language', proficiency: '掌握' },
      { name: 'Spring Boot', category: 'backend', proficiency: '掌握' },
      { name: 'Spring Cloud', category: 'backend', proficiency: '熟悉' },
      { name: 'MyBatis', category: 'backend', proficiency: '熟悉' },
      { name: 'MySQL', category: 'database', proficiency: '掌握' },
      { name: 'Redis', category: 'database', proficiency: '熟悉' },
      { name: 'Kafka', category: 'middleware', proficiency: '熟悉' },
      { name: 'Linux', category: 'devops', proficiency: '熟悉' },
      { name: 'Docker', category: 'devops', proficiency: '熟悉' },
      { name: 'Kubernetes', category: 'devops', proficiency: '了解' },
      { name: 'Git', category: 'devops', proficiency: '掌握' },
      { name: '数据结构与算法', category: 'cs', proficiency: '熟悉' },
      { name: '计算机网络', category: 'cs', proficiency: '熟悉' }
    ],
    skillTags: [
      { id: 't1', label: '高并发' },
      { id: 't2', label: '微服务' },
      { id: 't3', label: '接口设计' },
      { id: 't4', label: '性能优化' }
    ],
    skillLines: [],
    educations: [
      {
        id: 'e1',
        school: '华中科技大学',
        major: '软件工程',
        degree: '本科',
        startDate: '2018.09',
        endDate: '2022.06',
        detail: '主修课程：数据结构、操作系统、计算机网络、数据库原理、分布式系统'
      }
    ],
    experiences: [
      {
        id: 'x1',
        company: '某头部电商平台 · 交易中台',
        role: '后端开发工程师',
        startDate: '2023.07',
        endDate: '至今',
        bullets: [
          '负责订单中心服务拆分与接口重构，将单体订单模块拆为 4 个领域服务，发布互不影响',
          '设计基于 Redis 的库存预扣与回滚方案，大促期间超卖率降为 0',
          '通过 Kafka 异步化订单确认链路，接口 P95 响应时间从 800ms 降至 200ms',
          '建立慢 SQL 巡检与索引优化机制，季度内平均查询耗时下降 42%'
        ]
      },
      {
        id: 'x2',
        company: '某 SaaS 创业公司',
        role: '后端开发实习生',
        startDate: '2022.09',
        endDate: '2023.06',
        bullets: [
          '参与多租户权限系统开发，独立完成角色-资源模型的表结构与接口设计',
          '补充单元测试与集成测试，核心模块覆盖率从 35% 提升至 78%'
        ]
      }
    ],
    projects: [
      {
        id: 'p1',
        name: '分布式任务调度平台',
        role: '核心开发',
        startDate: '2024.03',
        endDate: '2024.09',
        techStack: 'Spring Boot, MySQL, Redis, Kafka, Docker',
        description:
          '面向内部业务的定时与异步任务调度平台，支撑 200+ 任务，日均调度 12 万次，解决原有 crontab 无法重试、无法观测的问题。',
        highlights: [
          '独立设计任务状态机与失败重试策略，任务成功率从 92% 提升至 99.5%',
          '基于 Redis 分布式锁解决多实例重复触发问题，重复执行次数降为 0',
          '通过 Kafka 削峰填谷，把调度峰值 QPS 从 3000 平稳压制到 800 以内'
        ],
        link: 'https://github.com/linzhiyuan/task-scheduler'
      },
      {
        id: 'p2',
        name: '轻量 HTTP 服务器（C++）',
        role: '独立完成',
        startDate: '2021.10',
        endDate: '2021.12',
        techStack: 'C++, Epoll, 线程池',
        description: '课程延伸项目，基于 Reactor 模型实现单机并发 HTTP 服务器，用于理解 IO 多路复用与线程池协作。',
        highlights: [
          '基于 Epoll ET 模式 + 线程池处理请求，1 核 2G 环境下压测 QPS 约 1.8 万',
          '实现固定线程池与任务队列，避免频繁创建线程带来的上下文切换开销'
        ],
        link: ''
      }
    ],
    awards: [
      { id: 'a1', name: 'ACM-ICPC 区域赛银奖', date: '2021.11', issuer: 'ACM-ICPC' },
      { id: 'a2', name: '校级一等奖学金（前 5%）', date: '2020.10', issuer: '华中科技大学' }
    ],
    customSections: [
      section('证书与资质', 'entry', [
        ['软件设计师（中级）', '工业和信息化部', '2022.11', ''],
        ['阿里云 ACP 云计算工程师', '阿里云', '2024.04', '']
      ]),
      section('技术输出', 'list', [
        ['个人博客', '', '', '累计发布 42 篇源码与系统设计笔记，月均阅读 1.2 万'],
        ['开源贡献', '', '', '向 Apache ShenYu 提交 3 个 PR，修复网关路由匹配边界问题']
      ])
    ],
    summary:
      '3 年后端开发经验，长期负责交易链路的接口设计与性能优化，习惯用数据说明改动带来的收益。能独立完成从方案设计、编码到监控告警的闭环，跨部门沟通顺畅；持续在个人博客沉淀源码与系统设计笔记。',
    meta: {
      ...metaForDesign('tech-backend'),
      sectionOrder: ['skills', 'experience', 'projects', 'education', 'awards', 'summary']
    }
  }
}

function agentSample(base: ResumeData): ResumeData {
  return {
    ...base,
    basic: {
      ...base.basic,
      name: '陆嘉树',
      jobIntention: 'AI Agent 开发工程师',
      phone: '136-8888-2301',
      email: 'lujiashu@example.com',
      city: '北京',
      website: 'https://lujiashu.dev',
      github: 'https://github.com/lujiashu',
      jobStatus: '在职-考虑机会',
      expectedSalary: '25-35K',
      yearsOfExperience: '3 年经验',
      photo: null,
      photoShape: 'square'
    },
    careerId: 'agent-dev',
    techs: [
      { name: 'Python', category: 'language', proficiency: '掌握' },
      { name: 'LangChain', category: 'ai', proficiency: '掌握' },
      { name: 'LangGraph', category: 'ai', proficiency: '掌握' },
      { name: 'MCP', category: 'ai', proficiency: '熟悉' },
      { name: '提示词工程', category: 'ai', proficiency: '掌握' },
      { name: '函数调用与工具编排', category: 'ai', proficiency: '掌握' },
      { name: '大模型应用', category: 'ai', proficiency: '掌握' },
      { name: '向量检索', category: 'ai', proficiency: '熟悉' },
      { name: '多智能体协作', category: 'ai', proficiency: '熟悉' },
      { name: 'FastAPI', category: 'backend', proficiency: '掌握' },
      { name: 'Redis', category: 'database', proficiency: '熟悉' },
      { name: 'PostgreSQL', category: 'database', proficiency: '熟悉' },
      { name: 'Docker', category: 'devops', proficiency: '熟悉' },
      { name: 'Git', category: 'devops', proficiency: '掌握' }
    ],
    skillTags: [
      { id: 't1', label: 'Agent 编排' },
      { id: 't2', label: 'RAG 全链路' },
      { id: 't3', label: '工具调用' },
      { id: 't4', label: '评测闭环' }
    ],
    skillLines: [],
    educations: [
      {
        id: 'e1',
        school: '北京邮电大学',
        major: '人工智能',
        degree: '本科',
        startDate: '2018.09',
        endDate: '2022.06',
        detail: '主修课程：机器学习、自然语言处理、数据结构、分布式系统；GPA 3.8/4.0'
      }
    ],
    experiences: [
      {
        id: 'x1',
        company: '某 AI 科技公司 · 智能体产品部',
        role: 'AI Agent 开发工程师',
        startDate: '2024.06',
        endDate: '至今',
        bullets: [
          '主导企业级多智能体助手架构设计，基于 LangGraph 实现任务规划、状态持久化与人工确认节点，复杂任务完成率从 61% 提升至 89%',
          '设计 MCP 工具接入层，把 40+ 业务接口统一封装为智能体可调用工具，新工具接入周期从 5 天缩短到 1 天',
          '搭建 Agent 评测集与回归流水线（成功率、幻觉率、延迟、成本四项指标），版本迭代回归时间下降 70%',
          '优化上下文管理与检索策略，长对话 Token 成本下降 38%，知识检索命中率提升至 92%'
        ]
      },
      {
        id: 'x2',
        company: '某互联网公司 · 大模型应用组',
        role: '后端开发工程师（大模型方向）',
        startDate: '2022.07',
        endDate: '2024.05',
        bullets: [
          '从 0 搭建知识库 RAG 问答服务：文档切分、向量化、混合检索加重排序，问答准确率从 68% 提升至 91%',
          '实现 Function Calling 结构化输出与失败重试机制，工具调用异常率降到 1.2% 以下',
          '基于 FastAPI + Redis 封装模型网关，支持多模型路由与限流，平均首字响应 420ms'
        ]
      }
    ],
    projects: [
      {
        id: 'p1',
        name: '行业智能体编排平台',
        role: '核心开发',
        startDate: '2025.01',
        endDate: '2025.08',
        techStack: 'Python, LangGraph, MCP, FastAPI, PostgreSQL, Docker',
        description:
          '面向交付团队的低代码智能体编排平台，支持可视化工作流、工具市场与运行观测，已承载 12 条业务线、60+ 个智能体在线运行。',
        highlights: [
          '设计有向图执行引擎与断点续跑机制，长任务中断后恢复成功率 100%',
          '落地工具沙箱与权限白名单，越权调用全部拦截，上线以来零安全事故',
          '接入链路追踪与运行看板，问题定位时间从小时级降到分钟级'
        ],
        link: 'https://github.com/lujiashu/agent-orchestrator'
      },
      {
        id: 'p2',
        name: '多模态文档问答助手',
        role: '独立开发',
        startDate: '2024.08',
        endDate: '2024.12',
        techStack: 'LangChain, Milvus, Qwen, Rerank',
        description: '支持 PDF、表格与图片解析的私有知识库问答工具，覆盖内部 3 万+ 文档，日均提问 4 千次。',
        highlights: [
          '实现版面感知切分与父子文档索引，长表格类问题召回率提升 27%',
          '引入假设文档检索与重排序组合策略，Top-3 命中率从 74% 提升至 92%'
        ],
        link: ''
      }
    ],
    awards: [
      { id: 'a1', name: 'AI Agent 创新应用大赛一等奖', date: '2025.07', issuer: '世界人工智能大会组委会' },
      { id: 'a2', name: 'Kaggle LLM 应用赛道银牌', date: '2024.02', issuer: 'Kaggle' }
    ],
    customSections: [
      section('证书与资质', 'entry', [
        ['阿里云 ACP 人工智能工程师', '阿里云', '2024.03', ''],
        ['CET-6', '', '2021.06', '可流畅阅读英文论文与官方文档']
      ]),
      section('技术输出', 'list', [
        ['开源项目', '', '', 'agent-orchestrator 累计 1.2k Star，被 3 家企业用于生产工作流'],
        ['技术专栏', '', '', '发布 30+ 篇智能体架构与 RAG 优化文章，累计阅读 25 万']
      ])
    ],
    summary:
      '3 年大模型应用与 Agent 开发经验，完整经历智能体产品从架构设计、工具生态到评测闭环的落地过程，习惯用任务成功率、幻觉率与 Token 成本衡量每一轮优化。能独立交付多智能体编排、RAG 全链路与 MCP 工具接入，持续把前沿方案沉淀为开源与写作。',
    meta: {
      ...metaForDesign('tech-ai'),
      sectionOrder: ['skills', 'experience', 'projects', 'education', 'awards', 'summary']
    }
  }
}

function productSample(base: ResumeData): ResumeData {
  return {
    ...base,
    basic: {
      ...base.basic,
      name: '沈亦舟',
      jobIntention: 'B 端产品经理',
      phone: '137-2222-8899',
      email: 'shenyizhou@example.com',
      city: '上海',
      website: 'https://yizhou.product',
      github: '',
      jobStatus: '在职-考虑机会',
      expectedSalary: '25-35K',
      yearsOfExperience: '5 年经验',
      photo: null,
      photoShape: 'square'
    },
    careerId: 'pm',
    techs: [
      { name: '需求分析', category: 'product', proficiency: '精通' },
      { name: '原型设计', category: 'product', proficiency: '掌握' },
      { name: '数据分析', category: 'product', proficiency: '掌握' },
      { name: '用户研究', category: 'product', proficiency: '熟悉' },
      { name: '项目管理', category: 'product', proficiency: '掌握' },
      { name: 'SQL', category: 'language', proficiency: '熟悉' },
      { name: 'Figma', category: 'design', proficiency: '熟悉' },
      { name: '跨部门协作', category: 'org', proficiency: '掌握' }
    ],
    skillTags: [
      { id: 't1', label: '需求洞察' },
      { id: 't2', label: 'PRD' },
      { id: 't3', label: '数据驱动' },
      { id: 't4', label: '商业化' }
    ],
    skillLines: [],
    educations: [
      {
        id: 'e1',
        school: '同济大学',
        major: '信息管理与信息系统',
        degree: '本科',
        startDate: '2016.09',
        endDate: '2020.06',
        detail: 'GPA 3.7/4.0，校优秀毕业生；主修：运筹学、数据库、人机交互'
      }
    ],
    experiences: [
      {
        id: 'x1',
        company: '某企业服务公司 · 协同产品线',
        role: '高级产品经理',
        startDate: '2022.04',
        endDate: '至今',
        bullets: [
          '负责审批与权限中台，服务 1200+ 企业客户，年续费率从 78% 提升至 91%',
          '主导配置化审批引擎改版，客户平均上线周期由 14 天缩短到 3 天',
          '建立需求分级与价值评估机制，季度需求吞吐量提升 35%，返工率下降 22%'
        ]
      },
      {
        id: 'x2',
        company: '某电商平台',
        role: '产品经理',
        startDate: '2020.07',
        endDate: '2022.03',
        bullets: [
          '负责商家后台商品与库存模块，支撑日均 30 万 SKU 变更',
          '通过漏斗分析定位发布流程流失点，商品发布完成率从 61% 提升至 84%'
        ]
      }
    ],
    projects: [
      {
        id: 'p1',
        name: '审批引擎配置化改造',
        role: '产品负责人',
        startDate: '2023.03',
        endDate: '2023.11',
        techStack: '流程建模, 权限模型, AB 实验, SQL',
        description: '把硬编码审批流改造为可视化配置引擎，覆盖条件分支、会签、加签与超时策略，降低交付成本。',
        highlights: [
          '设计 12 类节点与 4 种流转规则，配置覆盖率达到 93% 的客户场景',
          '联合研发拆分 3 期灰度上线，零重大故障，客户投诉量下降 47%',
          '沉淀配置模板市场，模板复用率 62%，实施人天下降 55%'
        ],
        link: 'https://yizhou.product/case/approval'
      }
    ],
    awards: [
      { id: 'a1', name: '公司年度最佳产品奖', date: '2023.12', issuer: '某企业服务公司' },
      { id: 'a2', name: 'NPDP 产品经理国际认证', date: '2022.08', issuer: 'PDMA' }
    ],
    customSections: [
      section('方法论与工具', 'list', [
        ['需求管理', '', '', 'KANO + RICE 双模型排序，季度需求池透明可追溯'],
        ['数据能力', '', '', '自助 SQL 取数，搭建 12 张核心指标看板']
      ])
    ],
    summary:
      '5 年 B 端产品经验，擅长把复杂业务流程抽象成可配置的产品能力。习惯用数据定义问题、用灰度验证方案，能拉着研发、设计、实施一起把交付周期压下来。',
    meta: {
      ...metaForDesign('product-manager'),
      sectionOrder: ['summary', 'skills', 'experience', 'projects', 'education', 'awards']
    }
  }
}

function designSample(base: ResumeData): ResumeData {
  return {
    ...base,
    basic: {
      ...base.basic,
      name: '苏晚',
      jobIntention: 'UI / UX 设计师',
      phone: '136-5555-0102',
      email: 'suwan.design@example.com',
      city: '深圳',
      website: 'https://suwan.design',
      github: '',
      jobStatus: '在职-考虑机会',
      expectedSalary: '20-28K',
      yearsOfExperience: '4 年经验',
      photo: null,
      photoShape: 'circle'
    },
    careerId: 'design',
    techs: [
      { name: 'Figma', category: 'design', proficiency: '精通' },
      { name: '设计系统', category: 'design', proficiency: '掌握' },
      { name: '交互设计', category: 'design', proficiency: '掌握' },
      { name: 'Sketch', category: 'design', proficiency: '熟悉' },
      { name: 'Photoshop', category: 'design', proficiency: '熟悉' },
      { name: '用户研究', category: 'product', proficiency: '熟悉' },
      { name: 'Blender / 3D', category: 'design', proficiency: '了解' }
    ],
    skillTags: [
      { id: 't1', label: '设计规范' },
      { id: 't2', label: '组件库' },
      { id: 't3', label: '可用性走查' },
      { id: 't4', label: '视觉表现' }
    ],
    skillLines: [],
    educations: [
      {
        id: 'e1',
        school: '广州美术学院',
        major: '视觉传达设计',
        degree: '本科',
        startDate: '2017.09',
        endDate: '2021.06',
        detail: '毕业设计获院级优秀；主修：信息设计、交互原型、字体与版式'
      }
    ],
    experiences: [
      {
        id: 'x1',
        company: '某互联网金融公司 · 体验设计部',
        role: '高级 UI/UX 设计师',
        startDate: '2022.06',
        endDate: '至今',
        bullets: [
          '主导 App 5.0 改版，核心转化路径点击成本下降 28%，次日留存提升 6.4 个百分点',
          '搭建覆盖 168 个组件的设计系统，设计到研发还原度从 72% 提升至 95%',
          '建立可用性走查清单，季度发现并修复 43 处体验问题'
        ]
      },
      {
        id: 'x2',
        company: '某设计咨询公司',
        role: 'UI 设计师',
        startDate: '2021.07',
        endDate: '2022.05',
        bullets: ['为 6 家客户交付品牌与界面方案，其中 2 个项目获客户年度最佳供应商评价']
      }
    ],
    projects: [
      {
        id: 'p1',
        name: '移动端设计系统 «North»',
        role: '设计负责人',
        startDate: '2023.02',
        endDate: '2023.12',
        techStack: 'Figma, Design Tokens, 组件库, 动效规范',
        description: '面向 3 条业务线的统一设计系统，含色彩、栅格、字体、组件状态与暗色模式。',
        highlights: [
          '定义 240 个 design token，与前端变量一一对应，主题切换零返工',
          '组件文档使用率 87%，新页面平均设计工时下降 40%',
          '推动无障碍对比度检查，WCAG AA 通过率从 54% 提升到 98%'
        ],
        link: 'https://suwan.design/north'
      }
    ],
    awards: [
      { id: 'a1', name: '站酷设计奖 · 界面类入围', date: '2023.09', issuer: '站酷' },
      { id: 'a2', name: '公司体验创新奖', date: '2024.01', issuer: '某互联网金融公司' }
    ],
    customSections: [
      section('作品集与链接', 'entry', [
        ['个人作品集', 'suwan.design', '', '含 6 个完整案例：改版思路、过程稿与上线数据'],
        ['设计系统文档', 'north.design', '', '对外公开的组件与 token 说明站']
      ])
    ],
    summary:
      '4 年互联网体验设计经验，既能把视觉做扎实，也愿意钻进数据和流程里找问题。相信设计系统是让好设计规模化的唯一方式，习惯用可量化的体验指标验收自己的方案。',
    meta: {
      ...metaForDesign('design-uiux'),
      sectionOrder: ['summary', 'projects', 'skills', 'experience', 'education', 'awards']
    }
  }
}

function financeSample(base: ResumeData): ResumeData {
  return {
    ...base,
    basic: {
      ...base.basic,
      name: '周慕云',
      jobIntention: '财务分析 / FP&A',
      phone: '139-8888-6677',
      email: 'zhoumuyun@example.com',
      city: '北京',
      website: '',
      github: '',
      jobStatus: '在职-考虑机会',
      expectedSalary: '22-30K',
      yearsOfExperience: '6 年经验',
      photo: null,
      photoShape: 'square'
    },
    careerId: 'finance',
    techs: [
      { name: '财务建模', category: 'finance', proficiency: '掌握' },
      { name: '财务报表分析', category: 'finance', proficiency: '掌握' },
      { name: '预算管理', category: 'finance', proficiency: '精通' },
      { name: 'Excel 高级', category: 'finance', proficiency: '精通' },
      { name: '风险管理', category: 'finance', proficiency: '熟悉' },
      { name: 'SQL', category: 'language', proficiency: '熟悉' },
      { name: '数据可视化', category: 'ai', proficiency: '熟悉' },
      { name: 'CPA / CFA', category: 'finance', proficiency: '熟悉' }
    ],
    skillTags: [
      { id: 't1', label: '滚动预测' },
      { id: 't2', label: '成本控制' },
      { id: 't3', label: '经营分析' },
      { id: 't4', label: '合规披露' }
    ],
    skillLines: [],
    educations: [
      {
        id: 'e1',
        school: '中央财经大学',
        major: '会计学',
        degree: '硕士',
        startDate: '2017.09',
        endDate: '2019.06',
        detail: '研究方向：管理会计与绩效评价；CPA 已通过 5 科'
      },
      {
        id: 'e2',
        school: '西南财经大学',
        major: '财务管理',
        degree: '本科',
        startDate: '2013.09',
        endDate: '2017.06',
        detail: 'GPA 3.8/4.0，国家奖学金'
      }
    ],
    experiences: [
      {
        id: 'x1',
        company: '某上市制造企业 · 财务中心',
        role: '财务分析经理',
        startDate: '2021.05',
        endDate: '至今',
        bullets: [
          '搭建 12 个月滚动预测模型，收入预测偏差从 ±14% 收敛到 ±4%',
          '主导事业部成本拆解，识别 7 项可控制成本，年度节约 2300 万元',
          '把月度经营分析会从 9 天出数压缩到 3 天，报表自动化率 82%'
        ]
      },
      {
        id: 'x2',
        company: '某会计师事务所',
        role: '审计员',
        startDate: '2019.07',
        endDate: '2021.04',
        bullets: ['参与 8 家企业年报审计与 2 单 IPO 申报，负责收入与存货循环底稿']
      }
    ],
    projects: [
      {
        id: 'p1',
        name: '经营分析看板与预算系统落地',
        role: '业务负责人',
        startDate: '2022.09',
        endDate: '2023.06',
        techStack: '预算模型, Power BI, SQL, 指标口径治理',
        description: '统一 5 个事业部的指标口径，把预算、实际与预测放进同一张看板，支撑月度经营决策。',
        highlights: [
          '梳理 136 个指标口径并落地字典，跨部门对数争议下降 70%',
          '预算编制周期由 6 周缩短至 2.5 周，版本可追溯',
          '看板月活管理层用户 48 人，替代 11 张手工报表'
        ],
        link: ''
      }
    ],
    awards: [
      { id: 'a1', name: '集团年度优秀管理者', date: '2023.12', issuer: '某上市制造企业' },
      { id: 'a2', name: 'CPA 专业阶段合格证', date: '2022.11', issuer: '中注协' }
    ],
    customSections: [
      section('执业资格', 'entry', [
        ['注册会计师（CPA）专业阶段', '中国注册会计师协会', '2022.11', '已通过 6 科，综合阶段备考中'],
        ['中级会计职称', '财政部', '2021.09', '']
      ])
    ],
    summary:
      '6 年财务分析与审计经验，擅长把业务动作翻译成可预测的财务模型。做过审计也做过业务财务，能在合规与效率之间给出可落地的方案，习惯用口径一致的指标说话。',
    meta: {
      ...metaForDesign('finance-analyst'),
      sectionOrder: ['summary', 'experience', 'skills', 'projects', 'education', 'awards']
    }
  }
}