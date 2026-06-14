/* ═══════════════════════════════════════════════════════
   硅鱼时钟 — 任务拆分引擎
   关键词匹配 + 通用逻辑兜底
   ═══════════════════════════════════════════════════════ */

const SPLIT_TEMPLATES = {
  // 视频类
  video: {
    keywords: ['视频', 'vlog', '剪辑', '拍摄', '录制', '口播', 'up主', 'b站', '抖音', 'youtube', '短片', 'vlog'],
    steps: ['撰写脚本', '准备素材', '录制内容', '剪辑制作', '发布检查'],
  },
  // 文章类
  article: {
    keywords: ['文章', '写作', '博客', '公众号', '文案', '日记', '报告', '总结', '读书笔记', '方案', '策划'],
    steps: ['收集资料', '撰写大纲', '撰写内容', '修改润色', '发布检查'],
  },
  // 学习类
  study: {
    keywords: ['学习', '复习', '备考', '考试', '课程', '上课', '看书', '阅读', '做题', '练习', '记忆', '背诵'],
    steps: ['预习准备', '学习内容', '练习巩固', '复习总结'],
  },
  // 健身类
  fitness: {
    keywords: ['健身', '运动', '跑步', '瑜伽', '游泳', '锻炼', '训练', '减脂', '增肌', '拉伸'],
    steps: ['热身准备', '主要训练', '拉伸放松', '记录数据'],
  },
  // 编程类
  coding: {
    keywords: ['编程', '代码', '开发', '程序', '前端', '后端', 'bug', '调试', '部署', '上线', '功能', '组件'],
    steps: ['分析需求', '编码实现', '测试调试', '优化完善', '部署上线'],
  },
  // 设计类
  design: {
    keywords: ['设计', 'UI', '画图', '海报', 'PPT', '原型', 'figma', 'ps', '排版', '配色'],
    steps: ['搜集灵感', '草图设计', '细化制作', '修改完善', '导出交付'],
  },
  // 家务类
  housework: {
    keywords: ['打扫', '清洁', '整理', '收纳', '大扫除', '洗衣', '做饭', '洗碗', '拖地'],
    steps: ['准备工具', '分区清洁', '深度整理', '检查收尾'],
  },
};

/**
 * 拆分任务
 * @param {string} taskName - 用户输入的任务名
 * @returns {{steps: string[], template: string}} 拆分的环节列表 + 匹配的模板名
 */
function splitTask(taskName) {
  const lower = taskName.toLowerCase();

  // 关键词匹配
  let bestMatch = null;
  let bestScore = 0;

  for (const [templateName, template] of Object.entries(SPLIT_TEMPLATES)) {
    let score = 0;
    for (const kw of template.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        score += kw.length; // 更长关键词匹配权重更高
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = templateName;
    }
  }

  if (bestMatch && bestScore > 0) {
    return {
      steps: [...SPLIT_TEMPLATES[bestMatch].steps],
      template: bestMatch,
    };
  }

  // 通用逻辑兜底
  return {
    steps: ['准备阶段', '执行阶段', '检查阶段', '收尾阶段'],
    template: '通用',
  };
}

/**
 * 智能分配时间权重
 * 根据关键词判断复杂度，权重高的环节分配更多时间
 */
function smartAllocate(steps, totalMinutes) {
  const weights = steps.map(step => {
    const s = step.toLowerCase();
    // 高权重关键词（耗时多）
    if (s.includes('录制') || s.includes('剪辑') || s.includes('编码') ||
        s.includes('撰写') || s.includes('制作') || s.includes('训练') ||
        s.includes('学习') || s.includes('练习') || s.includes('设计') ||
        s.includes('细化')) {
      return 3;
    }
    // 中权重
    if (s.includes('准备') || s.includes('修改') || s.includes('调试') ||
        s.includes('测试') || s.includes('复习') || s.includes('整理') ||
        s.includes('执行')) {
      return 2;
    }
    // 低权重（收尾检查类）
    if (s.includes('发布') || s.includes('检查') || s.includes('收尾') ||
        s.includes('总结') || s.includes('交付') || s.includes('导出') ||
        s.includes('拉伸') || s.includes('记录')) {
      return 1;
    }
    return 2; // 默认
  });

  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let allocated = steps.map((_, i) => Math.round((weights[i] / totalWeight) * totalMinutes));

  // 微调使总和等于 totalMinutes
  let sum = allocated.reduce((a, b) => a + b, 0);
  let idx = 0;
  while (sum < totalMinutes && idx < allocated.length * 2) {
    allocated[idx % allocated.length]++;
    sum++;
    idx++;
  }
  while (sum > totalMinutes && idx < allocated.length * 2) {
    if (allocated[idx % allocated.length] > 1) {
      allocated[idx % allocated.length]--;
      sum--;
    }
    idx++;
  }

  return allocated;
}
