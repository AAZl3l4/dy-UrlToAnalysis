const POSITIVE_WORDS = [
  '好', '棒', '赞', '喜欢', '爱', '优秀', '厉害', '牛', '不错', '支持',
  '加油', '感动', '开心', '幸福', '美好', '精彩', '完美', '漂亮', '帅', '酷',
  '可爱', '有趣', '搞笑', '哈哈', '强', '绝', '妙', '甜', '暖',
  '治愈', '温馨', '浪漫', '泪目', '破防', '上头', '心动', '惊艳', '震撼',
  '佩服', '崇拜', '羡慕', '向往', '期待', '推荐', '收藏', '关注', '转发', '分享',
  '正能量', '励志', '奋斗', '拼搏', '坚持', '勇敢', '自信', '阳光', '活力', '青春',
  '神仙', '宝藏', '绝绝子', 'yyds', '太好了', '太棒了', '太牛了', '真棒', '真好', '真香',
  '嘻嘻', '么么', '抱抱', '点赞', '比心', '爱心', '鲜花', '鼓掌', '欢呼',
  '长知识', '学到了', '涨知识', '开眼界', '太有才', '太厉害', '太美了', '太帅了', '太可爱', '太有趣',
  '好看', '好听', '好吃', '好玩', '好美', '好帅', '好可爱', '好有趣', '好厉害', '好棒',
  '顶', '给力', '霸气', '威武', '硬核', '靠谱', '实在', '良心', '厚道', '真诚',
  '友善', '温柔', '体贴', '细心', '周到', '专业', '敬业', '认真', '负责', '靠谱',
  '牛批', '牛逼', '牛掰', '炸裂', '封神', '天花板', '顶流', '王者', '巅峰', '极致',
  '舒适', '惬意', '享受', '满足', '充实', '踏实', '安心', '放心', '舒心', '顺心',
  '美滋滋', '乐开花', '笑死', '笑喷', '笑哭', '乐了', '乐翻', '乐坏', '乐翻天', '乐不可支',
  '爱了', '爱死', '爱惨', '超爱', '巨爱', '超赞', '巨赞', '超棒', '巨棒', '超好',
  '666', '6', 'nb', 'NB', 'NICE', 'nice', 'perfect', 'amazing', 'great', 'awesome',
  '牛人', '高手', '达人', '大佬', '大神', '师傅', '老师', '榜样', '楷模', '标杆',
  '有才', '有料', '有内涵', '有深度', '有品味', '有格调', '有气质', '有魅力', '有气场', '有实力',
  '干货', '实用', '管用', '好用', '有效', '高效', '靠谱', '稳', '稳了', '稳住',
  '冲', '加油', '奥利给', '干就完了', '冲冲冲', '冲鸭', '冲啊', '起飞', '升天', '暴富',
  '好运', '幸运', '福气', '福报', '善报', '善缘', '善举', '善心', '善行', '善念',
  '共赢', '互助', '团结', '齐心', '协力', '同心', '携手', '并肩', '同行', '相伴',
  '感恩', '感谢', '谢谢', '多谢', '谢了', '感激', '铭记', '珍惜', '珍重', '珍爱',
  '祝福', '祝愿', '祈愿', '祈福', '祈盼', '期望', '盼望', '渴望', '希望', '憧憬',
  '自豪', '骄傲', '光荣', '荣耀', '辉煌', '灿烂', '闪耀', '璀璨', '夺目', '耀眼',
  '优雅', '精致', '精美', '精良', '精品', '佳作', '杰作', '名作', '力作', '大作',
  '感人', '动容', '动心', '触动', '打动', '感染', '鼓舞', '激励', '振奋', '激昂',
  '舒服', '爽', '过瘾', '痛快', '畅快', '酣畅', '淋漓', '尽兴', '尽致', '极致',
  'nice', 'good', 'love', 'best', 'cool', 'super', 'wow', 'bravo', 'excellent', 'fantastic',
];

