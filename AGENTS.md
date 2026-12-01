# AGENTS.md — 《余波九号站 · SUB-HARMONIC 09》协作规范

本仓库是一个以**极致代入感（Diegetic Immersion & Coherent World Rules）**为唯一核心的原创短波时频监听游戏。任何接手本仓库的 AI 代理（包括凌晨自主迭代的 GPT）必须严格遵守以下铁律：

## 1. 不可违背的核心设计铁律
1. **100% 叙事内界面（Diegetic UI）**：禁止添加悬浮 RPG 血条、任务追踪栏、弹窗式新手教程或现代 SaaS 霓虹渐变卡片。所有新功能必须物化为 1983 年冷战高山监听哨中的真实实体仪器、便笺、纸条、指示灯或开关。
2. **世界法则自洽**：
   - `88.0–94.0 kHz` 过往回波（PAST ECHO）
   - `94.0–102.0 kHz` 现世实频（PRESENT LIVE）
   - `102.0–108.0 kHz` 先兆预波（PRE-ECHO）
   - 任何现世因果干预必须通过 `causalFlags` + `SignalVariant` 实时改写相关频段（尤其是先兆预波），让玩家能亲自拨回去验证未来已被改写。
3. **良性阻力，禁止恶性繁琐**：不要加无意义的倒计时等待条、不可跳过动画或重复刷数值。每个操作阻力必须绑定判断与感官反馈。
4. **视觉与美术风格**：严格遵守 `docs/ART_AND_AUDIO_BIBLE.md`（氧化枪灰机箱 + P3 琥珀荧光示波器 + 窗外阿尔卑斯暴风雪实景 + 泛黄打字机档案纸）。

## 2. 架构边界
- `src/engine/`：**纯 TypeScript 确定性逻辑**，严禁引入 React / DOM / `window`。所有新法则（如双载波相位合成、磁带对比、多结局结算、存档序列化）必须先在此处实现并写满 Vitest 单元测试。
- `src/content/shifts/`：**纯数据驱动班次**。新增 Shift 3/4/5 时在独立文件中导出 `ShiftDefinition` 并注册到 `src/content/shifts/index.ts`。
- `src/audio/radioAudioEngine.ts`：Web Audio 离线程序化合成，不得反向修改游戏状态。
- `src/components/`：实体仪器 Canvas/SVG 视图层，仅派发 `GameAction`。

## 3. 工程与 Git 纪律（Windows PowerShell 注意事项）
- 本机 PowerShell 若受执行策略限制，优先使用 `npm.cmd` 而非 `npm`：
  - 运行单元测试：`npm.cmd run test`
  - 类型检查：`npm.cmd run typecheck`
  - 生产构建：`npm.cmd run build`
  - 本地运行：`npm.cmd run dev`
- **大改动前先提交 Git 备份**；每完成一个独立 Milestone（且 `test` + `typecheck` + `build` 全绿）立刻做一个清晰语义化的 `git commit`。
- 不留废弃中间文件；构建缓存（`dist/`, `*.tsbuildinfo`）不得提交进 Git。
