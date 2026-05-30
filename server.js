const express = require('express');
const cors = require('cors');
const path = require('path');
const { fetchAllComments } = require('./lib/fetch_runner');
const { fullAnalysis } = require('./lib/analyzer');
const axios = require('axios');

process.on('uncaughtException', (err) => {
  console.error('未捕获异常:', err.message);
});

process.on('unhandledRejection', (err) => {
  console.error('未处理的Promise拒绝:', err?.message || err);
});

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const taskStore = new Map();

/**
 * 解析抖音分享链接获取视频ID
 */
async function resolveShareLink(shareUrl) {
  const cleanedUrl = shareUrl.trim();
  const awemeIdMatch = cleanedUrl.match(/\/video\/(\d+)/);
  if (awemeIdMatch) {
    return awemeIdMatch[1];
  }

  try {
    const response = await axios.get(cleanedUrl, {
      maxRedirects: 0,
      validateStatus: (status) => status >= 200 && status < 400,
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
    });
  } catch (error) {
    if (error.response) {
      const location = error.response.headers?.location || '';
      const match = location.match(/\/video\/(\d+)/);
      if (match) {
        return match[1];
      }
    }
  }

  try {
    const response = await axios.get(cleanedUrl, {
      maxRedirects: 5,
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
    });
    const finalUrl = response.request?.res?.responseUrl || '';
    const match = finalUrl.match(/\/video\/(\d+)/);
    if (match) {
      return match[1];
    }
  } catch {}

  throw new Error('无法从链接中解析出视频ID，请使用完整的视频链接');
}

/**
 * 启动评论抓取任务
 */
app.post('/api/fetch', async (req, res) => {
  try {
    const { url, cookie } = req.body;
    if (!url) {
      return res.status(400).json({ error: '请提供抖音分享链接' });
    }

    let awemeId;
    try {
      awemeId = await resolveShareLink(url);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }

    const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    taskStore.set(taskId, {
      status: 'fetching',
      progress: '正在启动浏览器...',
      result: null,
      error: null,
    });

    res.json({ taskId, awemeId });

    fetchAllComments(awemeId, (msg) => {
      const task = taskStore.get(taskId);
      if (task) {
        task.progress = msg;
      }
    }, cookie).then((result) => {
      const task = taskStore.get(taskId);
      if (task) {
        task.status = 'analyzing';
        task.progress = '正在分析评论数据...';

        try {
          const analysis = fullAnalysis(result.comments);
          task.status = 'done';
          task.progress = '分析完成！';
          task.result = {
            video: result.video,
            comments: result.comments,
            analysis,
            total: result.total,
          };
        } catch (err) {
          task.status = 'done';
          task.progress = '抓取完成但分析出错';
          task.result = {
            video: result.video,
            comments: result.comments,
            analysis: null,
            total: result.total,
          };
        }
      }
    }).catch((err) => {
      console.error('抓取失败:', err.message);
      const task = taskStore.get(taskId);
      if (task) {
        task.status = 'error';
        task.error = err.message;
      }
    });
  } catch (error) {
    console.error('请求处理失败:', error.message);
    res.status(500).json({ error: error.message });
  }
});

/**
 * 查询任务进度
 */
app.get('/api/progress/:taskId', (req, res) => {
  const task = taskStore.get(req.params.taskId);
  if (!task) {
    return res.status(404).json({ error: '任务不存在' });
  }
  res.json({
    status: task.status,
    progress: task.progress,
    error: task.error,
  });
});

/**
 * 获取任务结果
 */
app.get('/api/result/:taskId', (req, res) => {
  const task = taskStore.get(req.params.taskId);
  if (!task) {
    return res.status(404).json({ error: '任务不存在' });
  }
  if (task.status !== 'done') {
    return res.status(400).json({ error: '任务尚未完成', status: task.status });
  }
  res.json(task.result);
});

/**
 * 导出评论数据为JSON
 */
app.get('/api/export/:taskId', (req, res) => {
  const task = taskStore.get(req.params.taskId);
  if (!task || task.status !== 'done') {
    return res.status(404).json({ error: '结果不存在' });
  }
  const filename = `douyin_comments_${task.result.video.aweme_id || 'export'}.json`;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
  res.json(task.result);
});

app.listen(PORT, () => {
  console.log(`🚀 抖音评论分析工具已启动: http://localhost:${PORT}`);
});