const NEGATIVE_WORDS = [
  '差', '烂', '垃圾', '讨厌', '恶心', '无聊', '失望', '骗', '假', '坑',
  '黑', '毒', '丑', '傻', '笨', '烦', '怒', '骂', '惨', '悲',
  '哭', '痛', '恨', '气', '怕', '忧', '愁', '苦', '难',
  '坏', '恶', '凶', '暴', '残', '酷', '冷', '淡', '漠',
  '低俗', '无趣', '无耻', '无赖', '无知', '无能', '无理', '无味',
  '呕吐', '反胃', '不适', '难受', '痛苦', '煎熬', '折磨', '崩溃', '绝望',
  '愤怒', '生气', '不满', '抱怨', '吐槽', '批评', '指责', '谴责', '控诉', '曝光',
  '造假', '欺骗', '诈骗', '忽悠', '套路', '割韭菜', '智商税', '虚假', '作假', '演戏',
  '太差', '太烂', '太假', '太坑', '太丑', '太恶心', '太无聊', '太失望', '太过分', '太离谱',
  '下头', '无语', '离谱', '抽象', '魔幻', '迷惑', '奇葩', '逆天', '炸裂', '绷不住',
  '恶心人', '膈应', '碍眼', '刺眼', '扎心', '伤人', '伤感情', '伤自尊', '伤天害理', '伤风败俗',
  '恶心心', '想吐', '呕', 'yue', 'ew', 'disgusting', 'gross',
  '不要脸', '厚颜无耻', '恬不知耻', '死皮赖脸', '赖皮', '耍赖', '耍横', '耍流氓', '耍无赖', '耍大牌',
  '装', '装逼', '装蒜', '装模作样', '装腔作势', '装嫩', '装傻', '装死', '装睡', '装糊涂',
  '虚伪', '做作', '矫情', '矫揉', '造作', '虚假', '虚情假意', '虚头巴脑', '虚有其表', '虚张声势',
  '双标', '道德绑架', 'PUA', 'pua', '精神控制', '洗脑', '带节奏', '节奏大师', '引战', '挑事',
  '杠精', '键盘侠', '喷子', '黑子', '水军', '僵尸粉', '刷评', '刷单', '刷屏', '灌水',
  '抄袭', '洗稿', '盗图', '盗视频', '搬运', '剽窃', '侵权', '仿冒', '山寨', '盗版',
  '标题党', '博眼球', '哗众取宠', '故弄玄虚', '故作高深', '故作姿态', '卖惨', '卖人设', '立人设', '翻车',
  '翻车', '塌房', '人设崩塌', '形象崩塌', '口碑崩塌', '信誉崩塌', '信任危机', '公关危机', '舆论危机', '形象受损',
  '封杀', '抵制', '举报', '投诉', '差评', '一星', '劝退', '避雷', '踩雷', '翻车',
  '恶心', '下头', '辣眼睛', '辣眼', '刺耳', '难听', '难看', '难吃', '难闻', '难受',
  '浪费', '浪费钱', '浪费时间', '浪费精力', '浪费感情', '浪费生命', '白费', '白瞎', '白搭', '白忙',
  '亏', '亏了', '亏大', '血亏', '血本无归', '赔本', '赔钱', '赔了', '上当', '上当受骗',
  '坑人', '坑爹', '坑货', '坑王', '天坑', '大坑', '巨坑', '神坑', '深坑', '无底洞',
  '割韭菜', '收智商税', '交智商税', '骗钱', '圈钱', '圈粉', '圈地', '圈套', '陷阱', '骗局',
  '傲慢', '偏见', '歧视', '鄙视', '蔑视', '轻视', '无视', '忽视', '漠视', '冷落',
  '冷漠', '冷血', '无情', '绝情', '薄情', '寡义', '忘恩', '负义', '背信', '弃义',
  '卑鄙', '下流', '下作', '龌龊', '肮脏', '污秽', '猥琐', '猥亵', '骚扰', '侵犯',
  '腐败', '贪污', '受贿', '行贿', '权色', '权钱', '暗箱', '黑幕', '内幕', '潜规则',
  '不公', '不平', '不义', '不仁', '不道德', '不厚道', '不地道', '不靠谱', '不负责', '不作为',
  '摆烂', '躺平', '内卷', '卷王', '卷死', '卷麻', '卷疯', '卷废', '卷没', '卷没完',
  '焦虑', '抑郁', '崩溃', '破防', 'emo', 'EMO', '丧', '颓', '萎', '蔫',
  '社死', '公开处刑', '丢人', '丢脸', '丢面', '丢份', '现眼', '出洋相', '闹笑话', '出丑',
  '离谱', '过分', '过火', '过头', '越界', '越线', '越轨', '出格', '过分', '失当',
  '无语', '无奈', '无力', '无助', '无望', '无解', '无药可救', '无可救药', '病入膏肓', '积重难返',
  'bad', 'worst', 'terrible', 'horrible', 'awful', 'ugly', 'fake', 'scam', 'trash', 'garbage',
];

