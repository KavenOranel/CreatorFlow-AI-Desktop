# CreatorFlow AI Desktop

Windows x64 本地短视频创作工作台。当前稳定版 0.1.4，使用 Electron、Vue 3、TypeScript、esbuild、SQLite 和 NSIS。

## 功能

- 爆款发现支持手工资料、CSV、JSON、百炼和博查网页检索。机会分为启发式评分。模型与检索需要各自的权限。
- 创作工坊支持商品、画像、素材索引、分镜和口播编辑。脚本评估是本地八项自检。
- 平台账号支持同平台多账号、分组及会话隔离。发布中心支持逐号文案、批量任务和定时提醒。实际发布需在对应平台确认。
- 0.1.4 未包含本地 FFmpeg 成片制作。真实模型调用和各平台登录兼容性需使用者自行验证。

## Windows 源码构建

使用 Windows x64、Node.js 22.12+、npm、Git、PowerShell 7。在仓库根目录运行以下命令。首次构建需要联网。

```powershell
cd build-tools
npm ci --no-audit --no-fund
pwsh -File ./prepare.ps1
npm test
npm run build
npm run dist
```

安装包位于 release 目录。prepare.ps1 下载固定版本的 Electron 和 NSIS，校验 SHA256 后解压。仅在本机隔离测试环境运行 smoke014.cjs，测试会打开窗口，使用临时数据库和模拟素材。

安装器用于新装，会拒绝覆盖现有目录或同名快捷方式。应用优先安装到 D 盘 CreatorFlow 目录。升级前请保留 data 的独立备份。密钥只在本地软件内输入。仓库排除个人数据库、素材、账号会话、安装二进制和运行日志。

参阅 [账号准备](build-tools/ACCOUNT-SETUP.md)、[发现模块与历史说明](build-tools/README.md) 和 [0.1.3 测试记录](build-tools/TEST-REPORT.md)。历史回滚路径只适用于原开发机。
