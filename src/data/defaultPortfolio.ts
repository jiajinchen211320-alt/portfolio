import { PortfolioData } from '../types/portfolio';

export const DEFAULT_PORTFOLIO: PortfolioData = {
  themeColor: '#00B8A9',
  characterGender: 'male',
  hero: {
    eyebrow: 'C H E N   J I A J I N',
    titleStart: '陈佳进',
    titleAccent: '作品集',
    subtitle:
      '品牌视觉设计 / 广告创意文案 ｜ 数字媒体艺术 · 国家二级技师',
    ctaText: '查看落地项目',
    cards: [
      { id: 'c1', title: 'Hotel Tea Packaging', image: '/assets/showcase-01.jpg', slot: 0 },
      { id: 'c2', title: 'YANNA Product Range', image: '/assets/showcase-02.jpg', slot: 1 },
      { id: 'c3', title: 'Jingjian 3D Heritage', image: '/assets/showcase-03.jpg', slot: 2 },
      { id: 'c5', title: 'Kailan Macro Render', image: '/assets/showcase-04.jpg', slot: 3 },
      { id: 'c7', title: 'Icebucket Concept', image: '/assets/showcase-05.jpg', slot: 4 },
      { id: 'c6', title: 'Lantern Dark UI', image: '/assets/showcase-06.jpg', slot: 5 },
      { id: 'c4', title: 'Kailan Hero Bottle', image: '/assets/showcase-07.jpg', slot: 6 },
      { id: 'c8', title: 'Dining Editorial', image: '/assets/showcase-08.jpg', slot: 7 },
      { id: 'c9', title: 'Glassware Scenario', image: '/assets/showcase-09.jpg', slot: 8 },
      { id: 'c10', title: 'Conference Minimal', image: '/assets/showcase-10.jpg', slot: 9 },
      { id: 'c11', title: 'Editorial Story UI', image: '/assets/showcase-11.jpg', slot: 10 },
    ],
  },
  works: {
    title: '核心落地项目',
    subtitle: '点击卡片，查看实体品牌视觉与商业落地项目详情',
    items: [
      {
        id: 'w1',
        title: '赣春枫·江西小炒',
        subtitle: '品牌视觉 / 广告文案 · 泉州东海湾广场店',
        cover: '/assets/card-brand.svg',
        crop: { scale: 100, x: 50, y: 50 },
        media: [
          {
            id: 'm1',
            type: 'image',
            url: '/assets/card-brand.svg',
            caption: '实体餐饮品牌视觉延展与线下物料',
          },
        ],
        introPanel: {
          projectType: '实体餐饮品牌落地 · 泉州东海湾广场店',
          background:
            '围绕「复古烟火、鲜辣赣味」核心品牌主题，强化江西菜品类的视觉记忆点与进店氛围。',
          role: '负责门店品牌视觉延展与宣传文案撰写，配合餐饮空间设计完成线下传播物料落地。',
        },
      },
      {
        id: 'w2',
        title: '旺炉·东北阿东烧烤',
        subtitle: '品牌视觉 / 广告文案 · 泉州石狮店',
        cover: '/assets/card-portrait.svg',
        crop: { scale: 100, x: 50, y: 50 },
        media: [
          {
            id: 'm2',
            type: 'image',
            url: '/assets/card-portrait.svg',
            caption: '门店形象视觉与活动传播内容',
          },
        ],
        introPanel: {
          projectType: '实体餐饮品牌落地 · 泉州石狮店',
          background:
            '提炼东北烧烤品类的豪爽烟火气，实现门店视觉与传播文案的一体化表达。',
          role: '承担门店品牌视觉设计与广告文案输出，协同空间落地团队统筹门店形象呈现与活动传播内容。',
        },
      },
      {
        id: 'w3',
        title: '赣三样·江西大排档',
        subtitle: '品牌视觉 / 广告文案 · 泉州石狮金相店',
        cover: '/assets/card-product.svg',
        crop: { scale: 100, x: 50, y: 50 },
        media: [
          {
            id: 'm3',
            type: 'image',
            url: '/assets/card-product.svg',
            caption: '市井烟火定位视觉表达与传播标语',
          },
        ],
        introPanel: {
          projectType: '实体餐饮品牌落地 · 泉州石狮金相店',
          background:
            '聚焦「市井烟火与地域风味」定位，打造贴合大排档消费场景的视觉语言与传播标语，增强品牌差异化辨识度。',
          role: '负责项目品牌视觉表达与广告文案创作。',
        },
      },
      {
        id: 'w4',
        title: '南安市桃园杨梅商标设计',
        subtitle: '品牌标识 / 商标注册 · 乡村振兴农产品品牌',
        cover: '/assets/card-botanical.svg',
        crop: { scale: 100, x: 50, y: 50 },
        media: [
          {
            id: 'm4',
            type: 'image',
            url: '/assets/card-botanical.svg',
            caption: '泉州南安东田桃园村农产品商标设计与注册落地',
          },
        ],
        introPanel: {
          projectType: '乡村振兴农产品品牌 · 泉州南安东田桃园村',
          background:
            '以专业视觉识别赋能乡村农产品品牌化升级与对外推广。',
          role: '独立承接地方乡村振兴特色农产品品牌视觉建设，主导地域特色商标设计与商标注册落地。',
        },
      },
      {
        id: 'w5',
        title: '赛事竞赛作品集',
        subtitle: '国家级 / 省级技能大赛 · 学科艺术设计竞赛作品合集',
        cover: '/assets/card-uiux.svg',
        crop: { scale: 100, x: 50, y: 50 },
        media: [
          {
            id: 'm5',
            type: 'image',
            url: '/assets/card-uiux.svg',
            caption: '平面 / UI · 动态 / 3D · AI 辅助全链路创作能力',
          },
        ],
        introPanel: {
          projectType: '竞赛作品',
          background:
            '【职业技能大赛与公开征集】2025.08 世界职业院校技能大赛总决赛争夺赛「艺术设计」小组第七；2025.04 福建省职业院校技能大赛「视觉艺术设计」一等奖；2024.12 一带一路暨金砖国家技能大赛「数字视觉艺术」国赛二等奖；2024.11 第三届全国职业技能大赛福建赛区「平面设计技术」优胜奖；2024.10 第十届海峡两岸暨港澳技能大赛「广告艺术设计」一等奖；2025 厦门中山路辟筑 100 周年 LOGO 有奖征集入围奖；2024 福建省人才主题形象标识（LOGO）征集活动第二名。\n【学科与艺术设计竞赛】2026 中国大学生广告艺术节学院奖春季征集全国二等奖；2025 第四届中国传统文化复兴·二十四节气创作展（大雪）入选；2024 全国青年大学生数字国防教育创新创意大赛全国二等奖；2024 中国包装创意设计大赛全国三等奖；2024 东方设计奖全国高校创新设计大赛福建赛区二等奖；2024 首届铸剑国防“双拥杯”青年艺术创意大赛三等奖；2024 第六届香港新锐当代设计奖铜奖；2024 第五届新加坡金沙艺术设计大赛（SGADC）铜奖。',
          role: '设计工具：Photoshop / Illustrator / Figma / After Effects / Premiere Pro / Cinema 4D / 3ds Max；AI 辅助：Gemini / ChatGPT / Grok / Midjourney。',
        },
      },
    ],
  },
  about: {
    greeting: 'HELLO / 你好',
    prefix: '我是',
    name: '陈佳进',
    enTitle: 'CHEN JIAJIN',
    occupation: '品牌视觉设计 / 广告创意文案 ｜ 数字媒体艺术',
    bio: '「视觉设计 × 广告文案」复合型创作者，兼具广告设计与数字媒体艺术专业背景。具备实体餐饮及地方品牌线下商业落地实战经验，擅长将品牌定位、传播文案与视觉识别一体化表达；持有广告设计师（国家二级技师）与泉州市技术能手认证，屡获全国及省级视觉/广告技能大赛一、二等奖，熟练覆盖平面、动态、3D 及 AI 辅助创作工具链。',
    ctaPrimary: '查看核心项目',
    ctaSecondary: '联系我',
    avatar: '/assets/avatar-default.svg',
    statusBadge: {
      visible: true,
      tag: 'NOW',
      text: '福建泉州 · 开放合作交流',
    },
    notes: [
      { id: 'n1', text: '广告设计师（国家二级技师）', tint: 'teal' },
      { id: 'n2', text: '泉州市技术能手', tint: 'indigo' },
      { id: 'n3', text: '外观设计专利×1 · 著作权×3', tint: 'amber' },
      { id: 'n4', text: 'Ps / Ai / Figma / Ae / C4D / AI', tint: 'rose' },
    ],
  },
  experience: {
    eyebrow: 'EXPERIENCE & EDUCATION',
    enTitle: '经历与背景',
    subtitle: '工作实战 · 本专科教育 · 全国及省市级赛事荣誉',
    items: [
      {
        id: 'e1',
        period: '2025.09 — 2027.06',
        company: '福州工商学院',
        role: '数字媒体艺术（本科在读）',
        description:
          '培养方向与主修：视觉传达与数字媒体融合表达，主修品牌视觉设计、动态图形、影像后期、交互设计基础及用户体验基础。',
      },
      {
        id: 'e2',
        period: '2024.09 — 2025.06',
        company: '泉州撼山餐饮文化有限公司',
        role: '广告文案设计师',
        description:
          '负责公司旗下多品牌餐饮项目的广告文案策划与撰写，结合不同地域品类与客群特征提炼核心卖点；深度配合视觉及餐饮空间设计团队，完成门店日常宣传物料、活动传播内容及视觉延展的创意落地。',
      },
      {
        id: 'e3',
        period: '2020.09 — 2025.06',
        company: '泉州华光职业学院',
        role: '广告设计与制作（专科）',
        description:
          '培养方向与主修：平面视觉、广告文案与品牌物料落地，主修广告设计、字体与版式、包装设计、三大构成及商业广告文案。',
      },
      {
        id: 'e4',
        period: '2024.10 — 2025.08',
        company: '职业技能大赛与政府公开征集',
        role: '官方高规格赛项 ×5 · 城市征集 ×2',
        description:
          '2025.08 世界职业院校技能大赛总决赛争夺赛「艺术设计」 小组第七\n2025.04 福建省职业院校技能大赛「视觉艺术设计」 一等奖\n2024.12 一带一路暨金砖国家技能大赛「数字视觉艺术」国赛 二等奖\n2024.11 第三届全国职业技能大赛福建赛区「平面设计技术」 优胜奖\n2024.10 第十届海峡两岸暨港澳技能大赛「广告艺术设计」 一等奖\n2025 厦门中山路辟筑 100 周年 LOGO 有奖征集 入围奖\n2024 福建省人才主题形象标识（LOGO）征集活动 第二名',
      },
      {
        id: 'e5',
        period: '2024 — 2026',
        company: '学科与艺术设计竞赛',
        role: '全国 / 国际及省级设计竞赛获奖 ×8',
        description:
          '2026 中国大学生广告艺术节学院奖春季征集 全国二等奖\n2025 第四届中国传统文化复兴·二十四节气创作展（大雪） 入选\n2024 全国青年大学生数字国防教育创新创意大赛 全国二等奖\n2024 中国包装创意设计大赛 全国三等奖\n2024 东方设计奖全国高校创新设计大赛福建赛区 二等奖\n2024 首届铸剑国防“双拥杯”青年艺术创意大赛 三等奖\n2024 第六届香港新锐当代设计奖 铜奖\n2024 第五届新加坡金沙艺术设计大赛（SGADC） 铜奖',
      },
    ],
  },
  contact: {
    eyebrow: "LET'S TALK",
    headline: '视觉与文案一体，让品牌落地更有记忆点。',
    description:
      '坐标福建泉州（邮箱 a2193271699@126.com），欢迎联系交流品牌视觉设计、广告创意文案、三维动态制作或线下商业落地合作。',
    tags: [
      '福建泉州',
      '国家二级技师',
      '泉州市技术能手',
      'a2193271699@126.com',
    ],
    phone: '183-5952-0445',
    qrCode: '',
    qrCaption: '邮箱 a2193271699@126.com',
  },
  sections: [
    { id: 'hero', label: '首页', visible: true },
    { id: 'works', label: '核心项目', visible: true },
    { id: 'about', label: '关于我', visible: true },
    { id: 'experience', label: '经历背景', visible: true },
    { id: 'contact', label: '联系我', visible: true },
  ],
};
