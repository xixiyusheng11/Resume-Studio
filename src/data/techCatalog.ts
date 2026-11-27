import type { TechCategory, TechItem } from '@/types/resume'

/**
 * 技术栈分类目录。
 * 每个条目自带 subject / levels，用于「技能描述」自动生成 —— 参考技术岗简历通行写法：
 * 语言基础 + 计算机基础 + 框架/中间件/工程环境，并且避免只写「熟悉 xxx」这种无信息量的句子。
 */
export const TECH_CATEGORIES: TechCategory[] = [
  { id: 'language', label: '编程语言', hint: '主语言建议只写 1-2 门，并带上具体语言特性' },
  { id: 'frontend', label: '前端框架 / 生态', hint: '框架 + 构建工具 + 状态管理' },
  { id: 'backend', label: '后端框架', hint: '写清框架用途，例如构建 RESTful 接口' },
  { id: 'database', label: '数据库', hint: '库 + 设计能力 + 优化手段' },
  { id: 'middleware', label: '中间件 / 消息队列', hint: 'MQ、缓存、搜索等，说明使用场景' },
  { id: 'devops', label: '工具与云平台', hint: '版本管理、容器、CI、云资源' },
  { id: 'ai', label: 'AI / 数据', hint: '建模框架、数据处理、大模型应用' },
  { id: 'cs', label: '计算机基础', hint: 'OS / 网络 / 数据结构 / 数据库原理' },
  { id: 'product', label: '产品方法论', hint: '需求分析、原型、数据指标' },
  { id: 'design', label: '设计工具', hint: '原型、视觉、交互、设计系统' },
  { id: 'security', label: '安全与攻防', hint: '渗透、合规、应急响应' },
  { id: 'business', label: '商务与增长', hint: '运营、投放、销售、客户' },
  { id: 'finance', label: '金融与财务', hint: '建模、报表、审计、风控' },
  { id: 'legal', label: '法务与合规', hint: '合同、诉讼、知产、合规' },
  { id: 'medical', label: '医疗与健康', hint: '临床、护理、药学、试验' },
  { id: 'education', label: '教育与教学', hint: '教学设计、课程研发、教研' },
  { id: 'research', label: '学术与科研', hint: '论文、基金、实验、专利' },
  { id: 'media', label: '内容与创作', hint: '文案、视频、直播、账号' },
  { id: 'org', label: '组织与管理', hint: '招聘、绩效、行政、团队' },
  { id: 'soft', label: '通用能力', hint: '协作、文档、英语等软技能' }
]

