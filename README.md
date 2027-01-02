# 少年骑车打怪 · BrothersFightMonsters

一套共享游戏逻辑，同时支持浏览器预览、微信小游戏和抖音小游戏。

## 抖音小游戏（重要：必须导入构建目录）

**不要把 Git 仓库根目录直接导入抖音开发者工具。** 仓库根目录包含 `test/` 和 `scripts/` 等仅供 Node.js 使用的文件，其中会引用 `node:assert/strict`、`node:test` 等 Node.js 内置模块。抖音小游戏运行环境不支持这些模块，直接导入根目录可能出现：

```text
Can't resolve 'node:assert/strict', unknown protocol
```

在安装 Node.js 20+ 的开发环境中，于仓库根目录执行：

```bash
npm run verify:douyin
```

该命令会先生成独立项目，再检查输出中的 JavaScript 是否引用 Node.js 专属模块。成功后，在抖音小游戏开发者工具中导入 **`dist/douyin`**，而不是仓库根目录。然后填写自己的抖音小游戏 AppID。

`dist/douyin` 是构建产物，已加入 Git 忽略规则；不要手动把 `test/` 或 `scripts/` 复制进去。微信小游戏仍然导入仓库根目录，不受此构建流程影响。

## 其他平台

- 浏览器预览：仓库根目录的 `index.html`。
- 微信小游戏：微信开发者工具导入仓库根目录。
- 抖音小游戏：执行 `npm run verify:douyin` 后导入 `dist/douyin`。

## 本地质量检查

```bash
npm run verify
npm run verify:douyin
```
