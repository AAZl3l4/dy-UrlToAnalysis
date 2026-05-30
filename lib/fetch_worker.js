const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

function findChromePath() {
  const candidates = [
    path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

const CHROME_PATH = findChromePath();

const awemeId = process.argv[2];
const userCookie = process.argv[3] || '';

function sendProgress(text) {
  console.log(JSON.stringify({ type: 'progress', text }));
}

function sendResult(data) {
  console.log(JSON.stringify({ type: 'result', data }));
}

function parseCookieString(cookieStr) {
  const cookies = [];
  for (const pair of cookieStr.split(';')) {
    const trimmed = pair.trim();
    if (!trimmed) continue;
    const [name, ...valueParts] = trimmed.split('=');
    if (name && valueParts.length > 0) {
      cookies.push({ name: name.trim(), value: valueParts.join('=').trim(), domain: '.douyin.com' });
    }
  }
  return cookies;
}

function formatComment(raw) {
  return {
    id: raw.cid || '',
    text: raw.text || '',
    create_time: raw.create_time || 0,
    digg_count: raw.digg_count || 0,
    reply_comment_total: raw.reply_comment_total || 0,
    user: {
      uid: raw.user?.uid || '',
      nickname: raw.user?.nickname || '',
      avatar: raw.user?.avatar_thumb?.url_list?.[0] || '',
      ip_label: raw.ip_label || '',
    },
    reply_list: (raw.reply_comment || []).map(r => ({
      id: r.cid || '',
      text: r.text || '',
      create_time: r.create_time || 0,
      digg_count: r.digg_count || 0,
      user: {
        uid: r.user?.uid || '',
        nickname: r.user?.nickname || '',
        ip_label: r.ip_label || '',
      },
    })),
  };
}

async function main() {
  sendProgress('正在启动浏览器...');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--window-size=1920,1080',
      '--disable-blink-features=AutomationControlled',
    ],
    defaultViewport: { width: 1920, height: 1080 },
    ignoreDefaultArgs: ['--enable-automation'],
  });

  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');

  const allComments = [];
  let videoData = {
    aweme_id: awemeId,
    title: '',
    author: '',
    comment_count: 0,
    digg_count: 0,
    share_count: 0,
  };

  await page.setRequestInterception(true);
  page.on('request', (request) => { request.continue(); });

  page.on('response', async (response) => {
    const url = response.url();
    if (url.includes('/aweme/v1/web/comment/list')) {
      try {
        const data = await response.json();
        if (data.comments && data.comments.length > 0) {
          const comments = data.comments.map(formatComment);
          allComments.push(...comments);
          sendProgress(`正在抓取评论... 已获取 ${allComments.length} 条`);
        }
      } catch {}
    }
    if (url.includes('/aweme/v1/web/aweme/detail')) {
      try {
        const data = await response.json();
        if (data.aweme_detail) {
          videoData = {
            aweme_id: awemeId,
            title: data.aweme_detail.desc || '',
            author: data.aweme_detail.author?.nickname || '',
            author_avatar: data.aweme_detail.author?.avatar_larger?.url_list?.[0] || '',
            comment_count: data.aweme_detail.statistics?.comment_count || 0,
            digg_count: data.aweme_detail.statistics?.digg_count || 0,
            share_count: data.aweme_detail.statistics?.share_count || 0,
            cover: data.aweme_detail.video?.cover?.url_list?.[0] || '',
          };
        }
      } catch {}
    }
  });

  if (userCookie) {
    sendProgress('正在设置Cookie...');
    const cookies = parseCookieString(userCookie);
    await page.setCookie(...cookies);
  }

  sendProgress('正在访问视频页面...');
  const videoUrl = `https://www.douyin.com/video/${awemeId}`;
  await page.goto(videoUrl, { waitUntil: 'networkidle2', timeout: 60000 });

  await new Promise(r => setTimeout(r, 3000));

  sendProgress('正在加载评论区...');

  let scrollCount = 0;
  const maxScrolls = 300;
  let lastCount = allComments.length;
  let noNew = 0;

  while (scrollCount < maxScrolls && noNew < 10) {
    await page.evaluate(() => {
      const allEls = document.querySelectorAll('*');
      let scrollable = null;
      for (const el of allEls) {
        const style = window.getComputedStyle(el);
        const overflow = style.overflow + style.overflowY;
        if ((overflow.includes('auto') || overflow.includes('scroll')) && el.scrollHeight > el.clientHeight + 100) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 300 && rect.height > 300 && rect.right > 600) {
            scrollable = el;
            break;
          }
        }
      }
      if (scrollable) {
        scrollable.scrollTop = scrollable.scrollHeight;
      } else {
        window.scrollBy(0, 800);
      }
    });

    scrollCount++;

    if (allComments.length > lastCount) {
      lastCount = allComments.length;
      noNew = 0;
    } else {
      noNew++;
    }

    await new Promise(r => setTimeout(r, 800 + Math.random() * 400));

    if (allComments.length >= 5000) {
      sendProgress('已达到最大抓取数量(5000条)');
      break;
    }
  }

  await new Promise(r => setTimeout(r, 2000));
  sendProgress(`抓取完成！共获取 ${allComments.length} 条评论`);

  await browser.close();

  sendResult({
    video: videoData,
    comments: allComments,
    total: allComments.length,
  });
}

main().catch(err => {
  process.stderr.write(err.message + '\n');
  process.exit(1);
});