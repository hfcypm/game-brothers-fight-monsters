# 抖音小游戏构建模板

此目录保存抖音小游戏平台配置模板。不要在这里复制维护游戏逻辑。

执行 `npm run build:douyin` 后，会生成可直接导入抖音小游戏开发者工具的独立目录 `dist/douyin`。构建会复制当前共享的 `game.js`、`js/` 和 `assets/`，不会修改微信项目。

导入前请在 `dist/douyin/project.config.json` 中填写抖音小游戏 AppID（或在开发者工具导入时填写）。生成目录已加入 Git 忽略规则，不提交构建产物。

本阶段不初始化广告 SDK，也不调用广告 API。
