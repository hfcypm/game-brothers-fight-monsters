# 美术资源规范

## 当前视觉方向
- 儿童向、明亮、圆润、易识别的卡通冒险风格。
- 主角固定为哥哥（青绿色上衣）与弟弟（黄色上衣），骑蓝黄配色自行车。
- 怪物以夸张轮廓、大眼睛和高对比色呈现；Boss 使用紫色主体与红色发光眼睛。

## 资源清单
- `hero-bike.svg`：菜单主视觉，透明背景。
- `monster-gulu.svg`：咕噜怪静态角色图，作为兼容回退。
- `monster-gulu-sheet.svg`：咕噜怪 4 帧横向 SVG Sprite Sheet（待微信真机验证）。
- `monster-boss.svg`：熄灯大王独立角色图。
- `monster-homework.svg`：作业怪独立角色图；图片未加载时继续使用 Canvas 动态绘制。
- `monster-mosquito-sheet.svg`：蚊子怪 4 帧横向 Sprite Sheet，表现振翅；加载失败时回退到 Canvas 绘制。

## 接入原则
- 资源由 `js/platform/assets.js` 统一加载，避免在游戏循环中反复创建 Image。
- 图片未加载、解码失败或平台不支持时，继续使用现有 Canvas 绘制，不阻断游戏启动。
- 资源只负责视觉；碰撞半径、实体坐标、得分、掉落、输入和关卡规则仍由现有逻辑负责。
- 角色图应保留透明背景，画布边缘留白，主体视觉中心与碰撞中心分离校准。
- 新资源优先使用 SVG 源稿；在微信开发者工具验证 SVG 解码后，再决定是否批量转成 PNG/WebP。
- Sprite Sheet 使用横向等宽帧；帧索引由确定性动画 pose 提供，绘制失败时回退静态 SVG，再回退 Canvas。
