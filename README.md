# Driving Maneuver Training

浏览器中的二维驾驶训练项目，使用原生 JavaScript、ES Modules 和 Canvas。

## 本地运行

项目文件位于 `DrivingTraining/`。Windows 下双击 `DrivingTraining/start-local.cmd`，脚本会在需要时创建 Python 虚拟环境，并启动仅本机可访问的 HTTP 服务。

访问 http://localhost:8000/src/views/index.html 。无需安装前端依赖。开发时如遇旧资源缓存，请强制刷新页面。

其他平台可使用 Python 3：

```sh
cd DrivingTraining
python -m venv .venv
python -m http.server 8000 --bind 127.0.0.1
```

## 操作

- W / S：前进、刹车与倒车
- A / D：左右转向
- Q / E：0.5 秒内平滑左右满舵
- T：0.5 秒内平滑回正；Q / E / T 共用相同过渡，A / D 可接管

支持四个训练场景、练习与真实模式、历史与预测轮迹、模拟方向盘和固定关卡视野。窄屏下提供虚拟驾驶按键。

打开项目后先显示课程列表，选定课程后点击开始训练，入口向左收起。点击训练场的“训练课程”按钮，课程列表会从左侧滑出，覆盖场地而不改变画布尺寸；可通过关闭按钮、遮罩或 Escape 收回。首页、操作指南及课程抽屉打开期间暂停训练并禁用驾驶输入。点击训练场左上角“主菜单”可返回首页并继续当前练习；页面刷新后回到入口。减少动态效果偏好会跳过滑动过渡。

## 验证

安装 Node.js 后，在仓库根目录运行：

```sh
node DrivingTraining/tests/regression.mjs
node DrivingTraining/tests/fireworks.mjs
node DrivingTraining/tests/deployment.mjs
```

覆盖运动刷新率一致性、碰撞与通关边界、输入释放、单次通关和方向回正计时等行为。

## 版本控制

此项目的正式仓库为 https://github.com/SciStrangeBear/DrivingManueverTraining ，默认分支为 `main`。后续版本继续在此仓库维护。

虚拟环境、本地日志、Vercel 本机配置及历史 ZIP 导出不提交。

## Cloudflare 部署

仓库根目录中的 `wrangler.jsonc` 已指定静态资源目录 `DrivingTraining`。

- **Workers Builds（当前日志使用的方式）**：根目录为仓库根目录，构建命令留空，部署命令 `npx wrangler deploy`。
- **Cloudflare Pages**：框架选 None，构建命令留空，输出目录 `DrivingTraining`，生产分支 `main`，无需 Wrangler 部署命令。

首页通过 `_redirects` 跳转到 `/src/views/`。Cloudflare 会将目录内的 `index.html` 规范化为目录 URL，因此重定向目标不要使用 `/src/views/index.html`。

`.assetsignore` 排除了虚拟环境、开发工具、日志、历史文件和测试等非网站资源。