const STOP_WORDS = new Set([
  '的', '了', '在', '是', '我', '有', '和', '就', '不', '人', '都', '一', '一个',
  '上', '也', '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好',
  '自己', '这', '他', '她', '它', '们', '那', '里', '什么', '吗', '吧', '啊', '呢',
  '哦', '哈', '嗯', '呀', '啦', '哎', '唉', '嘿', '哟', '么', '么么', '嘛',
  '被', '让', '给', '从', '把', '对', '向', '与', '而', '但', '或', '如果', '因为',
  '所以', '虽然', '但是', '不过', '然后', '可以', '这个', '那个', '这些', '那些',
  '还', '又', '再', '才', '已', '已经', '曾经', '正在', '将', '将要',
  '比', '更', '最', '非常', '特别', '真的', '真', '太', '超', '超级',
  '能', '得', '地', '之', '其', '等', '等等', '于', '中', '下',
  '时', '时候', '年', '月', '日', '点', '分', '秒',
  '多', '少', '大', '小', '长', '短', '高', '低', '远', '近',
  '做', '来', '去', '过', '起', '开', '出', '入', '回', '进',
  '想', '觉得', '认为', '知道', '看见', '听到', '感觉', '希望',
  '一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
  '百', '千', '万', '亿', '几', '第',
  '应该', '必须', '需要', '可能', '大概', '也许', '似乎',
  '就是', '还是', '只是', '只有', '不是', '没有',
]);

/**
 * 分析评论情感倾向
 * @param {Array} comments - 评论列表
 * @returns {object} 情感分析结果
 */
function analyzeSentiment(comments) {
  let positive = 0;
  let negative = 0;
  let neutral = 0;
  const details = [];

  for (const comment of comments) {
    const text = comment.text;
    let posScore = 0;
    let negScore = 0;

    for (const word of POSITIVE_WORDS) {
      if (text.includes(word)) posScore++;
    }
    for (const word of NEGATIVE_WORDS) {
      if (text.includes(word)) negScore++;
    }

    let sentiment;
    if (posScore > negScore) {
      positive++;
      sentiment = 'positive';
    } else if (negScore > posScore) {
      negative++;
      sentiment = 'negative';
    } else {
      neutral++;
      sentiment = 'neutral';
    }

    details.push({
      id: comment.id,
      text: comment.text,
      sentiment,
      posScore,
      negScore,
    });
  }

  const total = comments.length || 1;
  return {
    positive,
    negative,
    neutral,
    positiveRate: (positive / total * 100).toFixed(1),
    negativeRate: (negative / total * 100).toFixed(1),
    neutralRate: (neutral / total * 100).toFixed(1),
    details,
  };
}

/**
 * 提取中文文本中的词语（基于n-gram方法）
 * @param {string} text - 文本
 * @returns {Array} 词语列表
 */
