const { spawn } = require('child_process');
const path = require('path');

/**
 * 使用子进程运行Puppeteer抓取，避免浏览器崩溃影响服务器
 */
async function fetchAllComments(awemeId, onProgress, userCookie) {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(__dirname, 'fetch_worker.js');
    
    const args = [scriptPath, awemeId, userCookie || ''];
    const child = spawn('node', args, {
      cwd: path.join(__dirname, '..'),
      stdio: ['pipe', 'pipe', 'pipe'],
      detached: false,
    });

    let resultData = '';
    let errorData = '';

    child.stdout.on('data', (data) => {
      const lines = data.toString().split('\n').filter(l => l.trim());
      for (const line of lines) {
        try {
          const msg = JSON.parse(line);
          if (msg.type === 'progress') {
            onProgress?.(msg.text);
          } else if (msg.type === 'result') {
            resultData = line;
          }
        } catch {
          onProgress?.(line);
        }
      }
    });

    child.stderr.on('data', (data) => {
      errorData += data.toString();
    });

    child.on('close', (code) => {
      if (resultData) {
        try {
          const msg = JSON.parse(resultData);
          resolve(msg.data);
        } catch {
          reject(new Error('解析结果失败'));
        }
      } else if (code !== 0) {
        reject(new Error(errorData || '抓取进程异常退出'));
      } else {
        reject(new Error('未获取到结果'));
      }
    });

    child.on('error', (err) => {
      reject(new Error(`启动抓取进程失败: ${err.message}`));
    });
  });
}

module.exports = { fetchAllComments };