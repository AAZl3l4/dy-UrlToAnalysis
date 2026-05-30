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
  const sentimentColors = { positive: '#34c759', negative: '#ff3b30', neutral: '#8e8e93' };

  const chartInstances = {};

  const accentColor = '#0071E3';
  const appleColors = ['#0071E3', '#34c759', '#ff9500', '#ff3b30', '#af52de', '#5ac8fa', '#ff2d55', '#30d158', '#ffcc00', '#64d2ff'];

  /**
   * 初始化 IntersectionObserver 实现滚动渐显
   */
  function setupRevealObserver() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    $$('.reveal').forEach(el => observer.observe(el));
  }

  /**
   * 初始化ECharts图表实例
   */
  function initChart(domId) {
    const dom = document.getElementById(domId);
    if (!dom) return null;
    if (chartInstances[domId]) {
      chartInstances[domId].dispose();
    }
    const chart = echarts.init(dom);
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
    const arrow = $('#cookieArrow');
    const isOpen = section.classList.toggle('open');
    arrow.style.transform = isOpen ? 'rotate(180deg)' : 'rotate(0deg)';
  });

  /**
   * Tab切换
   */
  $$('.tab-item').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.tab-item').forEach(b => b.classList.remove('active'));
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
    const cookieHelpHtml = showCookieHelp ? `
      <div class="cookie-hint mt-4">
        <h4 style="font-size:15px; font-weight:600; color:var(--text-primary); margin-bottom:12px">如何获取抖音 Cookie</h4>
        <ol>
          <li>在浏览器打开 <a href="https://www.douyin.com" target="_blank" class="accent">www.douyin.com</a> 并登录账号</li>
          <li>按 <kbd>F12</kbd> 打开开发者工具</li>
          <li>切换到 <span class="accent">Network（网络）</span> 标签页</li>
          <li>刷新页面，在请求列表中点击任意一个请求</li>
          <li>在右侧找到 <span class="accent">Request Headers（请求头）</span></li>
          <li>找到 <span class="accent">Cookie:</span> 这一行，复制整个值</li>
          <li>粘贴到上方的 Cookie 输入框中</li>
        </ol>
        <div style="margin-top:12px; padding:10px 14px; background:rgba(0,113,227,0.06); border-radius:8px">
          <p style="font-size:12px; color:var(--text-tertiary)">Cookie 包含敏感信息，请勿分享给他人。本工具仅在本地使用，不会上传到任何服务器。</p>
        </div>
      </div>
    ` : '';

    const errorHtml = `
      <div class="error-card">
        <div class="flex items-start gap-4">
          <div style="width:32px; height:32px; border-radius:50%; background:rgba(255,59,48,0.1); display:flex; align-items:center; justify-content:center; flex-shrink:0">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ff3b30" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </div>
          <div class="flex-1">
            <h3 style="font-size:17px; font-weight:600; color:#ff3b30; margin-bottom:6px">${title}</h3>
            <p style="font-size:14px; color:var(--text-secondary); line-height:1.6">${message}</p>
            ${cookieHelpHtml}
          </div>
        </div>
      </div>
    `;
    const section = $('#errorSection');
    section.querySelector('.max-w-\\[720px\\]').innerHTML = errorHtml;
    section.classList.remove('hidden');
  }

  /**
   * 隐藏错误提示
   */
  function hideError() {
    $('#errorSection').classList.add('hidden');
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
        showError('未获取到评论', '该视频可能没有评论，或者需要提供有效的 Cookie 才能访问评论数据', true);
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
        setupRevealObserver();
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
    $('#videoAuthor').innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg> @${videoData.author || '未知'}`;
    $('#commentCount').innerHTML = `<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> ${videoData.comment_count || allComments.length} 评论`;
    $('#likeCount').innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg> ${formatNumber(videoData.digg_count)}`;
    $('#shareCount').innerHTML = `<svg viewBox="0 0 24 24"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg> ${formatNumber(videoData.share_count)} 分享`;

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
      { label: '总评论数', value: a.totalComments, accent: '#0071E3' },
      { label: '正面评论', value: `${a.sentiment.positiveRate}%`, accent: '#34c759' },
      { label: '独立用户', value: a.topCommenters.uniqueUsers, accent: '#af52de' },
      { label: '平均点赞', value: a.engagement.avgLikes, accent: '#ff9500' },
      { label: '负面评论', value: `${a.sentiment.negativeRate}%`, accent: '#ff3b30' },
      { label: '平均评论长度', value: `${a.lengthDistribution.averageLength}字`, accent: '#5ac8fa' },
      { label: '总点赞数', value: formatNumber(a.engagement.totalLikes), accent: '#ffcc00' },
      { label: '地域数', value: a.ipDistribution.uniqueLocations, accent: '#30d158' },
    ];

    $('#statsCards').innerHTML = cards.map((c, i) => `
      <div class="card p-5 reveal reveal-delay-${i + 1}">
        <div class="stat-value" style="color:${c.accent}">${c.value}</div>
        <div class="stat-label">${c.label}</div>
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
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)', backgroundColor: '#fff', borderColor: '#e8e8ed', textStyle: { color: '#1d1d1f' } },
      legend: { bottom: 10, textStyle: { color: '#6e6e73', fontSize: 13 } },
      series: [{
        type: 'pie',
        radius: ['42%', '72%'],
        center: ['50%', '45%'],
        avoidLabelOverlap: true,
        itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
        label: { show: true, color: '#1d1d1f', fontSize: 13, formatter: '{b}\n{d}%' },
        emphasis: { scaleSize: 6 },
        data: [
          { value: s.positive, name: '正面', itemStyle: { color: '#34c759' } },
          { value: s.negative, name: '负面', itemStyle: { color: '#ff3b30' } },
          { value: s.neutral, name: '中性', itemStyle: { color: '#8e8e93' } },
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
        sizeRange: [14, 56],
        rotationRange: [-30, 30],
        rotationStep: 15,
        gridSize: 8,
        drawOutOfBound: false,
        textStyle: {
          fontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif',
          fontWeight: 'bold',
          color: function () {
            return appleColors[Math.floor(Math.random() * appleColors.length)];
          },
        },
        emphasis: { textStyle: { shadowBlur: 8, shadowColor: 'rgba(0,113,227,0.3)' } },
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
      tooltip: { trigger: 'axis', backgroundColor: '#fff', borderColor: '#e8e8ed', textStyle: { color: '#1d1d1f' } },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'category',
        data: data.map(d => d.hour),
        axisLabel: { color: '#86868b', interval: 2 },
        axisLine: { lineStyle: { color: '#e8e8ed' } },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#86868b' },
        splitLine: { lineStyle: { color: '#f5f5f7' } },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.count),
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#0071E3' },
            { offset: 1, color: '#5ac8fa' },
          ]),
        },
        emphasis: { itemStyle: { color: '#0077ED' } },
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
      tooltip: { trigger: 'axis', backgroundColor: '#fff', borderColor: '#e8e8ed', textStyle: { color: '#1d1d1f' } },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'category',
        data: data.map(d => d.date),
        axisLabel: { color: '#86868b', rotate: 30 },
        axisLine: { lineStyle: { color: '#e8e8ed' } },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#86868b' },
        splitLine: { lineStyle: { color: '#f5f5f7' } },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      series: [{
        type: 'line',
        data: data.map(d => d.count),
        smooth: true,
        lineStyle: { color: '#0071E3', width: 2.5 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(0,113,227,0.15)' },
            { offset: 1, color: 'rgba(0,113,227,0.01)' },
          ]),
        },
        itemStyle: { color: '#0071E3' },
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: false,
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
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)', backgroundColor: '#fff', borderColor: '#e8e8ed', textStyle: { color: '#1d1d1f' } },
      legend: { bottom: 10, textStyle: { color: '#6e6e73', fontSize: 13 } },
      series: [{
        type: 'pie',
        radius: ['35%', '65%'],
        center: ['50%', '45%'],
        roseType: 'area',
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { color: '#1d1d1f', fontSize: 12 },
        emphasis: { scaleSize: 6 },
        data: data.map((d, i) => ({
          value: d.count,
          name: d.label,
          itemStyle: { color: appleColors[i % appleColors.length] },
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
      tooltip: { trigger: 'axis', backgroundColor: '#fff', borderColor: '#e8e8ed', textStyle: { color: '#1d1d1f' } },
      grid: { left: 80, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#86868b' },
        splitLine: { lineStyle: { color: '#f5f5f7' } },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'category',
        data: data.map(d => d.ip).reverse(),
        axisLabel: { color: '#1d1d1f', fontSize: 12 },
        axisLine: { lineStyle: { color: '#e8e8ed' } },
        axisTick: { show: false },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.count).reverse(),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#5ac8fa' },
            { offset: 1, color: '#0071E3' },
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
      tooltip: { trigger: 'axis', backgroundColor: '#fff', borderColor: '#e8e8ed', textStyle: { color: '#1d1d1f' } },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'category',
        data: data.map(d => d.day),
        axisLabel: { color: '#86868b' },
        axisLine: { lineStyle: { color: '#e8e8ed' } },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#86868b' },
        splitLine: { lineStyle: { color: '#f5f5f7' } },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.count),
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
          color: function (params) {
            return appleColors[params.dataIndex % appleColors.length];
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
      tooltip: { trigger: 'axis', backgroundColor: '#fff', borderColor: '#e8e8ed', textStyle: { color: '#1d1d1f' } },
      grid: { left: 80, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#86868b' },
        splitLine: { lineStyle: { color: '#f5f5f7' } },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'category',
        data: data.map(d => d.word).reverse(),
        axisLabel: { color: '#1d1d1f', fontSize: 12 },
        axisLine: { lineStyle: { color: '#e8e8ed' } },
        axisTick: { show: false },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.count).reverse(),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#30d158' },
            { offset: 1, color: '#34c759' },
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

    const avatarColors = ['#0071E3', '#34c759', '#ff9500', '#ff3b30', '#af52de', '#5ac8fa', '#ff2d55', '#30d158'];

    const html = page.map(c => {
      const sentiment = sentimentMap[c.id] || 'neutral';
      const time = c.create_time ? new Date(c.create_time * 1000).toLocaleString('zh-CN') : '';
      const avatarColor = avatarColors[(c.user?.nickname || '').charCodeAt(0) % avatarColors.length];
      const repliesHtml = (c.reply_list || []).slice(0, 3).map(r => `
        <div style="margin-left:28px; margin-top:8px; padding-left:12px; border-left:2px solid var(--border-light)">
          <span style="color:${accentColor}; font-size:13px; font-weight:500">${escapeHtml(r.user?.nickname || '匿名')}</span>
          <span style="color:var(--text-tertiary); margin:0 4px">:</span>
          <span style="color:var(--text-secondary); font-size:13px">${escapeHtml(r.text)}</span>
          <span style="color:var(--text-tertiary); font-size:12px; margin-left:8px">♥ ${r.digg_count || 0}</span>
        </div>
      `).join('');
      const moreReplies = (c.reply_comment_total || 0) > 3
        ? `<div style="margin-left:28px; margin-top:4px; font-size:12px; color:${accentColor}">还有 ${c.reply_comment_total - 3} 条回复</div>`
        : '';

      const badgeClass = sentiment === 'positive' ? 'badge-positive' : sentiment === 'negative' ? 'badge-negative' : 'badge-neutral';

      return `
        <div class="comment-card">
          <div class="flex items-start gap-3">
            <div class="avatar-circle" style="background:${avatarColor}">
              ${(c.user?.nickname || '?')[0]}
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span style="font-size:14px; font-weight:600; color:var(--text-primary)">${escapeHtml(c.user?.nickname || '匿名')}</span>
                ${c.user?.ip_label ? `<span style="font-size:12px; color:var(--text-tertiary); background:var(--bg-secondary); padding:2px 8px; border-radius:4px">${c.user.ip_label}</span>` : ''}
                <span style="font-size:11px; padding:2px 8px; border-radius:4px; font-weight:500" class="${badgeClass}">${sentimentLabels[sentiment]}</span>
              </div>
              <p style="color:var(--text-primary); margin-top:6px; font-size:14px; line-height:1.6; word-break:break-word">${escapeHtml(c.text)}</p>
              <div class="flex items-center gap-4 mt-2" style="font-size:12px; color:var(--text-tertiary)">
                <span>♥ ${c.digg_count || 0}</span>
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
      tooltip: { trigger: 'axis', backgroundColor: '#fff', borderColor: '#e8e8ed', textStyle: { color: '#1d1d1f' } },
      grid: { left: 90, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#86868b' },
        splitLine: { lineStyle: { color: '#f5f5f7' } },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'category',
        data: data.map(d => d.nickname).reverse(),
        axisLabel: { color: '#1d1d1f', width: 80, overflow: 'truncate', fontSize: 12 },
        axisLine: { lineStyle: { color: '#e8e8ed' } },
        axisTick: { show: false },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.commentCount).reverse(),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#5ac8fa' },
            { offset: 1, color: '#0071E3' },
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
      tooltip: { trigger: 'axis', backgroundColor: '#fff', borderColor: '#e8e8ed', textStyle: { color: '#1d1d1f' } },
      grid: { left: 90, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#86868b' },
        splitLine: { lineStyle: { color: '#f5f5f7' } },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'category',
        data: data.map(d => d.nickname).reverse(),
        axisLabel: { color: '#1d1d1f', width: 80, overflow: 'truncate', fontSize: 12 },
        axisLine: { lineStyle: { color: '#e8e8ed' } },
        axisTick: { show: false },
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.totalLikes).reverse(),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#ff9500' },
            { offset: 1, color: '#ff2d55' },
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
    $('#topLikedComments').innerHTML = data.map((c, i) => {
      const rankClass = i < 3 ? `rank-${i + 1}` : 'rank-default';
      return `
        <div class="flex items-start gap-3 p-3 rounded-xl" style="background:var(--bg-tertiary); transition:background 0.2s" onmouseenter="this.style.background='var(--bg-secondary)'" onmouseleave="this.style.background='var(--bg-tertiary)'">
          <span class="rank-badge ${rankClass}">${i + 1}</span>
          <div class="flex-1 min-w-0">
            <p style="color:var(--text-primary); font-size:14px; word-break:break-word; line-height:1.5">${escapeHtml(c.text)}</p>
            <div class="flex items-center gap-3 mt-1" style="font-size:12px; color:var(--text-tertiary)">
              <span>${escapeHtml(c.nickname || '匿名')}</span>
              <span style="color:#ff3b30">♥ ${c.likes}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * 最多回复评论列表
   */
  function renderTopRepliedCommentsList() {
    const data = analysisData.engagement.topReplied;
    $('#topRepliedComments').innerHTML = data.map((c, i) => {
      const rankClass = i < 3 ? `rank-${i + 1}` : 'rank-default';
      return `
        <div class="flex items-start gap-3 p-3 rounded-xl" style="background:var(--bg-tertiary); transition:background 0.2s" onmouseenter="this.style.background='var(--bg-secondary)'" onmouseleave="this.style.background='var(--bg-tertiary)'">
          <span class="rank-badge ${rankClass}">${i + 1}</span>
          <div class="flex-1 min-w-0">
            <p style="color:var(--text-primary); font-size:14px; word-break:break-word; line-height:1.5">${escapeHtml(c.text)}</p>
            <div class="flex items-center gap-3 mt-1" style="font-size:12px; color:var(--text-tertiary)">
              <span>${escapeHtml(c.nickname || '匿名')}</span>
              <span style="color:${accentColor}">💬 ${c.replies}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');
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