function extractWords(text) {
  const cleaned = text.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '');
  const words = [];

  const chineseChars = cleaned.match(/[\u4e00-\u9fa5]+/g) || [];
  for (const segment of chineseChars) {
    if (segment.length >= 2) {
      for (let i = 0; i <= segment.length - 2; i++) {
        const bigram = segment.substring(i, i + 2);
        if (!STOP_WORDS.has(bigram) && !STOP_WORDS.has(bigram[0]) && !STOP_WORDS.has(bigram[1])) {
          words.push(bigram);
        }
      }
    }
    if (segment.length >= 3) {
      for (let i = 0; i <= segment.length - 3; i++) {
        const trigram = segment.substring(i, i + 3);
        words.push(trigram);
      }
    }
  }

  const englishWords = cleaned.match(/[a-zA-Z]{2,}/g) || [];
  for (const w of englishWords) {
    if (!STOP_WORDS.has(w.toLowerCase())) {
      words.push(w.toLowerCase());
    }
  }

  return words;
}

/**
 * 分析词频
 * @param {Array} comments - 评论列表
 * @returns {object} 词频分析结果
 */
function analyzeWordFrequency(comments) {
  const wordCount = new Map();

  for (const comment of comments) {
    const words = extractWords(comment.text);
    for (const word of words) {
      wordCount.set(word, (wordCount.get(word) || 0) + 1);
    }
  }

  const sorted = [...wordCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 100);

  return {
    topWords: sorted.map(([word, count]) => ({ word, count })),
    totalUniqueWords: wordCount.size,
  };
}

/**
 * 分析评论时间分布
 * @param {Array} comments - 评论列表
 * @returns {object} 时间分布分析结果
 */
function analyzeTimeDistribution(comments) {
  const hourDistribution = new Array(24).fill(0);
  const dateDistribution = {};
  const weekDistribution = new Array(7).fill(0);
  const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  for (const comment of comments) {
    if (!comment.create_time) continue;
    const date = new Date(comment.create_time * 1000);
    const hour = date.getHours();
    hourDistribution[hour]++;

    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    dateDistribution[dateStr] = (dateDistribution[dateStr] || 0) + 1;

    const day = date.getDay();
    weekDistribution[day]++;
  }

  const sortedDates = Object.entries(dateDistribution)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, count }));

  return {
    hourDistribution: hourDistribution.map((count, hour) => ({ hour: `${hour}:00`, count })),
    dateDistribution: sortedDates,
    weekDistribution: weekNames.map((name, i) => ({ day: name, count: weekDistribution[i] })),
  };
}

/**
 * 分析评论长度分布
 * @param {Array} comments - 评论列表
 * @returns {object} 长度分布分析结果
 */
function analyzeLengthDistribution(comments) {
  const ranges = [
    { label: '1-5字', min: 1, max: 5, count: 0 },
    { label: '6-10字', min: 6, max: 10, count: 0 },
    { label: '11-20字', min: 11, max: 20, count: 0 },
    { label: '21-50字', min: 21, max: 50, count: 0 },
    { label: '51-100字', min: 51, max: 100, count: 0 },
    { label: '100字以上', min: 101, max: Infinity, count: 0 },
  ];

  let totalLength = 0;
  let maxLength = 0;
  let minLength = Infinity;

  for (const comment of comments) {
    const len = comment.text.length;
    totalLength += len;
    if (len > maxLength) maxLength = len;
    if (len < minLength) minLength = len;

    for (const range of ranges) {
      if (len >= range.min && len <= range.max) {
        range.count++;
        break;
      }
    }
  }

  const total = comments.length || 1;
  return {
    distribution: ranges,
    averageLength: (totalLength / total).toFixed(1),
    maxLength: comments.length > 0 ? maxLength : 0,
    minLength: comments.length > 0 ? minLength : 0,
  };
}

/**
 * 分析活跃评论者
 * @param {Array} comments - 评论列表
 * @returns {object} 活跃用户分析结果
 */