export const TECH_ITEMS: TechItem[] = [
  // ---------- 编程语言 ----------
  {
    name: 'Python',
    category: 'language',
    subject: 'Python 编程，包括装饰器、生成器、类型注解与常用标准库',
    levels: {
      精通: '熟悉 Python 内部机制（GIL、内存管理、asyncio 调度），能做性能分析与调优'
    }
  },
  {
    name: 'Java',
    category: 'language',
    subject: 'Java 编程，包括集合框架、多线程并发、JVM 内存模型与常用设计模式',
    levels: { 精通: '深入理解 JVM 内存结构与 GC 调优，能独立排查线上性能与内存问题' }
  },
  {
    name: 'C++',
    category: 'language',
    subject: 'C++ 编程，包括 STL、智能指针、虚函数与多态、C++11/14/17 新特性'
  },
  {
    name: 'Go',
    category: 'language',
    subject: 'Go 编程，包括 goroutine 与 channel 并发模型、pprof 性能分析'
  },
  { name: 'JavaScript', category: 'language', subject: 'JavaScript（ES6+），包括原型链、闭包、事件循环与异步编程' },
  { name: 'TypeScript', category: 'language', subject: 'TypeScript 类型系统，包括泛型、类型推导与工程化类型约束' },
  { name: 'C', category: 'language', subject: 'C 语言，包括指针与内存管理、编译链接过程' },
  { name: 'Rust', category: 'language', subject: 'Rust 所有权与生命周期机制，能编写无数据竞争的并发代码' },
  { name: 'SQL', category: 'language', subject: 'SQL 查询编写，包括多表连接、子查询、窗口函数与执行计划分析' },
  { name: 'Kotlin', category: 'language', subject: 'Kotlin 语法特性与协程' },
  { name: 'Shell', category: 'language', subject: 'Shell 脚本，能编写日常自动化运维与构建脚本' },

  // ---------- 前端 ----------
  {
    name: 'Vue 3',
    category: 'frontend',
    subject: 'Vue 3 组合式 API、响应式原理、组件通信与路由/状态管理',
    aliases: ['Vue', 'Vue3']
  },
  { name: 'React', category: 'frontend', subject: 'React 函数组件与 Hooks、渲染机制、状态管理方案' },
  { name: 'Angular', category: 'frontend', subject: 'Angular 模块化开发、依赖注入与响应式表单' },
  { name: 'Next.js', category: 'frontend', subject: 'Next.js 服务端渲染 / 静态生成与路由体系' },
  { name: 'Nuxt', category: 'frontend', subject: 'Nuxt 全栈框架与服务端渲染' },
  { name: 'Vite', category: 'frontend', subject: 'Vite 构建配置、插件机制与产物优化' },
  { name: 'Webpack', category: 'frontend', subject: 'Webpack 打包流程、loader/plugin 与构建提速' },
  { name: 'Tailwind CSS', category: 'frontend', subject: 'Tailwind CSS 原子化样式与主题定制' },
  { name: 'CSS / Sass', category: 'frontend', subject: 'CSS 布局体系（Flex、Grid、BFC）与 Sass 预处理器', aliases: ['CSS'] },
  { name: 'Element Plus', category: 'frontend', subject: 'Element Plus 组件库使用与二次封装' },
  { name: 'ECharts', category: 'frontend', subject: 'ECharts 数据可视化图表开发' },
  { name: 'Three.js', category: 'frontend', subject: 'Three.js / WebGL 三维渲染' },

  // ---------- 后端 ----------
  { name: 'Spring Boot', category: 'backend', subject: 'Spring Boot 快速构建后端服务，理解自动装配与常用 Starter', aliases: ['SpringBoot'] },
  { name: 'Spring Cloud', category: 'backend', subject: 'Spring Cloud 微服务体系，包括注册中心、网关、配置中心与熔断降级' },
  { name: 'Django', category: 'backend', subject: 'Django REST framework 构建接口服务，熟悉 ORM 与中间件机制' },
  {
    name: 'FastAPI',
    category: 'backend',
    subject: 'FastAPI 构建异步 RESTful 接口，结合 Pydantic 做参数校验与自动文档'
  },
  { name: 'Flask', category: 'backend', subject: 'Flask 轻量应用开发与蓝图拆分' },
  { name: 'Node.js', category: 'backend', subject: 'Node.js 服务端开发，熟悉事件循环、流与常用生态' },
  { name: 'Express', category: 'backend', subject: 'Express / Koa 构建 Node.js 服务与中间件链' },
  { name: 'NestJS', category: 'backend', subject: 'NestJS 模块化与依赖注入，构建分层清晰的 TypeScript 服务' },
  { name: 'Gin', category: 'backend', subject: 'Gin 构建 HTTP 服务，熟悉路由分组与中间件' },
  { name: 'MyBatis', category: 'backend', subject: 'MyBatis / MyBatis-Plus 持久层开发与动态 SQL' },
  { name: 'gRPC / Dubbo', category: 'backend', subject: 'gRPC / Dubbo 服务间通信与协议设计' },
  { name: 'RESTful API', category: 'backend', subject: 'RESTful 接口设计，包括资源建模、版本管理、鉴权与错误码规范', aliases: ['RESTful'] },

  // ---------- 数据库 ----------
  {
    name: 'MySQL',
    category: 'database',
    subject: 'MySQL 表结构设计、索引原理与慢查询优化，理解事务隔离级别与 MVCC'
  },
  { name: 'PostgreSQL', category: 'database', subject: 'PostgreSQL 复杂查询、索引类型与 JSONB 使用' },
  { name: 'MongoDB', category: 'database', subject: 'MongoDB 文档模型设计与聚合管道' },
  { name: 'Redis', category: 'database', subject: 'Redis 常用数据结构、缓存策略（穿透/击穿/雪崩）与持久化机制', aliases: ['Redis 缓存'] },
  { name: 'Elasticsearch', category: 'database', subject: 'Elasticsearch 索引设计、分词与查询调优', aliases: ['ES'] },
  { name: 'ClickHouse', category: 'database', subject: 'ClickHouse 列式存储与OLAP 查询' },

  // ---------- 中间件 ----------
  { name: 'Kafka', category: 'middleware', subject: 'Kafka 消息模型，理解分区、消费组、顺序性与消息不丢的保障方式' },
  { name: 'RabbitMQ', category: 'middleware', subject: 'RabbitMQ 交换机模型与异步解耦、削峰填谷的使用场景' },
  { name: 'Nginx', category: 'middleware', subject: 'Nginx 反向代理、负载均衡与静态资源缓存配置' },
  { name: 'Tomcat', category: 'middleware', subject: 'Tomcat 部署与常见参数调优' },

  // ---------- 工程化 / 云 ----------
  { name: 'Git', category: 'devops', subject: 'Git 分支管理与协作流程（feature branch、code review、冲突解决）' },
  { name: 'Docker', category: 'devops', subject: 'Docker 镜像构建与容器化部署，理解 Namespace/Cgroups 基础原理' },
  { name: 'Kubernetes', category: 'devops', subject: 'Kubernetes Pod/Deployment/Service 编排与滚动发布', aliases: ['K8s'] },
  { name: 'Linux', category: 'devops', subject: 'Linux 常用命令、进程与文件系统、日志排查' },
  { name: 'CI/CD', category: 'devops', subject: 'CI/CD 流水线搭建（GitHub Actions / GitLab CI / Jenkins）' },
  { name: 'AWS', category: 'devops', subject: 'AWS 常见服务（EC2/S3/RDS）部署与成本意识' },
  { name: 'Prometheus / Grafana', category: 'devops', subject: '指标采集与监控看板，能定位服务容量与异常趋势' },
  { name: '测试与质量', category: 'devops', subject: '单元测试 / 集成测试编写（pytest、Jest、JUnit）与覆盖率把控', aliases: ['单元测试', 'Jest', 'pytest'] },

  // ---------- AI / 数据 ----------
  { name: 'PyTorch', category: 'ai', subject: 'PyTorch 建模与训练流程，包括数据管线、分布式训练与模型评估' },
  { name: 'TensorFlow', category: 'ai', subject: 'TensorFlow / Keras 模型搭建与训练' },
  { name: 'Pandas', category: 'ai', subject: 'Pandas / NumPy 数据清洗、聚合与特征构造' },
  { name: 'Scikit-learn', category: 'ai', subject: 'Scikit-learn 常用机器学习算法、交叉验证与模型评估' },
  { name: 'LangChain', category: 'ai', subject: 'LangChain 构建 RAG / Agent 应用，包括向量检索、工具调用与提示词编排' },
  { name: '大模型应用', category: 'ai', subject: 'LLM 应用开发，包括 Prompt 设计、向量数据库检索与服务编排', aliases: ['LLM', 'RAG'] },
  { name: 'LangGraph', category: 'ai', subject: 'LangGraph 智能体编排：State/Node/Edge 图建模、状态持久化与流式输出、断点续跑处理长链路任务', aliases: ['LangGraph Agent'] },
  { name: 'MCP', category: 'ai', subject: 'MCP 协议开发：MCP Server 的工具与资源封装、客户端接入与调用链路联调', aliases: ['Model Context Protocol', 'MCP Server'] },
  { name: '提示词工程', category: 'ai', subject: '提示词设计与迭代：任务拆解、少样本与结构化输出约束、效果评测与回归' },
  { name: '函数调用与工具编排', category: 'ai', subject: 'Function Calling / Tool Use：工具 Schema 设计、参数校验与失败重试、多工具协同与权限边界', aliases: ['Function Calling', 'Tool Calling', '工具调用'] },
  { name: '向量检索', category: 'ai', subject: '向量检索全链路：嵌入模型选型、切分策略、混合检索与重排序，Milvus / FAISS 等向量库调优', aliases: ['Milvus', 'FAISS', '向量数据库'] },
  { name: '多智能体协作', category: 'ai', subject: '多智能体系统：任务规划与分解、角色分工与 A2A 协作、幻觉抑制与 Human-in-the-Loop', aliases: ['Multi-Agent', '多Agent', '智能体开发'] },
  { name: 'Spark / Hive', category: 'ai', subject: 'Spark / Hive 离线数仓与大规模数据处理' },
  { name: '数据可视化', category: 'ai', subject: 'Tableau / Power BI 报表搭建与指标口径梳理', aliases: ['Tableau'] },

  // ---------- 计算机基础 ----------
  { name: '数据结构与算法', category: 'cs', subject: '常见数据结构与算法（栈、队列、堆、树、图、二分、BFS/DFS、动态规划）与复杂度分析' },
  { name: '计算机网络', category: 'cs', subject: 'TCP/IP 分层模型，理解 TCP 三次握手、拥塞控制与 HTTP/HTTPS 工作原理' },
  { name: '操作系统', category: 'cs', subject: '操作系统原理，包括进程与线程调度、内存管理、文件系统与 IO 模型' },
  { name: '数据库原理', category: 'cs', subject: '数据库三大范式、事务 ACID、索引与日志（redo/undo）机制' },
  { name: '设计模式', category: 'cs', subject: '常用设计模式（工厂、策略、观察者、代理）及其在业务代码中的取舍' },

  // ---------- 产品 ----------
  { name: '需求分析', category: 'product', subject: '需求收集与优先级排序，能输出结构清晰的 PRD 与验收标准' },
  { name: '原型设计', category: 'product', subject: 'Axure / Figma 原型绘制，把业务流程转化为可交互方案', aliases: ['Axure', 'Figma 原型'] },
  { name: '数据分析', category: 'product', subject: '漏斗、留存、AB 实验等指标分析方法，能定位增长瓶颈' },
  { name: '项目管理', category: 'product', subject: '敏捷迭代管理（Scrum、看板），推动跨职能协作按时交付' },
  { name: '用户研究', category: 'product', subject: '用户访谈与问卷设计，从定性反馈中提炼需求' },

  // ---------- 设计 ----------
  { name: 'Figma', category: 'design', subject: 'Figma 界面设计与组件库协作' },
  { name: 'Sketch', category: 'design', subject: 'Sketch 视觉稿输出与切图规范' },
  { name: 'Photoshop', category: 'design', subject: 'Photoshop 图像处理与素材制作' },
  { name: '设计系统', category: 'design', subject: '设计规范 / Design System 搭建，统一栅格、色彩与组件状态' },
  { name: '交互设计', category: 'design', subject: '交互流程设计与可用性走查，关注关键路径的操作成本' },
  { name: 'Blender / 3D', category: 'design', subject: 'Blender 三维建模与渲染' },

  // ---------- 安全 ----------
  { name: '渗透测试', category: 'security', subject: '渗透测试流程，包括信息收集、漏洞验证、报告与修复建议', aliases: ['pentest', 'Web 渗透'] },
  { name: 'Web 安全', category: 'security', subject: 'OWASP Top 10 风险（注入、XSS、CSRF、越权）的原理与防护方案' },
  { name: '安全运维', category: 'security', subject: '主机与网络安全加固、基线核查、日志审计与告警处置' },
  { name: '等级保护合规', category: 'security', subject: '等保 2.0 定级备案、差距评估与整改落地', aliases: ['等保', 'ISO 27001'] },
  { name: '应急响应', category: 'security', subject: '安全事件应急处置，包括溯源分析、遏制清除与复盘' },
  { name: '密码学基础', category: 'security', subject: '对称/非对称加密、哈希与证书体系在业务中的正确使用' },
  { name: '代码审计', category: 'security', subject: '白盒代码审计与常见框架漏洞挖掘' },

  // ---------- 商务与增长 ----------
  { name: '用户增长', category: 'business', subject: '用户增长策略，覆盖拉新渠道、激活留存与活动 ROI 测算' },
  { name: '活动策划', category: 'business', subject: '线上线下活动策划与执行，含预算拆解、节奏排期与复盘' },
  { name: '内容运营', category: 'business', subject: '内容选题、发布节奏与账号矩阵运营，关注阅读、互动与转化指标' },
  { name: '电商运营', category: 'business', subject: '商品与详情页优化、大促节奏把控与 GMV 拆解' },
  { name: '社群运营', category: 'business', subject: '社群分层与 SOP 搭建，提升活跃度与付费转化' },
  { name: '渠道投放', category: 'business', subject: '信息流与搜索投放，掌握出价策略、素材迭代与转化成本优化', aliases: ['信息流', 'SEM'] },
  { name: '商务谈判', category: 'business', subject: '客户拜访、方案报价与合同条款谈判，能推进签约与回款' },
  { name: '客户关系管理', category: 'business', subject: '大客户分层维护与续约管理，关注满意度与流失预警', aliases: ['CRM', '大客户'] },
  { name: '市场调研', category: 'business', subject: '竞品与行业调研，输出市场规模、竞争格局与进入策略' },
  { name: '品牌策划', category: 'business', subject: '品牌定位、传播主题与 campaign 策划，统一对外表达' },
  { name: '销售管理', category: 'business', subject: '销售目标拆解、漏斗管理与团队激励，对回款负责' },
  { name: 'CRM 工具', category: 'business', subject: 'Salesforce / 纷享销客等 CRM 使用，把销售流程与预测数字化', aliases: ['Salesforce', '纷享销客'] },

  // ---------- 金融与财务 ----------
  { name: '财务建模', category: 'finance', subject: '三张表联动建模、DCF 与可比公司估值，能输出敏感性分析' },
  { name: '财务报表分析', category: 'finance', subject: '报表勾稽与盈利质量分析，能识别异常科目与现金流风险' },
  { name: '预算管理', category: 'finance', subject: '年度预算编制与滚动预测，做差异分析与成本控制' },
  { name: '审计', category: 'finance', subject: '审计程序执行、底稿编制与内控测试' },
  { name: '税务筹划', category: 'finance', subject: '增值税与企业所得税合规申报，合理适用税收优惠政策' },
  { name: '风险管理', category: 'finance', subject: '信用、市场与操作风险识别，建立限额与预警机制' },
  { name: '投资研究', category: 'finance', subject: '行业与公司基本面研究，撰写投资备忘录与尽调报告' },
  { name: 'Excel 高级', category: 'finance', subject: '透视表、Power Query 与财务函数建模，处理万行级数据', aliases: ['Excel'] },
  { name: '证券基金从业', category: 'finance', subject: '证券、基金从业资格与合规展业要求', aliases: ['证券从业', '基金从业'] },
  { name: 'CPA / CFA', category: 'finance', subject: 'CPA、CFA 知识体系与考试进度', aliases: ['CPA', 'CFA'] },

  // ---------- 法务与合规 ----------
  { name: '合同审查', category: 'legal', subject: '合同起草与审查，识别违约、知识产权与责任限制条款风险' },
  { name: '诉讼仲裁', category: 'legal', subject: '诉讼与仲裁案件全流程办理，含证据组织、庭审应对与执行' },
  { name: '公司法务', category: 'legal', subject: '公司治理、股权架构与投融资法律支持' },
  { name: '知识产权', category: 'legal', subject: '商标、专利、著作权申请与侵权维权' },
  { name: '合规体系', category: 'legal', subject: '数据合规、反商业贿赂与劳动用工合规体系搭建' },
  { name: '法律检索', category: 'legal', subject: '法规与裁判文书检索，输出可执行的法律意见书' },
  { name: '劳动法', category: 'legal', subject: '劳动合同、规章制度设计与劳动争议处理' },
  { name: '法律职业资格', category: 'legal', subject: '法律职业资格证与执业注册情况', aliases: ['法考'] },

  // ---------- 医疗与健康 ----------
  { name: '临床诊疗', category: 'medical', subject: '常见病与多发病诊疗规范，门诊与住院病历书写' },
  { name: '护理操作', category: 'medical', subject: '基础与专科护理操作、危重症监护与院感防控' },
  { name: '药学服务', category: 'medical', subject: '处方审核、用药指导与药物不良反应监测' },
  { name: '临床试验', category: 'medical', subject: 'GCP 规范下的试验方案执行、受试者管理与数据录入', aliases: ['GCP'] },
  { name: '医疗器械', category: 'medical', subject: '器械注册、临床评价与 ISO 13485 质量体系' },
  { name: '公共卫生', category: 'medical', subject: '流行病学调查、健康宣教与慢病管理' },
  { name: '执业资格', category: 'medical', subject: '执业医师 / 护士资格证与规范化培训经历', aliases: ['执业医师', '护士资格'] },
  { name: '医学统计', category: 'medical', subject: 'SPSS / R 医学统计与生存分析，能完成课题数据处理', aliases: ['SPSS'] },

  // ---------- 教育与教学 ----------
  { name: '教学设计', category: 'education', subject: '教学目标拆解、教案与课件设计，配套分层作业与评价' },
  { name: '课堂管理', category: 'education', subject: '班级经营与课堂节奏把控，关注学生参与度与差异' },
  { name: '课程研发', category: 'education', subject: '课程体系搭建、教材编写与知识点图谱梳理' },
  { name: '学科教学', category: 'education', subject: '学科知识体系与考点梳理，能给出针对性提分方案' },
  { name: '教育心理', category: 'education', subject: '学习动机与认知发展规律，因材施教与心理疏导' },
  { name: '在线教学', category: 'education', subject: '直播与录播课设计，熟练使用线上互动与作业工具' },
  { name: '教师资格', category: 'education', subject: '教师资格证、普通话等级与职称评审情况', aliases: ['教师资格证'] },
  { name: '教研课题', category: 'education', subject: '校本教研、公开课与课题申报结题' },

  // ---------- 学术与科研 ----------
  { name: '论文写作', category: 'research', subject: '中英文学术论文写作、投稿与审稿意见回复' },
  { name: '文献综述', category: 'research', subject: '系统性文献检索与综述，能定位研究空白' },
  { name: '实验设计', category: 'research', subject: '实验方案与对照设计、样本量估算与可重复性保障' },
  { name: '科研基金', category: 'research', subject: '国自然与省部级基金申报书撰写、预算与结题管理', aliases: ['国自然'] },
  { name: '学术报告', category: 'research', subject: '组会与国际会议口头报告、海报展示' },
  { name: '专利撰写', category: 'research', subject: '技术交底书与发明专利申请文件撰写' },
  { name: 'SCI / 核心期刊', category: 'research', subject: 'SCI、EI 与核心期刊发表经历', aliases: ['SCI', 'EI'] },
  { name: '科研伦理', category: 'research', subject: '伦理审查、数据管理与学术规范' },

  // ---------- 内容与创作 ----------
  { name: '文案写作', category: 'media', subject: '多体裁文案写作，标题、脚本与长图文的结构化表达' },
  { name: '短视频制作', category: 'media', subject: '选题、脚本、拍摄与剪辑全流程，关注完播与转化' },
  { name: '视频剪辑', category: 'media', subject: 'Premiere / Final Cut / 剪映剪辑、调色与字幕包装', aliases: ['Premiere', '剪映'] },
  { name: '直播运营', category: 'media', subject: '直播脚本、场控与转化话术设计' },
  { name: '图文排版', category: 'media', subject: '公众号与小红书图文排版、封面与视觉规范' },
  { name: '摄影', category: 'media', subject: '人像与产品摄影、布光与后期处理' },
  { name: '出镜表达', category: 'media', subject: '出镜口播、配音与普通话等级' },
  { name: '账号数据分析', category: 'media', subject: '平台后台数据复盘，粉丝画像与爆款归因' },

  // ---------- 组织与管理 ----------
  { name: '招聘配置', category: 'org', subject: '招聘渠道运营、结构化面试与人才画像' },
  { name: '绩效管理', category: 'org', subject: 'KPI / OKR 体系设计、绩效校准与面谈', aliases: ['OKR', 'KPI'] },
  { name: '薪酬福利', category: 'org', subject: '薪酬带宽设计、核算与个税社保合规' },
  { name: '员工关系', category: 'org', subject: '入离调转流程、劳动风险防控与员工关怀' },
  { name: '培训发展', category: 'org', subject: '培训体系搭建、课程开发与效果评估' },
  { name: '组织发展', category: 'org', subject: '组织架构诊断、编制规划与人才盘点' },
  { name: '行政统筹', category: 'org', subject: '办公行政、供应商管理与大型会议统筹' },
  { name: '公文写作', category: 'org', subject: '通知、请示、纪要等公文写作与流转规范' },
  { name: '团队管理', category: 'org', subject: '目标拆解、任务分配与团队梯队建设' },
  { name: '跨部门协作', category: 'org', subject: '跨职能项目推进、资源协调与冲突处理' },
  { name: '流程优化', category: 'org', subject: '业务流程梳理与 SOP 沉淀，用数据说明效率提升' },
  { name: '党建事务', category: 'org', subject: '党务流程、组织生活安排与材料报送' },

  // ---------- 通用 ----------
  { name: '技术文档写作', category: 'soft', subject: '技术方案与接口文档撰写，让评审与交接更省沟通成本' },
  { name: '英语', category: 'soft', subject: '英语读写，能直接查阅官方文档与技术资料', aliases: ['CET-6', '四六级'] },
  { name: '演讲与汇报', category: 'soft', subject: '面向管理层与客户的结构化汇报、路演与答辩' },
  { name: '商务写作', category: 'soft', subject: '方案、邮件与会议纪要等商务文本写作，结论先行' },
  { name: '结构化思维', category: 'soft', subject: '金字塔原理与 MECE 拆解，把复杂问题讲清楚' },
  { name: '办公自动化', category: 'soft', subject: 'Office / 飞书 / 钉钉高效协作，表格与流程自动化', aliases: ['Office', '飞书'] },
  { name: '跨文化沟通', category: 'soft', subject: '跨时区跨文化团队协作与冲突化解' },

  // ---------- 各职业补充 ----------
  { name: '数据埋点', category: 'product', subject: '埋点方案、指标口径与漏斗 / 留存分析', aliases: ['神策', 'GA'] },
  { name: '竞品分析', category: 'product', subject: '竞品拆解、差异化定位与机会点识别' },
  { name: 'A/B 测试', category: 'product', subject: '实验设计、样本量估算与结果显著性判断' },
  { name: '动效设计', category: 'design', subject: 'Principle / AE 动效演示与落地参数交付', aliases: ['AE', 'Principle'] },
  { name: '视觉排版', category: 'design', subject: '版式栅格、字体搭配与视觉层级控制' },
  { name: '设计交付', category: 'design', subject: '标注切图、开发走查与还原度验收' },
  { name: '软件工程', category: 'cs', subject: '需求到交付的生命周期、代码评审与质量保障实践' },
  { name: '信息安全基础', category: 'cs', subject: '常见攻击面、加密与认证机制的基本原理' },
  { name: 'Elasticsearch', category: 'middleware', subject: 'Elasticsearch 索引设计、分词与查询调优', aliases: ['ES'] },
  { name: '医患沟通', category: 'medical', subject: '病情告知、知情同意与纠纷预防沟通' },
  { name: '病历质控', category: 'medical', subject: '病历书写规范、环节质控与终末质控指标' },
  { name: '家校沟通', category: 'education', subject: '学情反馈、家长会组织与家校共育方案' },
  { name: '教学评价', category: 'education', subject: '命题阅卷、学情诊断与增值评价设计' },
  { name: '财务软件', category: 'finance', subject: '用友 / 金蝶 / SAP 账务处理与报表出具', aliases: ['用友', '金蝶', 'SAP'] },
  { name: '资金管理', category: 'finance', subject: '现金流预测、授信管理与票据结算' },
  { name: '数据合规', category: 'legal', subject: '个人信息保护、数据跨境传输与合规审计', aliases: ['个保法', 'GDPR'] },
  { name: '大客户销售', category: 'business', subject: 'KA 客户开拓、解决方案式销售与回款管理', aliases: ['KA'] },
  { name: '商务标书', category: 'business', subject: '招投标流程、标书撰写与述标答辩' },
  { name: '选题策划', category: 'media', subject: '热点追踪、选题库建设与内容排期' },
  { name: '版权与素材管理', category: 'media', subject: '素材授权、版权风险排查与资产库维护' },
  { name: '科研绘图', category: 'research', subject: 'Origin / GraphPad / Illustrator 图表规范与出版级出图', aliases: ['Origin', 'GraphPad'] }
]

export const TECH_INDEX: Record<string, TechItem> = Object.fromEntries(
  TECH_ITEMS.map((item) => [item.name, item])
)

/** 按分类分组，供 UI 渲染 */
export const TECH_BY_CATEGORY: Record<string, TechItem[]> = TECH_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = TECH_ITEMS.filter((t) => t.category === cat.id)
    return acc
  },
  {} as Record<string, TechItem[]>
)

export function findTech(name: string): TechItem | undefined {
  if (TECH_INDEX[name]) return TECH_INDEX[name]
  const lower = name.toLowerCase()
  return TECH_ITEMS.find(
    (t) => t.name.toLowerCase() === lower || (t.aliases ?? []).some((a) => a.toLowerCase() === lower)
  )
}
