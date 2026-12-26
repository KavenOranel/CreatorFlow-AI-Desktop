# CreatorFlow AI Desktop 0.1.3

基于本机 0.1.2 增量升级。工作区不是 Git 仓库。原版使用 Electron 42、Vue 3、esbuild、TypeScript、SQLite。未找到 PRD 所述独立预测代码。新增本地脚本自检作为过渡，八项各 12.5 分，不能与另一工程的预测分比较。

## 使用
- 打开「爆款发现 → 导入数据」，录入观察或选 UTF-8 CSV / JSON 对象数组，先预览后确认。字段见 template.csv。使用有权保存的资料，建议提供带时区 ISO 时间。synthetic_demo.csv 为合成测试，仅预览。重复导入按来源实体、指标、单位、窗口和观察时间过滤。无指标的同链接只保留一条。
- 回到机会推荐，手工库默认全部参与，可填筛选词。自动规划搜索词可覆盖。联网和 AI 默认关闭。无证据不生成选题。趋势只比较来源、实体、指标名、单位、窗口相同的观测，名称和窗口须保持相同定义。24h 和 7d 对照容差 30 分钟。排名仅展示原值。
- 规则按关键词分组，AI 可结合前 45 条证据提出候选。点击详情修改简报和备注。去创作后检查内容，按需改用 AI，手工确认发送。脚本完成后点「评估脚本」。直接去预测时需自己补脚本。自有作品回流仅记录播放和点赞，按选题关联最近一次评估。
- 搜索缓存默认 2 小时，手动清除不影响扫描和收藏。扫描历史支持 JSON 导出和删除，收藏需先取消。导入库单独移除。每日扫描从次日开始，仅软件运行中生效。退出期间不运行，未注册系统任务。重新开启以更新设置。

## 评分和局限
权重依次为 25/25/20/15/10/5。需求按匹配词及问题词取 65/85，热度或搜索指数按 50 加同源增长百分点截断，画像词匹配 80，AI 角度结合两个独立来源时差异化取 70，竞争无数据留空，可实拍条件命中取 75。均为待验证假设。已知维度覆盖至少 60%、需求可评、有窗内材料且至少两个独立域名才出分。排序按分数乘覆盖率。域名和相似标题为近似判定，不能排除跨站改写。未授权官方数据不授 A，人工材料最高 C。证据不足不等同违规。风险词检查仅辅助，生产前须人工审核。

## 构建与目录
在现有 build-tools 中运行 npm test、npm run build、npm run dist。依赖由 package-lock.json 固定。需要保留 payload 下的 Electron x64 运行时及 nsis 目录（详见 0.1.1 REPORT.md）。源码快照不含二进制依赖。Windows npm 脚本使用反斜杠启动 makensis。Node 20.13.1 实测构建通过，Electron 包推荐 Node 22.12 以上。

新文件 src/discovery/core.cjs、work.cjs、service.cjs 分别负责导入评分、网络工作流、存储和 IPC。src/radar.js、radar.html 负责新视图。更新 main.ts、preload.ts、ui.ts、studio.ts、settings.html、template.html、style.css、build.cjs、setup.nsi、package 文件。tests、smoke013.cjs、restart.cjs 为隔离验收。发现数据在 D:\CreatorFlow\data\analytics\discovery，原数据库路径未变。

## 回滚
退出应用并确认 CreatorFlow 进程结束。将 D:\CreatorFlow\app\resources\app 重命名为 app-013-hold，再把同级 app-012-backup 重命名为 app。将 HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\CreatorFlowDesktop 的 DisplayVersion 还原为 0.1.2。保留 data，通过原快捷方式启动。完整升级前副本在 D:\CreatorFlow\backup\pre013，日常回滚不恢复旧数据库，以免覆盖新资料。独立安装包用于空目录新装，不能覆盖已安装版本。