function analyzeTopCommenters(comments) {
  const userStats = new Map();

  for (const comment of comments) {
    const uid = comment.user?.uid || 'unknown';
    const nickname = comment.user?.nickname || '匿名用户';
    const ipLabel = comment.user?.ip_label || '';

    if (!userStats.has(uid)) {
      userStats.set(uid, {
        uid,
        nickname,
        ipLabel,
        commentCount: 0,
        totalLikes: 0,
        totalReplies: 0,
      });
    }

    const stats = userStats.get(uid);
    stats.commentCount++;
    stats.totalLikes += comment.digg_count || 0;
    stats.totalReplies += comment.reply_comment_total || 0;
  }

  const byCount = [...userStats.values()]
    .sort((a, b) => b.commentCount - a.commentCount)
    .slice(0, 20);

  const byLikes = [...userStats.values()]
    .sort((a, b) => b.totalLikes - a.totalLikes)
    .slice(0, 20);

  return {
    topByCount: byCount,
    topByLikes: byLikes,
    uniqueUsers: userStats.size,
    avgCommentsPerUser: (comments.length / (userStats.size || 1)).toFixed(1),
  };
}

/**
 * 分析IP地域分布
 * @param {Array} comments - 评论列表
 * @returns {object} IP地域分布结果
 */
function analyzeIPDistribution(comments) {
  const ipCount = new Map();

  for (const comment of comments) {
    const ip = comment.user?.ip_label || '未知';
    ipCount.set(ip, (ipCount.get(ip) || 0) + 1);
  }

  const sorted = [...ipCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30);

  return {
    distribution: sorted.map(([ip, count]) => ({ ip, count })),
    uniqueLocations: ipCount.size,
  };
}

/**
 * 分析互动数据
 * @param {Array} comments - 评论列表
 * @returns {object} 互动分析结果
 */
function analyzeEngagement(comments) {
  let totalLikes = 0;
  let totalReplies = 0;
  let commentsWithReplies = 0;
  let commentsWithLikes = 0;

  const topLiked = [];
  const topReplied = [];

  for (const comment of comments) {
    const likes = comment.digg_count || 0;
    const replies = comment.reply_comment_total || 0;
    totalLikes += likes;
    totalReplies += replies;
    if (replies > 0) commentsWithReplies++;
    if (likes > 0) commentsWithLikes++;

    topLiked.push({ text: comment.text, likes, nickname: comment.user?.nickname });
    topReplied.push({ text: comment.text, replies, nickname: comment.user?.nickname });
  }

  topLiked.sort((a, b) => b.likes - a.likes);
  topReplied.sort((a, b) => b.replies - a.replies);

  const total = comments.length || 1;
  return {
    totalLikes,
    totalReplies,
    avgLikes: (totalLikes / total).toFixed(1),
    avgReplies: (totalReplies / total).toFixed(1),
    commentsWithRepliesRate: (commentsWithReplies / total * 100).toFixed(1),
    commentsWithLikesRate: (commentsWithLikes / total * 100).toFixed(1),
    topLiked: topLiked.slice(0, 10),
    topReplied: topReplied.slice(0, 10),
  };
}

/**
 * 执行全部分析
 * @param {Array} comments - 评论列表
 * @returns {object} 完整分析结果
 */
function fullAnalysis(comments) {
  return {
    sentiment: analyzeSentiment(comments),
    wordFrequency: analyzeWordFrequency(comments),
    timeDistribution: analyzeTimeDistribution(comments),
    lengthDistribution: analyzeLengthDistribution(comments),
    topCommenters: analyzeTopCommenters(comments),
    ipDistribution: analyzeIPDistribution(comments),
    engagement: analyzeEngagement(comments),
    totalComments: comments.length,
  };
}

module.exports = {
  analyzeSentiment,
  analyzeWordFrequency,
  analyzeTimeDistribution,
  analyzeLengthDistribution,
  analyzeTopCommenters,
  analyzeIPDistribution,
  analyzeEngagement,
  fullAnalysis,
};
