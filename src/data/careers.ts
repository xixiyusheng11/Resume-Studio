import type { Career, TechCategoryId } from '@/types/resume'

/**
 * 求职职业目录。
 * recommendedTech 对应 data/techCatalog.ts 中的条目名，用于「选择职业 -> 自动推荐技能」；
 * emphasis 用于生成岗位级的组合描述（例如「Python + FastAPI 构建 RESTful 接口」）。
 */
export const CAREERS: Career[] = [
  {
    id: 'backend',
    label: '后端开发',
    group: '研发',
    aliases: ['Java 后端开发工程师', '服务端开发工程师', '后端开发工程师'],
    recommendedTech: ['Java', 'Spring Boot', 'MySQL', 'Redis', 'Linux', 'Git', '数据结构与算法', '计算机网络', '操作系统', 'Docker'],
    recommendedTags: ['高并发', '微服务', '接口设计', '性能优化', '分布式'],
    emphasis: ['接口与领域建模', '高并发与稳定性', '数据库设计与优化']
  },
  {
    id: 'frontend',
    label: '前端开发',
    group: '研发',
    aliases: ['前端开发工程师', 'Web 前端工程师'],
    recommendedTech: ['JavaScript', 'TypeScript', 'Vue 3', 'React', 'CSS / Sass', 'Vite', 'Git', '计算机网络', 'Element Plus'],
    recommendedTags: ['组件化', '响应式布局', '性能优化', '工程化', '浏览器兼容'],
    emphasis: ['组件化与状态管理', '首屏与交互性能', '工程化与协作规范']
  },
  {
    id: 'fullstack',
    label: '全栈开发',
    group: '研发',
    aliases: ['全栈开发工程师'],
    recommendedTech: ['TypeScript', 'Vue 3', 'Node.js', 'Express', 'MySQL', 'Docker', 'Git', 'RESTful API'],
    recommendedTags: ['端到端交付', '接口设计', '快速原型'],
    emphasis: ['前后端贯通交付', '接口与数据建模', '独立上线能力']
  },
  {
    id: 'mobile',
    label: '移动端开发',
    group: '研发',
    aliases: ['Android 开发工程师', 'iOS 开发工程师', '移动端开发工程师'],
    recommendedTech: ['Kotlin', 'TypeScript', 'React', 'Git', '计算机网络', '数据结构与算法'],
    recommendedTags: ['组件化架构', '启动优化', '内存治理', '跨端方案'],
    emphasis: ['端上性能与稳定性', '跨端方案落地']
  },
  {
    id: 'qa',
    label: '测试开发',
    group: '研发',
    aliases: ['测试开发工程师', '质量保障工程师'],
    recommendedTech: ['Python', '测试与质量', 'Linux', 'MySQL', 'CI/CD', 'RESTful API', '数据结构与算法'],
    recommendedTags: ['自动化测试', '接口测试', '性能测试', '质量度量'],
    emphasis: ['自动化用例体系', '质量卡点与度量']
  },
  {
    id: 'devops',
    label: '运维 / DevOps',
    group: '研发',
    aliases: ['DevOps 工程师', 'SRE 工程师', '运维开发工程师'],
    recommendedTech: ['Linux', 'Docker', 'Kubernetes', 'CI/CD', 'Prometheus / Grafana', 'Shell', 'Python', 'Nginx'],
    recommendedTags: ['容器编排', '可观测性', '自动化交付', '故障定位'],
    emphasis: ['交付流水线建设', '稳定性与可观测性']
  },
  {
    id: 'data',
    label: '数据工程师',
    group: '数据与算法',
    aliases: ['数据开发工程师', '数仓工程师', 'BI 工程师'],
    recommendedTech: ['SQL', 'Python', 'Spark / Hive', 'MySQL', '数据可视化', 'Linux', 'Git'],
    recommendedTags: ['数仓建模', 'ETL', '指标体系', '数据治理'],
    emphasis: ['数据链路与建模', '指标口径与治理']
  },
  {
    id: 'algorithm',
    label: '算法工程师',
    group: '数据与算法',
    aliases: ['算法工程师', '机器学习工程师', 'NLP 算法工程师'],
    recommendedTech: ['Python', 'PyTorch', 'Scikit-learn', '数据结构与算法', 'LangChain', 'Pandas', 'Linux'],
    recommendedTags: ['特征工程', '模型评估', '论文复现', '大模型应用'],
    emphasis: ['建模与评估闭环', '业务指标提升']
  },
  {
    id: 'agent-dev',
    label: 'AI Agent 开发',
    group: '数据与算法',
    aliases: ['AI Agent 开发工程师', '智能体开发工程师', '大模型应用开发工程师'],
    recommendedTech: ['Python', 'LangChain', 'LangGraph', 'MCP', '提示词工程', '函数调用与工具编排', '大模型应用', '向量检索', '多智能体协作', 'FastAPI', 'Docker', 'Git', '数据结构与算法'],
    recommendedTags: ['Agent 编排', 'RAG 全链路', '工具调用', '多智能体', '评测闭环'],
    emphasis: ['Agent 架构与任务规划', 'RAG 检索质量与评测闭环', '工具生态与线上稳定性']
  },
  {
    id: 'pm',
    label: '产品经理',
    group: '产品与设计',
    aliases: ['产品经理', 'B 端产品经理', '数据产品经理'],
    recommendedTech: ['需求分析', '数据分析', '原型设计', '项目管理', '用户研究', 'SQL'],
    recommendedTags: ['需求洞察', 'PRD', '跨部门协作', '数据驱动'],
    emphasis: ['需求到落地的闭环', '用数据验证决策']
  },
  {
    id: 'design',
    label: 'UI / UX 设计师',
    group: '产品与设计',
    aliases: ['UI 设计师', '交互设计师', '视觉设计师'],
    recommendedTech: ['Figma', '设计系统', '交互设计', 'Sketch', 'Photoshop'],
    recommendedTags: ['设计规范', '可用性走查', '组件库', '视觉表现'],
    emphasis: ['设计系统与一致性', '关键路径体验优化']
  },
  {
    id: 'security',
    label: '网络安全',
    group: '研发',
    aliases: ['安全工程师', '渗透测试工程师', '安全合规工程师'],
    recommendedTech: ['Web 安全', '渗透测试', 'Linux', 'Python', '安全运维', '应急响应', '计算机网络', '等级保护合规'],
    recommendedTags: ['漏洞挖掘', '攻防演练', '安全基线', '合规整改'],
    emphasis: ['攻防与漏洞闭环', '安全合规落地']
  },
  {
    id: 'operation',
    label: '运营 / 增长',
    group: '市场与运营',
    aliases: ['用户运营', '活动运营', '内容运营', '电商运营'],
    recommendedTech: ['用户增长', '活动策划', '内容运营', '数据分析', '社群运营', '电商运营', 'Excel 高级'],
    recommendedTags: ['数据驱动', '活动复盘', '用户分层', 'GMV 增长'],
    emphasis: ['增长指标拆解', '活动到转化的闭环']
  },
  {
    id: 'marketing',
    label: '市场 / 品牌',
    group: '市场与运营',
    aliases: ['市场经理', '品牌策划', '整合营销'],
    recommendedTech: ['品牌策划', '市场调研', '渠道投放', '活动策划', '文案写作', '数据分析', '跨部门协作'],
    recommendedTags: ['品牌定位', 'campaign 策划', '媒介组合', '预算管控'],
    emphasis: ['传播策略与投放效率', '品牌资产沉淀']
  },
  {
    id: 'sales',
    label: '销售 / 商务',
    group: '市场与运营',
    aliases: ['大客户销售', '商务拓展 BD', '渠道销售'],
    recommendedTech: ['商务谈判', '客户关系管理', '销售管理', '市场调研', 'CRM 工具', '跨部门协作'],
    recommendedTags: ['业绩达成', '客户续约', '回款管理', '方案报价'],
    emphasis: ['销售漏斗与达成率', '大客户经营']
  },
  {
    id: 'content',
    label: '内容 / 新媒体',
    group: '市场与运营',
    aliases: ['新媒体编辑', '短视频编导', '文案策划'],
    recommendedTech: ['文案写作', '短视频制作', '视频剪辑', '图文排版', '账号数据分析', '直播运营', '摄影'],
    recommendedTags: ['爆款选题', '完播率', '账号矩阵', '粉丝增长'],
    emphasis: ['内容生产链路', '数据化选题与复盘']
  },
  {
    id: 'finance',
    label: '金融 / 财务',
    group: '金融与法务',
    aliases: ['财务分析', '投资研究', '会计', '风控'],
    recommendedTech: ['财务建模', '财务报表分析', '预算管理', 'Excel 高级', '风险管理', '投资研究', 'CPA / CFA'],
    recommendedTags: ['估值建模', '合规披露', '成本控制', '尽调'],
    emphasis: ['数据严谨与口径一致', '风险与合规意识']
  },
  {
    id: 'legal',
    label: '法务 / 合规',
    group: '金融与法务',
    aliases: ['法务专员', '执业律师', '合规经理'],
    recommendedTech: ['合同审查', '诉讼仲裁', '公司法务', '知识产权', '合规体系', '法律检索', '法律职业资格'],
    recommendedTags: ['风险前置', '条款谈判', '争议解决', '制度建设'],
    emphasis: ['法律风险识别与处置', '业务可执行的建议']
  },
  {
    id: 'consulting',
    label: '咨询 / 顾问',
    group: '金融与法务',
    aliases: ['管理咨询顾问', '战略咨询', '行业分析师'],
    recommendedTech: ['市场调研', '数据分析', '财务建模', '项目管理', '需求分析', '跨部门协作', '技术文档写作'],
    recommendedTags: ['结构化拆解', '行业研究', '方案交付', '客户沟通'],
    emphasis: ['问题拆解与假设验证', '交付物质量']
  },
  {
    id: 'medical',
    label: '医疗 / 健康',
    group: '医疗与教育',
    aliases: ['临床医师', '护理', '医药研发', '医疗器械'],
    recommendedTech: ['临床诊疗', '护理操作', '药学服务', '临床试验', '医学统计', '执业资格', '公共卫生'],
    recommendedTags: ['诊疗规范', '院感防控', '患者沟通', '科研课题'],
    emphasis: ['规范与安全', '临床与科研并重']
  },
  {
    id: 'education',
    label: '教育 / 培训',
    group: '医疗与教育',
    aliases: ['学科教师', '教研', '培训讲师'],
    recommendedTech: ['教学设计', '课堂管理', '课程研发', '学科教学', '教育心理', '在线教学', '教师资格', '教研课题'],
    recommendedTags: ['提分效果', '公开课', '课程体系建设', '家校沟通'],
    emphasis: ['教学成果可量化', '课程与教研沉淀']
  },
  {
    id: 'research',
    label: '学术 / 科研',
    group: '学术与应届',
    aliases: ['科研助理', '博士后', '高校教师'],
    recommendedTech: ['论文写作', '文献综述', '实验设计', '科研基金', '学术报告', '专利撰写', 'SCI / 核心期刊', 'Python'],
    recommendedTags: ['研究方向', '论文发表', '基金申报', '学术合作'],
    emphasis: ['研究问题与创新点', '成果与影响力']
  },
  {
    id: 'hr',
    label: '人事 / 行政',
    group: '职能与管理',
    aliases: ['HRBP', '招聘专员', '行政主管'],
    recommendedTech: ['招聘配置', '绩效管理', '薪酬福利', '员工关系', '培训发展', '行政统筹', '公文写作', '劳动法'],
    recommendedTags: ['人才画像', '组织氛围', '制度落地', '成本意识'],
    emphasis: ['业务伙伴视角', '制度与流程落地']
  },
  {
    id: 'management',
    label: '管理 / 负责人',
    group: '职能与管理',
    aliases: ['部门经理', '技术总监', '业务负责人'],
    recommendedTech: ['团队管理', '跨部门协作', '流程优化', '项目管理', '绩效管理', '数据分析', '预算管理'],
    recommendedTags: ['团队搭建', '目标管理', '经营结果', '人才培养'],
    emphasis: ['团队与业务结果', '机制建设']
  },
  {
    id: 'civil',
    label: '公务员 / 事业单位',
    group: '职能与管理',
    aliases: ['综合管理岗', '事业单位工作人员', '国企职能岗'],
    recommendedTech: ['公文写作', '行政统筹', '流程优化', '跨部门协作', '党建事务', '英语', 'Excel 高级'],
    recommendedTags: ['材料写作', '组织协调', '政策落实', '严谨细致'],
    emphasis: ['材料与流程规范', '服务与执行意识']
  },
  {
    id: 'freelance',
    label: '自由职业 / 接单',
    group: '其他',
    aliases: ['独立开发者', '自由设计师', '独立顾问'],
    recommendedTech: ['项目管理', '商务谈判', '客户关系管理', '技术文档写作', '跨部门协作'],
    recommendedTags: ['独立交付', '客户口碑', '作品集', '报价与合同'],
    emphasis: ['端到端独立交付', '客户与作品沉淀']
  },
  {
    id: 'other',
    label: '其他 / 自定义岗位',
    group: '其他',
    aliases: [''],
    recommendedTech: ['Git', 'Linux', '技术文档写作', '英语'],
    recommendedTags: ['快速学习', '责任心', '沟通协作'],
    emphasis: ['核心能力与岗位匹配']
  }
]

