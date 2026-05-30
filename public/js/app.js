(function () {
  let currentTaskId = null;
  let allComments = [];
  let analysisData = null;
  let videoData = null;
  let displayedComments = 0;
  const COMMENTS_PER_PAGE = 30;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const sentimentLabels = { positive: '正面', negative: '负面', neutral: '中性' };
  const sentimentColors = { positive: '#4ade80', negative: '#f87171', neutral: '#94a3b8' };

  const chartInstances = {};

  /**
   * 初始化ECharts图表实例
   */
  function initChart(domId) {
    const dom = document.getElementById(domId);
    if (!dom) return null;
    if (chartInstances[domId]) {
      chartInstances[domId].dispose();
    }
    const chart = echarts.init(dom, 'dark');
    chartInstances[domId] = chart;
    return chart;
  }

  /**
   * 窗口大小变化时自适应图表
   */
  window.addEventListener('resize', () => {
    Object.values(chartInstances).forEach(c => c && c.resize());
  });

  /**
   * Cookie切换按钮
   */
  $('#cookieToggle').addEventListener('click', () => {
    const section = $('#cookieSection');
    section.classList.toggle('show');
  });

  /**
   * Tab切换
   */
  $$('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      $('#chartsTab').classList.toggle('hidden', tab !== 'charts');
      $('#commentsTab').classList.toggle('hidden', tab !== 'comments');
      $('#toplistTab').classList.toggle('hidden', tab !== 'toplist');
      setTimeout(() => {
        Object.values(chartInstances).forEach(c => c && c.resize());
      }, 100);
    });
  });

  /**
   * 开始抓取按钮
   */
  $('#fetchBtn').addEventListener('click', startFetch);

  /**
   * 回车触发
   */
  $('#urlInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') startFetch();
  });

  /**
   * 搜索和筛选
   */
  $('#commentSearch').addEventListener('input', () => { displayedComments = 0; renderComments(); });
  $('#sentimentFilter').addEventListener('change', () => { displayedComments = 0; renderComments(); });
  $('#sortFilter').addEventListener('change', () => { displayedComments = 0; renderComments(); });

  /**
   * 加载更多
   */
  $('#loadMoreBtn').addEventListener('click', () => renderComments(true));

  /**
   * 导出数据
   */
  $('#exportBtn').addEventListener('click', () => {
    if (!currentTaskId) return;
    window.location.href = `/api/export/${currentTaskId}`;
  });

  /**
   * 显示错误提示
   */
  function showError(title, message, showCookieHelp) {
    const errorHtml = `
      <div class="glass p-6 mb-6 fade-in border-l-4 border-red-500">
        <div class="flex items-start gap-4">
          <div class="text-3xl">❌</div>
          <div class="flex-1">
            <h3 class="text-lg font-semibold text-red-400 mb-2">${title}</h3>
            <p class="text-gray-300 mb-3">${message}</p>
            ${showCookieHelp ? `
              <div class="bg-black/30 rounded-xl p-4 mt-3">
                <h4 class="text-purple-400 font-medium mb-3">💡 如何获取抖音Cookie：</h4>
                <ol class="text-sm text-gray-400 space-y-2 list-decimal list-inside">
                  <li>在浏览器打开 <a href="https://www.douyin.com" target="_blank" class="text-purple-400 hover:text-purple-300">www.douyin.com</a> 并登录账号</li>
                  <li>按 <kbd class="bg-gray-700 px-1.5 py-0.5 rounded text-xs">F12</kbd> 打开开发者工具</li>
                  <li>切换到 <span class="text-purple-400">Network（网络）</span> 标签页</li>
                  <li>刷新页面，在请求列表中点击任意一个请求</li>
                  <li>在右侧找到 <span class="text-purple-400">Request Headers（请求头）</span></li>
                  <li>找到 <span class="text-purple-400">Cookie:</span> 这一行，复制整个值</li>
                  <li>粘贴到上方的"自定义Cookie"输入框中</li>
                </ol>
                <div class="mt-4 p-3 bg-purple-500/10 rounded-lg border border-purple-500/20">
                  <p class="text-xs text-gray-400">⚠️ 注意：Cookie包含敏感信息，请勿分享给他人。本工具仅在本地使用，不会上传到任何服务器。</p>
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
    $('#errorSection').innerHTML = errorHtml;
    $('#errorSection').classList.remove('hidden');
  }

  /**
   * 隐藏错误提示
   */
  function hideError() {
    $('#errorSection').classList.add('hidden');
    $('#errorSection').innerHTML = '';
  }

  /**
   * 启动抓取流程
   */
  async function startFetch() {
    const url = $('#urlInput').value.trim();
    if (!url) {
      showError('请输入链接', '请粘贴抖音分享链接后再开始分析', false);
      return;
    }

    hideError();
    const cookie = $('#cookieInput').value.trim();
    const btn = $('#fetchBtn');
    btn.disabled = true;
    btn.textContent = '处理中...';

    $('#progressSection').classList.remove('hidden');
    $('#resultSection').classList.add('hidden');
    updateProgress('正在提交请求...', 10);

    try {
      const resp = await fetch('/api/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, cookie: cookie || undefined }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        const needCookie = data.error?.includes('Cookie') || data.error?.includes('登录') || data.error?.includes('拦截') || data.error?.includes('验证');
        showError('请求失败', data.error || '请求失败，请稍后重试', needCookie);
        btn.disabled = false;
        btn.textContent = '开始分析';
        $('#progressSection').classList.add('hidden');
        return;
      }

      currentTaskId = data.taskId;
      updateProgress(`视频ID: ${data.awemeId}，正在抓取评论...`, 20);
      pollProgress();
    } catch (err) {
      showError('网络错误', err.message || '网络请求失败，请检查网络连接', false);
      btn.disabled = false;
      btn.textContent = '开始分析';
      $('#progressSection').classList.add('hidden');
    }
  }

  /**
   * 轮询任务进度
   */
  function pollProgress() {
    if (!currentTaskId) return;

    const interval = setInterval(async () => {
      try {
        const resp = await fetch(`/api/progress/${currentTaskId}`);
        const data = await resp.json();

        updateProgress(data.progress, estimateProgress(data.status, data.progress));

        if (data.status === 'done') {
          clearInterval(interval);
          await loadResult();
          $('#fetchBtn').disabled = false;
          $('#fetchBtn').textContent = '开始分析';
        } else if (data.status === 'error') {
          clearInterval(interval);
          const needCookie = data.error?.includes('Cookie') || data.error?.includes('登录') || data.error?.includes('拦截') || data.error?.includes('验证') || data.error?.includes('频率');
          showError('抓取出错', data.error, needCookie);
          $('#fetchBtn').disabled = false;
          $('#fetchBtn').textContent = '开始分析';
          $('#progressSection').classList.add('hidden');
        }
      } catch {
        clearInterval(interval);
      }
    }, 1500);
  }

  /**
   * 根据状态估算进度百分比
   */
  function estimateProgress(status, progressText) {
    if (status === 'fetching') {
      const match = progressText?.match(/已获取 (\d+) 条/);
      if (match) {
        return Math.min(20 + parseInt(match[1]) / 50, 85);
      }
      return 40;
    }
    if (status === 'analyzing') return 90;
    return 50;
  }

  /**
   * 更新进度条
   */
  function updateProgress(text, percent) {
    $('#progressText').textContent = text;
    $('#progressBar').style.width = Math.min(percent || 30, 95) + '%';
  }

  /**
   * 加载最终结果
   */
  async function loadResult() {
    try {
      const resp = await fetch(`/api/result/${currentTaskId}`);
      const data = await resp.json();

      allComments = data.comments || [];
      analysisData = data.analysis;
      videoData = data.video;
      displayedComments = 0;

      updateProgress('加载完成！', 100);

      if (allComments.length === 0) {
        showError('未获取到评论', '该视频可能没有评论，或者需要提供有效的Cookie才能访问评论数据', true);
        $('#progressSection').classList.add('hidden');
        $('#fetchBtn').disabled = false;
        $('#fetchBtn').textContent = '开始分析';
        return;
      }

      setTimeout(() => {
        $('#progressSection').classList.add('hidden');
        $('#resultSection').classList.remove('hidden');
        renderVideoInfo();
        renderStatsCards();
        renderAllCharts();
        renderComments();
        renderToplists();
      }, 500);
    } catch (err) {
      showError('加载结果失败', err.message, false);
    }
  }

  /**
   * 渲染视频信息
   */
  function renderVideoInfo() {
    if (!videoData) return;
    $('#videoTitle').textContent = videoData.title || '未知标题';
    $('#videoAuthor').innerHTML = `<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg> @${videoData.author || '未知'}`;
    $('#commentCount').innerHTML = `<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> ${videoData.comment_count || allComments.length} 评论`;
    $('#likeCount').innerHTML = `<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg> ${formatNumber(videoData.digg_count)}`;
    $('#shareCount').innerHTML = `<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg> ${formatNumber(videoData.share_count)} 分享`;

    if (videoData.cover) {
      const img = $('#videoCover');
      img.src = videoData.cover;
      img.classList.remove('hidden');
    }
  }

  /**
   * 渲染统计概览卡片
   */
  function renderStatsCards() {
    if (!analysisData) return;
    const a = analysisData;
    const cards = [
      { label: '总评论数', value: a.totalComments, icon: '💬', color: 'from-blue-500/20 to-cyan-500/20' },
      { label: '正面评论', value: `${a.sentiment.positiveRate}%`, icon: '😊', color: 'from-green-500/20 to-emerald-500/20' },
      { label: '独立用户', value: a.topCommenters.uniqueUsers, icon: '👥', color: 'from-purple-500/20 to-pink-500/20' },
      { label: '平均点赞', value: a.engagement.avgLikes, icon: '❤️', color: 'from-orange-500/20 to-red-500/20' },
      { label: '负面评论', value: `${a.sentiment.negativeRate}%`, icon: '😠', color: 'from-red-500/20 to-rose-500/20' },
      { label: '平均评论长度', value: `${a.lengthDistribution.averageLength}字`, icon: '📝', color: 'from-teal-500/20 to-cyan-500/20' },
      { label: '总点赞数', value: formatNumber(a.engagement.totalLikes), icon: '👍', color: 'from-yellow-500/20 to-amber-500/20' },
      { label: '地域数', value: a.ipDistribution.uniqueLocations, icon: '🌍', color: 'from-indigo-500/20 to-violet-500/20' },
    ];

    $('#statsCards').innerHTML = cards.map((c, i) => `
      <div class="stat-card p-5 fade-in" style="animation-delay:${i * 0.05}s">
        <div class="text-2xl mb-2">${c.icon}</div>
        <div class="text-2xl font-bold text-white mb-1">${c.value}</div>
        <div class="text-sm text-gray-400">${c.label}</div>
      </div>
    `).join('');
  }

  /**
   * 渲染所有图表
   */
  function renderAllCharts() {
    if (!analysisData) return;
    renderSentimentChart();
    renderWordCloud();
    renderHourChart();
    renderDateChart();
    renderLengthChart();
    renderIPChart();
    renderWeekChart();
    renderTopWordsChart();
  }

  /**
   * 情感分析饼图
   */
  function renderSentimentChart() {
    const chart = initChart('sentimentChart');
    if (!chart) return;
    const s = analysisData.sentiment;
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: 10, textStyle: { color: '#aaa' } },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['50%', '45%'],
        avoidLabelOverlap: true,
        itemStyle: { borderRadius: 8, borderColor: '#0a0a1a', borderWidth: 3 },
        label: { show: true, color: '#ccc', formatter: '{b}\n{d}%' },
        data: [
          { value: s.positive, name: '正面', itemStyle: { color: '#4ade80' } },
          { value: s.negative, name: '负面', itemStyle: { color: '#f87171' } },
          { value: s.neutral, name: '中性', itemStyle: { color: '#94a3b8' } },
        ],
      }],
    });
  }

  /**
   * 词云图
   */
  function renderWordCloud() {
    const chart = initChart('wordCloudChart');
    if (!chart) return;
    const words = analysisData.wordFrequency.topWords.slice(0, 80).map(w => ({
      name: w.word,
      value: w.count,
    }));
    chart.setOption({
      backgroundColor: 'transparent',
      series: [{
        type: 'wordCloud',
        shape: 'circle',
        left: 'center',
        top: 'center',
        width: '90%',
        height: '90%',
        sizeRange: [14, 60],
        rotationRange: [-45, 45],
        rotationStep: 15,
        gridSize: 8,
        drawOutOfBound: false,
        textStyle: {
          fontFamily: 'Noto Sans SC',
          fontWeight: 'bold',
          color: function () {
            const colors = ['#667eea', '#764ba2', '#f093fb', '#4ade80', '#f87171', '#fbbf24', '#34d399', '#a78bfa', '#fb923c', '#38bdf8'];
            return colors[Math.floor(Math.random() * colors.length)];
          },
        },
        emphasis: { textStyle: { shadowBlur: 10, shadowColor: 'rgba(102,126,234,0.5)' } },
        data: words,
      }],
    });
  }

  /**
   * 小时分布图
   */
  function renderHourChart() {
    const chart = initChart('hourChart');
    if (!chart) return;
    const data = analysisData.timeDistribution.hourDistribution;
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'category',
        data: data.map(d => d.hour),
        axisLabel: { color: '#888', interval: 2 },
        axisLine: { lineStyle: { color: '#333' } },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#888' },
        splitLine: { lineStyle: { color: '#1a1a2e' } },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.count),
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#667eea' },
            { offset: 1, color: '#764ba2' },
          ]),
        },
        emphasis: { itemStyle: { color: '#a78bfa' } },
      }],
    });
  }

  /**
   * 日期分布图
   */
  function renderDateChart() {
    const chart = initChart('dateChart');
    if (!chart) return;
    const data = analysisData.timeDistribution.dateDistribution;
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'category',
        data: data.map(d => d.date),
        axisLabel: { color: '#888', rotate: 30 },
        axisLine: { lineStyle: { color: '#333' } },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#888' },
        splitLine: { lineStyle: { color: '#1a1a2e' } },
      },
      series: [{
        type: 'line',
        data: data.map(d => d.count),
        smooth: true,
        lineStyle: { color: '#667eea', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(102,126,234,0.3)' },
            { offset: 1, color: 'rgba(102,126,234,0.02)' },
          ]),
        },
        itemStyle: { color: '#667eea' },
      }],
    });
  }

  /**
   * 评论长度分布图
   */
  function renderLengthChart() {
    const chart = initChart('lengthChart');
    if (!chart) return;
    const data = analysisData.lengthDistribution.distribution;
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: 10, textStyle: { color: '#aaa' } },
      series: [{
        type: 'pie',
        radius: ['35%', '65%'],
        center: ['50%', '45%'],
        roseType: 'area',
        itemStyle: { borderRadius: 6, borderColor: '#0a0a1a', borderWidth: 2 },
        label: { color: '#ccc' },
        data: data.map((d, i) => ({
          value: d.count,
          name: d.label,
          itemStyle: {
            color: ['#667eea', '#764ba2', '#f093fb', '#4ade80', '#fbbf24', '#f87171'][i],
          },
        })),
      }],
    });
  }

  /**
   * IP地域分布图
   */
  function renderIPChart() {
    const chart = initChart('ipChart');
    if (!chart) return;
    const data = analysisData.ipDistribution.distribution.slice(0, 15);
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 80, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#888' },
        splitLine: { lineStyle: { color: '#1a1a2e' } },
      },
      yAxis: {
        type: 'category',
        data: data.map(d => d.ip).reverse(),
        axisLabel: { color: '#aaa' },
        axisLine: { lineStyle: { color: '#333' } },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.count).reverse(),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#667eea' },
            { offset: 1, color: '#f093fb' },
          ]),
        },
      }],
    });
  }

  /**
   * 星期分布图
   */
  function renderWeekChart() {
    const chart = initChart('weekChart');
    if (!chart) return;
    const data = analysisData.timeDistribution.weekDistribution;
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'category',
        data: data.map(d => d.day),
        axisLabel: { color: '#888' },
        axisLine: { lineStyle: { color: '#333' } },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#888' },
        splitLine: { lineStyle: { color: '#1a1a2e' } },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.count),
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
          color: function (params) {
            const colors = ['#f87171', '#fbbf24', '#4ade80', '#34d399', '#38bdf8', '#a78bfa', '#f093fb'];
            return colors[params.dataIndex];
          },
        },
      }],
    });
  }

  /**
   * 高频词Top20柱状图
   */
  function renderTopWordsChart() {
    const chart = initChart('topWordsChart');
    if (!chart) return;
    const data = analysisData.wordFrequency.topWords.slice(0, 20);
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 80, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#888' },
        splitLine: { lineStyle: { color: '#1a1a2e' } },
      },
      yAxis: {
        type: 'category',
        data: data.map(d => d.word).reverse(),
        axisLabel: { color: '#aaa' },
        axisLine: { lineStyle: { color: '#333' } },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.count).reverse(),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#4ade80' },
            { offset: 1, color: '#34d399' },
          ]),
        },
      }],
    });
  }

  /**
   * 渲染评论列表
   */
  function renderComments(append) {
    if (!allComments.length) return;

    const search = $('#commentSearch').value.trim().toLowerCase();
    const sentimentFilter = $('#sentimentFilter').value;
    const sortFilter = $('#sortFilter').value;

    let filtered = [...allComments];

    if (search) {
      filtered = filtered.filter(c => c.text.toLowerCase().includes(search));
    }

    if (sentimentFilter !== 'all' && analysisData?.sentiment?.details) {
      const sentimentMap = {};
      analysisData.sentiment.details.forEach(d => { sentimentMap[d.id] = d.sentiment; });
      filtered = filtered.filter(c => sentimentMap[c.id] === sentimentFilter);
    }

    if (sortFilter === 'likes') {
      filtered.sort((a, b) => (b.digg_count || 0) - (a.digg_count || 0));
    } else if (sortFilter === 'replies') {
      filtered.sort((a, b) => (b.reply_comment_total || 0) - (a.reply_comment_total || 0));
    } else if (sortFilter === 'time') {
      filtered.sort((a, b) => (b.create_time || 0) - (a.create_time || 0));
    }

    if (!append) {
      displayedComments = 0;
      $('#commentsList').innerHTML = '';
    }

    const start = displayedComments;
    const end = Math.min(start + COMMENTS_PER_PAGE, filtered.length);
    const page = filtered.slice(start, end);

    const sentimentMap = {};
    if (analysisData?.sentiment?.details) {
      analysisData.sentiment.details.forEach(d => { sentimentMap[d.id] = d.sentiment; });
    }

    const html = page.map(c => {
      const sentiment = sentimentMap[c.id] || 'neutral';
      const time = c.create_time ? new Date(c.create_time * 1000).toLocaleString('zh-CN') : '';
      const repliesHtml = (c.reply_list || []).slice(0, 3).map(r => `
        <div class="ml-8 mt-2 pl-3 border-l-2 border-purple-500/20 text-sm">
          <span class="text-purple-300">${r.user?.nickname || '匿名'}</span>
          <span class="text-gray-400 mx-1">:</span>
          <span class="text-gray-300">${escapeHtml(r.text)}</span>
          <span class="text-gray-600 ml-2">❤️ ${r.digg_count || 0}</span>
        </div>
      `).join('');
      const moreReplies = (c.reply_comment_total || 0) > 3
        ? `<div class="ml-8 mt-1 text-xs text-purple-400">还有 ${c.reply_comment_total - 3} 条回复...</div>`
        : '';

      return `
        <div class="comment-item fade-in">
          <div class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-xs text-white font-bold flex-shrink-0">
              ${(c.user?.nickname || '?')[0]}
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-purple-300 font-medium text-sm">${escapeHtml(c.user?.nickname || '匿名')}</span>
                ${c.user?.ip_label ? `<span class="text-xs text-gray-500 bg-white/5 px-2 py-0.5 rounded">${c.user.ip_label}</span>` : ''}
                <span class="text-xs px-1.5 py-0.5 rounded ${sentiment === 'positive' ? 'bg-green-500/10 text-green-400' : sentiment === 'negative' ? 'bg-red-500/10 text-red-400' : 'bg-gray-500/10 text-gray-400'}">${sentimentLabels[sentiment]}</span>
              </div>
              <p class="text-gray-200 mt-1 text-sm leading-relaxed break-words">${escapeHtml(c.text)}</p>
              <div class="flex items-center gap-4 mt-2 text-xs text-gray-500">
                <span>❤️ ${c.digg_count || 0}</span>
                <span>💬 ${c.reply_comment_total || 0}</span>
                <span>${time}</span>
              </div>
              ${repliesHtml}
              ${moreReplies}
            </div>
          </div>
        </div>
      `;
    }).join('');

    $('#commentsList').insertAdjacentHTML('beforeend', html);
    displayedComments = end;

    const loadMoreWrap = $('#loadMoreWrap');
    if (displayedComments < filtered.length) {
      loadMoreWrap.classList.remove('hidden');
      $('#loadMoreBtn').textContent = `加载更多 (${filtered.length - displayedComments} 条剩余)`;
    } else {
      loadMoreWrap.classList.add('hidden');
    }
  }

  /**
   * 渲染排行榜
   */
  function renderToplists() {
    if (!analysisData) return;
    renderTopCommentersChart();
    renderTopLikedUsersChart();
    renderTopLikedCommentsList();
    renderTopRepliedCommentsList();
  }

  /**
   * 最多评论用户图表
   */
  function renderTopCommentersChart() {
    const chart = initChart('topCommentersChart');
    if (!chart) return;
    const data = analysisData.topCommenters.topByCount.slice(0, 10);
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 90, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#888' },
        splitLine: { lineStyle: { color: '#1a1a2e' } },
      },
      yAxis: {
        type: 'category',
        data: data.map(d => d.nickname).reverse(),
        axisLabel: { color: '#aaa', width: 80, overflow: 'truncate' },
        axisLine: { lineStyle: { color: '#333' } },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.commentCount).reverse(),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#667eea' },
            { offset: 1, color: '#764ba2' },
          ]),
        },
      }],
    });
  }

  /**
   * 最多获赞用户图表
   */
  function renderTopLikedUsersChart() {
    const chart = initChart('topLikedUsersChart');
    if (!chart) return;
    const data = analysisData.topCommenters.topByLikes.slice(0, 10);
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 90, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#888' },
        splitLine: { lineStyle: { color: '#1a1a2e' } },
      },
      yAxis: {
        type: 'category',
        data: data.map(d => d.nickname).reverse(),
        axisLabel: { color: '#aaa', width: 80, overflow: 'truncate' },
        axisLine: { lineStyle: { color: '#333' } },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.totalLikes).reverse(),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#f093fb' },
            { offset: 1, color: '#f87171' },
          ]),
        },
      }],
    });
  }

  /**
   * 最多点赞评论列表
   */
  function renderTopLikedCommentsList() {
    const data = analysisData.engagement.topLiked;
    $('#topLikedComments').innerHTML = data.map((c, i) => `
      <div class="flex items-start gap-3 p-3 rounded-lg bg-white/3 hover:bg-white/5 transition-colors">
        <span class="text-lg font-bold ${i < 3 ? 'text-yellow-400' : 'text-gray-500'}">#${i + 1}</span>
        <div class="flex-1 min-w-0">
          <p class="text-gray-200 text-sm break-words">${escapeHtml(c.text)}</p>
          <div class="flex items-center gap-3 mt-1 text-xs text-gray-500">
            <span>${escapeHtml(c.nickname || '匿名')}</span>
            <span>❤️ ${c.likes}</span>
          </div>
        </div>
      </div>
    `).join('');
  }

  /**
   * 最多回复评论列表
   */
  function renderTopRepliedCommentsList() {
    const data = analysisData.engagement.topReplied;
    $('#topRepliedComments').innerHTML = data.map((c, i) => `
      <div class="flex items-start gap-3 p-3 rounded-lg bg-white/3 hover:bg-white/5 transition-colors">
        <span class="text-lg font-bold ${i < 3 ? 'text-yellow-400' : 'text-gray-500'}">#${i + 1}</span>
        <div class="flex-1 min-w-0">
          <p class="text-gray-200 text-sm break-words">${escapeHtml(c.text)}</p>
          <div class="flex items-center gap-3 mt-1 text-xs text-gray-500">
            <span>${escapeHtml(c.nickname || '匿名')}</span>
            <span>💬 ${c.replies}</span>
          </div>
        </div>
      </div>
    `).join('');
  }

  /**
   * 格式化数字
   */
  function formatNumber(num) {
    if (!num) return '0';
    if (num >= 10000) return (num / 10000).toFixed(1) + '万';
    return num.toLocaleString();
  }

  /**
   * HTML转义
   */
  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
})();