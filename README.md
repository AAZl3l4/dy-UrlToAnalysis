# 抖音评论分析工具 (Douyin Comment Analyzer)

输入抖音分享链接，自动抓取视频全部评论，并进行多维度数据分析与可视化展示。

## ✨ 功能特性

### 📥 评论抓取
- 输入抖音分享链接，自动解析视频ID
- 基于 Puppeteer 浏览器自动化，模拟真实用户滚动加载
- 自动分页抓取全部评论（最多5000条）
- 添加 Cookie 可抓取全部评论数据
- 子进程隔离运行，浏览器崩溃不影响服务器

### 📊 七大维度分析 + 图表展示

| 分析维度 | 图表类型 | 说明 |
|---------|---------|------|
| 情感分析 | 环形饼图 | 正面/负面/中性评论占比 |
| 词云分析 | 词云图 | 评论高频词可视化 |
| 时间分布（小时） | 柱状图 | 24小时评论分布 |
| 时间分布（日期） | 折线图 | 每日评论趋势 |
| 评论长度分布 | 玫瑰图 | 不同字数区间的评论占比 |
| IP地域分布 | 横向柱状图 | Top15地域分布 |
| 星期分布 | 彩色柱状图 | 周一到周日评论分布 |
| 高频词Top20 | 横向柱状图 | 最热门的20个词 |

### 💬 评论列表
- 支持关键词搜索
- 支持情感筛选（正面/负面/中性）
- 支持排序（默认/点赞数/回复数/时间）
- 显示子评论回复

### 🏆 排行榜
- 最多评论用户 Top10
- 最多获赞用户 Top10
- 最多点赞评论 Top10
- 最多回复评论 Top10

### 📤 数据导出
- 一键导出全部数据为 JSON 文件

## 🏗️ 项目截图
![图片1](doc/图1.jpg) 
![图片2](doc/图2.jpg) 
![图片3](doc/图3.jpg)

## 🏗️ 技术架构

```
nnews/
├── server.js              # Express 主服务器
├── run.bat                 # Windows 启动/停止/重启脚本
├── lib/
│   ├── fetch_worker.js     # Puppeteer 抓取工作进程（子进程运行）
│   ├── fetch_runner.js     # 子进程管理器
│   └── analyzer.js         # 评论分析模块（7大维度）
├── public/
│   ├── index.html          # 主页面（暗色毛玻璃风格UI）
│   └── js/
│       └── app.js          # 前端交互逻辑 + ECharts图表渲染
├── package.json
└── .gitignore
```

### 技术栈
- **后端**: Node.js + Express
- **抓取**: Puppeteer-core（浏览器自动化）
- **分析**: Node.js 原生实现（情感词典 + 词频统计）
- **前端**: 原生 HTML/CSS/JS + Tailwind CSS + ECharts
- **词云**: echarts-wordcloud 插件

## 🚀 快速开始

### 环境要求
- Node.js 16+
- Google Chrome 浏览器

### 安装运行

```bash
# 克隆项目
git clone https://github.com/AAZl3l4/dy-UrlToAnalysis.git
cd dy-UrlToAnalysis

# 双击运行 run.bat，选择 5 安装依赖，然后选择 1 启动服务
# 或命令行方式：
run.bat install    # 安装依赖
run.bat start      # 启动服务
```

打开浏览器访问 http://localhost:3000

> 💡 `run.bat` 会自动检查 Node.js、Chrome 浏览器和依赖是否安装，无需手动操作。

### 使用方法

1. 在浏览器打开工具页面
2. 粘贴抖音分享链接（如 `https://v.douyin.com/xxxxxx/`）
3. **添加 Cookie**（点击展开 Cookie 输入框）—— 添加登录后的 Cookie 可抓取全部评论数据
4. 点击"开始分析"
5. 等待 Chrome 浏览器窗口自动滚动抓取完成
6. 查看图表和分析结果

### 获取 Cookie 方法

1. 在浏览器打开 [www.douyin.com](https://www.douyin.com) 并登录账号
2. 按 `F12` 打开开发者工具
3. 切换到 **Network（网络）** 标签页
4. 刷新页面，在请求列表中点击任意api请求(https://www-hj.douyin.com/* 开头的)
5. 在右侧找到 **Request Headers（请求头）**
6. 找到 **Cookie:** 这一行，复制整个值
7. 粘贴到工具页面的 Cookie 输入框中

> ⚠️ Cookie 包含敏感信息，本工具仅在本地运行，不会上传到任何服务器。