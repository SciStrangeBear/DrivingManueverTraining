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

支持五个训练场景、练习与真实模式、历史与预测轮迹、模拟方向盘和固定关卡视野。窄屏下提供虚拟驾驶按键。

打开项目后先显示课程列表，选定课程后点击开始训练，入口向左收起。点击训练场的“训练课程”按钮，课程列表会从左侧滑出，覆盖场地而不改变画布尺寸；可通过关闭按钮、遮罩或 Escape 收回。首页、操作指南及课程抽屉打开期间暂停训练并禁用驾驶输入。点击训练场左上角“主菜单”可返回首页并继续当前练习；页面刷新后回到入口。减少动态效果偏好会跳过滑动过渡。

## 验证

安装 Node.js 后，在仓库根目录运行：

```sh
node DrivingTraining/tests/regression.mjs
node DrivingTraining/tests/fireworks.mjs
node DrivingTraining/tests/deployment.mjs
node DrivingTraining/tests/level5.mjs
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

## 第五关：科目二四阶段训练

依据 GA 1029—2022 小型载客汽车场地尺寸：倒库宽 2.3 m、车道宽 6.7 m、控制线距离 6.7 m；侧方车位宽 2.5 m、车道宽 3.4 m；直角路宽 3.6 m、两路段均大于 6.8 m；S 弯外半径 7.5 m、路宽 3.5 m，两段反向相切圆弧。

本关单独以现有碰撞车身宽 82 世界像素标定 1.8 m，即 45.5556 世界像素/m。车辆图片、绘制尺寸、轴距、碰撞及动力参数保持原样。地图依赖车长的尺寸采用 4.5 m 参考车长，因此倒库长 5.2 m，侧方库长 7.75 m；这不是对现有碰撞车长的重新定义。现有贴图、轴距与碰撞包围盒并非完整一致的真实车辆模型，因此不能把此游戏视为实车考试尺度/评分的精确模拟。

05 包含倒库、侧方、直角、曲线四个独立阶段，每次仅显示和检查一个项目，不再拼接整张地图。每个阶段采用局部固定视野及原有高 DPI 绘制方式，避免全景缩小车辆。下方“选择阶段”按钮可独立进入任一阶段；成功后的“下一阶段”切换到下一个项目。重置或真实模式压线只重置所选阶段。停车项目停稳即完成；直角须通过顺序检查点后在出口停稳；曲线须通过顺序检查点后整车驶过绿色终点，无需停稳。

不含坡道、限时、扣分、中途停车判罚或完整倒库考试行车流程。

标准登记：https://std.samr.gov.cn/hb/search/stdHBDetailed?id=E43786AD3BDE16FEE05397BE0A0A1F3A
尺寸表及图形：https://www.anche.cn/Uploads/20230814052814_254484.pdf （表 3、9、11、12）。

### 怠速与分项方向

训练场右上角的“怠速 5 km/h”开关会平滑加速并保持 5 km/h，无需按 W。按住 S 可刹车或倒车，松开后恢复怠速；关闭开关恢复自然减速。切换关卡、重试和通关时自动关闭。

05-2 从左向右行驶，车位位于驾驶员右侧（画面下方）；05-3 从下向上驶入并右转；05-4 从下向上驶入 S 弯，按顺序通过路线后整车驶过绿色终点即可通关，无需停稳或等待。前三个阶段仍需停稳。

所有关卡采用固定的车辆活动区域，训练视野外保留 240 世界像素缓冲。整车到达活动边界时停止，并关闭怠速；手控、倒车和转弯同样受限，可向区域内倒回。视野与车辆模型保持原样。S 弯必须先完成路线检查点，再进入绿色区域，整车从绿色区域上方驶出后立即通关，无需停车。
