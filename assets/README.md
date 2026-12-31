# 美术资源规范

## 当前视觉方向
- 儿童向、明亮、圆润、易识别的卡通冒险风格。
- 主角固定为哥哥（青绿色上衣）与弟弟（黄色上衣），骑蓝黄配色自行车。
- 怪物以夸张轮廓、大眼睛和高对比色呈现；八个章节 Boss 使用各自的轮廓、配色和主题道具。
- Boss 战双主角机甲采用更具机械结构感的卡通写实方向：哥哥为重装甲龙，弟弟为烈焰霸王龙；强调装甲分层、金属接缝、关节、发光能量核心和清晰剪影。

## 资源清单
- `hero-bike.svg`：菜单主视觉，透明背景。
- `monster-gulu.svg`：咕噜怪静态角色图，作为兼容回退。
- `monster-gulu-sheet.svg`：咕噜怪 4 帧横向 SVG Sprite Sheet（待微信真机验证）。
- `monster-boss.svg`：熄灯大王独立角色图。
- `monster-homework.svg`：作业怪独立角色图；图片未加载时继续使用 Canvas 动态绘制。
- `monster-mosquito-sheet.svg`：蚊子怪 4 帧横向 Sprite Sheet，表现振翅；加载失败时回退到 Canvas 绘制。
- `boss-alley-troublemaker.svg`：第一关巷口捣蛋王，尖角和小灯泡造型。
- `boss-mosquito-captain.svg`：第二关蚊子怪队长，四片翅膀和飞行姿态。
- `boss-homework-doctor.svg`：第三关作业怪博士，作业本身体与铅笔手杖。
- `boss-bridge-twins.svg`：第四关桥头双子怪，两只角色并肩出现。
- `boss-oldtown-general.svg`：第五关老街守灯将军，头盔和灯笼徽记。
- `boss-cotton-cyclone.svg`：第六关旋风棉花糖怪，棉花糖旋风外形与彩灯点缀。
- `boss-firefly-queen.svg`：第七关暗夜萤火虫王，发光翅膀和萤火星冠。
- `boss-blackout-king.svg`：第八关最终熄灯大王，皇冠和暗影光环。
- `adventure-world-map.svg`：八站冒险世界地图底图，包含蜿蜒道路、街区地标、游乐园、萤火虫山谷和温暖的外婆家；动态路灯状态、星级和可点击节点由 Canvas 绘制。

## Boss 机甲角色
- 哥哥阿瑞：蓝青色重装甲龙，背部多层装甲骨板、机械护颊、带尖刺的重型锤尾。
- 弟弟小霖：橙红色烈焰霸王龙，头部更大、机械牙齿与发光眼罩，胸口有能量核心；攻击表现为分层火焰能量弹。
- 当前机甲角色与火焰弹由 Canvas 绘制，保留程序绘制回退路径，不依赖外部图片资源。

## 接入原则
- 资源由 `js/platform/assets.js` 统一加载，避免在游戏循环中反复创建 Image。
- 图片未加载、解码失败或平台不支持时，继续使用现有 Canvas 绘制，不阻断游戏启动。
- 资源只负责视觉；碰撞半径、实体坐标、得分、掉落、输入和关卡规则仍由现有逻辑负责。
- 角色图应保留透明背景，画布边缘留白，主体视觉中心与碰撞中心分离校准。
- 新资源优先使用 SVG 源稿；在微信开发者工具验证 SVG 解码后，再决定是否批量转成 PNG/WebP。
- Sprite Sheet 使用横向等宽帧；帧索引由确定性动画 pose 提供，绘制失败时回退静态 SVG，再回退 Canvas。
