# 废土信标

科幻废土题材的塔防游戏。八片废土，八支机械军团，一座不能熄灭的信标。

浏览器直接游玩，手机和电脑都支持。

## 玩法

怪物沿着公路一波波涌来，每一个闯到信标前的都会带走一份能量。在路边的钢制塔基上建塔，每座塔可以升级两次：

| 塔 | 作用 |
| --- | --- |
| 脉冲哨塔 | 快速远射的等离子炮，能打到空中的目标 |
| 机兵营 | 机兵列队出营，在路上设卡拦住敌人 |
| 电涌塔 | 连锁电弧在敌人之间跳跃，穿透护甲并减速 |
| 重炮台 | 慢速炮弹在敌群里炸开，打不到空中目标 |

两个法术随时可用：**陨火齐射**，在任意地点降下一阵陨火；**紧急集结**，两名工程兵赶来守住一段路。

每一关还有属于它自己的力量：

| 废土 | 力量 |
| --- | --- |
| 锈喉隘口 | **哨戒焰**：点亮路边的火盆，光里的敌人减速并多受三分之一伤害 |
| 枯穗平原 | **碾压滚雷**：一只巨型滚雷从闸门滚出来，把撞上的一切碾平 |
| 毒沼栈道 | **岔路信号灯**：路牌上的灯决定敌人走哪条栈道 |
| 霜脊雪峰 | **急冻冰闸**：在短路上冻出一道冰闸，地面单位必须砍开它 |
| 锈港船坞 | **摆渡驳船**：一条带建塔平台的驳船，派到哪塔就跟到哪 |
| 沙暴要塞 | **天光聚焦**：把烈日引到一处，光里的塔攻速翻倍 |
| 熔炉废墟 | **总鼓风机**：路上的炉栅同时喷发火焰 |
| 观星残塔 | **天穹透镜**：一道光束灼烧并减速所指之处，跟着你走 |

除锈喉隘口外，每一关还有属于自己的第五种塔：

| 废土 | 塔 |
| --- | --- |
| 枯穗平原 | **蜂群机巢**：一群无人机追着一个敌人蜇，蜇到挤在一起的整堆 |
| 毒沼栈道 | **猎隼台**：一架猎隼无人机扑出去只钉一个敌人，优先修理工 |
| 霜脊雪峰 | **热熔炉**：热浪软化路过敌人的护甲，顺带灼伤，也能化开冰闸 |
| 锈港船坞 | **磁轨鱼叉炮**：一支重型鱼叉贯穿整列敌人，把飞行单位拽下来 |
| 沙暴要塞 | **聚光镜塔**：一束细日光烧穿护甲，照得越久越烫 |
| 熔炉废墟 | **急冷塔**：冷媒喷淋减速敌人并冻裂护甲 |
| 观星残塔 | **轨道标记塔**：标记离信标最近的敌人，被标记的受伤更多且无法修复 |

八片废土开局即通，三个难度：剧情、普通、老兵。

## 操作

| | 鼠标或触屏 | 键盘 | 手柄 |
| --- | --- | --- | --- |
| 建造 | 点空塔基，再选一座塔 | 用方向键或鼠标选塔基，按 1 到 5 | 十字键选塔基，左右切换，A 确认 |
| 升级 | 点塔，再选升级 | U 或回车 | A |
| 出售 | 点塔，再选出售 | X、Delete 或 Backspace | X |
| 调动机兵 | 点兵营，再选调防 | R | Y |
| 立刻开波 | 波次按钮 | 空格 | Y |
| 法术 | 法术按钮，再选落点 | Q 和 W | LB 和 RB |
| 关卡力量 | 力量按钮 | E | LT |
| 游戏速度 | 速度按钮 | F | RT |
| 暂停 | 暂停按钮 | P 或 Esc | Start |
| 缩放与平移 | 滚轮或双指缩放，放大后拖动 | | 右摇杆 |
| 返回 | 右键 | Esc | B |

1 到 4 是脉冲哨塔、机兵营、电涌塔和重炮台，5 是这一关自己的塔。

## 运行

需要 [Node.js](https://nodejs.org/) 20.19 或更新版本。

```bash
npm install
npm run dev       # 带热重载的本地服务器
npm run build     # 先类型检查，再把站点构建到 dist/
```

在地址后加 `?debug` 可以打开 `src/debug/` 里的开发检查。

## 结构

TypeScript、[Vite](https://vite.dev/) 和 [three.js](https://threejs.org/)。地图是绘制的背景，塔和怪物是精灵表，由场上的火光在着色器里照亮。

```
src/
  app.ts        加载、菜单、开一局、存档
  game/         一局进行中：镜头、选择、建造
  sim/          模拟：道路、波次、塔、怪物和每一关的机制
  render/       渲染器、精灵图集与批处理
  ui/           HUD 与各个界面（普通 DOM）
  input/        鼠标、触屏、键盘、手柄
  audio/        音乐与音效
  data/         塔、怪物、关卡、道路布局、图集索引
  core/         数学、随机数、存档
public/         游戏加载的美术、地图与声音
```

## 素材与来源

本作是 **The Last Lantern**（原作者 Kevin Ngo，MIT 许可）的换皮衍生：玩法、数值、关卡结构与动画时序沿用原作，
美术、地图、音效与全部面向玩家的文案已重做为《废土信标》的科幻废土设定。

原版的 MIT 许可条款保留如下：

```
MIT License

Copyright (c) Kevin Ngo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 许可

本仓库以 MIT 许可发布，条款同上。
