# ResumeBundle JSON Schema Contract

`scripts/export-deliverables.cjs` consumes a single UTF-8 JSON file following the `ResumeBundle` structure below.

```json
{
  "meta": {
    "targetRole": "AI 产品经理",
    "industry": "企业服务 / SaaS",
    "companyType": "头部大厂 (10000人以上 · 已上市)",
    "jobStage": "社招-中级 (3-5年工作经验 · 核心骨干)",
    "optimizeStyle": "concise"
  },
  "jdAnalysis": {
    "responsibilities": ["核心职责 1", "核心职责 2"],
    "hardRequirements": ["硬性要求 1", "硬性要求 2"],
    "implicitRequirements": ["结合企业规模与求职阶段推导的隐性要求 1"],
    "keywords": ["关键词1", "关键词2"],
    "idealCandidate": "理想候选人画像综述",
    "coreCompetencies": [
      {
        "name": "能力名称",
        "importance": "high",
        "description": "评估维度与落地要求说明（importance 取值: high | medium | low）"
      }
    ]
  },
  "diagnosis": {
    "overallScore": 78,
    "dimensionScores": [
      { "dimension": "岗位匹配度", "score": 80, "comment": "具体诊断点评" },
      { "dimension": "经历表达", "score": 75, "comment": "具体诊断点评" },
      { "dimension": "关键词覆盖", "score": 72, "comment": "具体诊断点评" },
      { "dimension": "结构完整性", "score": 85, "comment": "具体诊断点评" },
      { "dimension": "差异化亮点", "score": 78, "comment": "具体诊断点评" }
    ],
    "mainIssues": ["主要短板问题 1", "主要短板问题 2"],
    "prioritySuggestions": ["最高优修改建议 1", "最高优修改建议 2"]
  },
  "matchItems": [
    {
      "jdRequirement": "JD 具体要求项",
      "resumeEvidence": "原简历对应支撑证据（无则写“原简历暂无直接描述”）",
      "evidenceStrength": "strong",
      "needsSupplement": false,
      "optimizationSuggestion": "针对性强化建议（evidenceStrength 取值: strong | medium | weak | none）"
    }
  ],
  "optimizedItems": [
    {
      "id": "opt-1",
      "section": "工作经历",
      "before": "原简历中的原始句子（若系追问新增则写“（追问补充新增）”）",
      "after": "STAR 重构后的高含金量句子",
      "reason": "为何这样改、如何呼应目标 JD 与公司偏好",
      "riskWarning": "面试官可能追问的口径或防夸大核实提醒"
    }
  ],
  "finalResume": {
    "personalInfo": {
      "name": "候选人姓名",
      "email": "email@example.com",
      "phone": "138-0000-0000",
      "location": "城市",
      "avatarUrl": ""
    },
    "jobIntent": "AI 产品经理 | 企业服务 / SaaS",
    "summary": "3-4 句精炼职业摘要，突出核心年限、领域专长与代表性量化成果。",
    "coreSkills": ["核心能力标签 1", "核心能力标签 2"],
    "workExperience": [
      {
        "company": "公司名称",
        "role": "职位名称",
        "period": "2022.07 - 至今",
        "bullets": [
          "重构后的 STAR 业绩描述 1",
          "重构后的 STAR 业绩描述 2"
        ]
      }
    ],
    "projectExperience": [
      {
        "name": "项目名称",
        "role": "担任角色",
        "period": "2023.03 - 2023.11",
        "bullets": [
          "重构后的项目难点与量化产出 1"
        ]
      }
    ],
    "skillsAndTools": ["工具/技术 1", "工具/技术 2"],
    "education": {
      "school": "毕业院校",
      "degree": "专业 · 学历",
      "period": "2017.09 - 2021.06"
    }
  },
  "englishResume": {
    "personalInfo": {
      "name": "Candidate Name",
      "email": "email@example.com",
      "phone": "+86 138-0000-0000",
      "location": "Beijing, China"
    },
    "jobIntent": "Senior AI Product Manager",
    "summary": "Results-driven AI Product Manager with ...",
    "coreSkills": ["LLM Application Design", "RAG & Agent Workflows"],
    "workExperience": [],
    "projectExperience": [],
    "skillsAndTools": ["Figma", "SQL", "Python", "LangChain"],
    "education": {
      "school": "University Name",
      "degree": "B.S. in Computer Science",
      "period": "2017.09 - 2021.06"
    }
  },
  "interviewPrep": {
    "selfIntroduction": "1-3 分钟结构化面试自我介绍逐字稿",
    "likelyQuestions": [
      {
        "question": "预测高频追问问题（建议共 10 题，含 2-3 题针对公司规模/动机的考察）",
        "suggestedAnswer": "高分回答思路与话术框架",
        "evidenceNeeded": ["建议提前准备的支撑材料或数据口径"]
      }
    ],
    "evidenceToPrepare": ["面试前需准备的作品/数据清单"],
    "possibleExaggerations": ["易被质疑夸大或需主动澄清边界的表述"],
    "dataToSupplement": ["建议口头补充的业务背景数据"]
  }
}
```

> **Note**: `englishResume` is optional (include when targeting foreign companies / MNCs or when requested). If `--bundle` passes a bare `FinalResume` object (without `jdAnalysis`/`diagnosis`), `export-deliverables.cjs` still exports the resume PDF, HTML, DOCX, and TXT cleanly!
