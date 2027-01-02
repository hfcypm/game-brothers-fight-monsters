// 小游戏入口：微信与抖音共用同一份游戏逻辑（js/main.js）
// 微信开发者工具导入仓库根目录；抖音开发者工具导入 npm run build:douyin 生成的 dist/douyin。
require('./js/platform/assets.js');
require('./js/core/game-session.js');
require('./js/core/spawn-system.js');
require('./js/core/combat-system.js');
require('./js/core/collision-system.js');
require('./js/core/input-manager.js');
require('./js/config/control-layout.js');
require('./js/core/animation-system.js');
require('./js/core/monster-animation-system.js');
require('./js/core/game-loop.js');
require('./js/core/effects-system.js');
require('./js/core/projectile-visual-system.js');
require('./js/main.js');
