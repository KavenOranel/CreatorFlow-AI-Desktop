# 参与 CreatorFlow AI Desktop

可以从文档修正、导入格式兼容、键盘操作和测试用例开始。较大的功能请先在 Issues 说明用户场景和验收方式，避免重复开发。

1. Fork 仓库，从最新 main 创建分支。按 [README](README.md) 完成 Windows 构建。
2. 每个 PR 聚焦一个改动。涉及网络、模型或账号时，使用模拟响应和合成数据，默认不联网、不计费、不发布。
3. 在 build-tools 中运行 npm test 和 npm run build。安装器修改还需运行 npm run dist。写明测试环境、结果和无法验证的部分。
4. 提交到自己的 Fork，再向本仓库 main 发起 Pull Request。界面变动请附脱敏截图，数据格式变动请说明旧数据兼容和回滚方法。

请勿提交 API Key、平台 Cookie、个人素材、数据库、打包产物或未授权内容。素材、样例和新增依赖须注明来源与许可。提交原创贡献表示同意按本项目 MIT 许可证提供该贡献。

安全问题请走[私密反馈](SECURITY.md)，不要公开提交漏洞细节。