export const CAREER_INDEX: Record<string, Career> = Object.fromEntries(CAREERS.map((c) => [c.id, c]))

export function getCareer(id: string): Career | undefined {
  return CAREER_INDEX[id]
}

/** 职业分组，用于选择器分组展示 */
export const CAREER_GROUPS = CAREERS.reduce((acc, c) => {
  acc[c.group] = acc[c.group] || []
  acc[c.group].push(c)
  return acc
}, {} as Record<string, Career[]>)

/**
 * 每个职业组的「本职业技能模块」：技能选择页把这些分类置顶并默认展开，
 * 非技术岗也能第一眼看到与自己岗位相关的技能目录，而不是从编程语言翻起。
 */
export const GROUP_SKILL_CATEGORIES: Record<string, TechCategoryId[]> = {
  研发: ['language', 'frontend', 'backend', 'database', 'middleware', 'devops', 'cs'],
  数据与算法: ['ai', 'database', 'language', 'cs'],
  产品与设计: ['product', 'design', 'soft'],
  市场与运营: ['business', 'media', 'product'],
  金融与法务: ['finance', 'legal', 'soft'],
  医疗与教育: ['medical', 'education', 'research'],
  学术与应届: ['research', 'education', 'cs', 'soft'],
  职能与管理: ['org', 'finance', 'soft'],
  其他: ['soft', 'business', 'org']
}

export function skillCategoriesForGroup(group: string): TechCategoryId[] {
  return GROUP_SKILL_CATEGORIES[group] ?? GROUP_SKILL_CATEGORIES['其他']
}
