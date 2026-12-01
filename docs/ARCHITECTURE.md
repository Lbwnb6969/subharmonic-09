# 技术架构说明（ARCHITECTURE）

## 一、设计原则（为夜间 AI 持续迭代而生）

1. **核心规则与视图彻底解耦**：`src/engine/` 零 React / DOM 依赖，100% 纯 TypeScript 确定性函数，可在 Node 下通过 `vitest` 毫秒级跑完所有物理计算与完整通关推演。
2. **内容即数据（Data-Driven Shifts）**：每一班夜班（Shift）都是一个符合 `ShiftDefinition` 接口的纯数据模块，位于 `src/content/shifts/`。新增 Shift 3/4/5 时无需改动示波器、磁带机或发报机代码。
3. **因果状态机可回溯、可验证**：每个信号支持 `variants`（按世界标志位 `causalFlags` 动态切换），发报写入 `causalFlags` 后，系统自动实时刷新所有频段内容——从而无缝支持“改写未来后重听先兆频段”。

## 二、模块职责

| 目录/文件 | 职责 | 边界约定 |
| --- | --- | --- |
| `src/engine/types.ts` | 全量领域类型定义 | 新增机制时先扩类型，保持严格 `strict: true` |
| `src/engine/signalPhysics.ts` | 频率/方位/滤波锁定清晰度、高增益门槛、拟态指纹与文本遮罩算法 | 纯函数，无副作用 |
| `src/engine/tapeDecoder.ts` | 磁带录制、倍速/倒放解调、波形畸变展示文本生成 | 纯函数，所有失真可被单元测试验证 |
| `src/engine/stationSimulation.ts` | 电力预算、超载跳闸、室温/结霜、漂移 EMF 演化 | 按 `dt` 秒推进的纯状态步进函数 |
| `src/engine/gameReducer.ts` | 完整状态机 Reducer（通电、调谐、录带、发报、因果重写、切班、重来） | 所有玩家交互的唯一真相来源 |
| `src/content/shifts/*.ts` | 剧情班次、信号列表、先兆改写分支、发报选项与结局判定 | 只放内容与规则声明 |
| `src/audio/radioAudioEngine.ts` | Web Audio 实时合成器 | 仅读取只读状态快照，不反向改写游戏逻辑 |
| `src/components/*.tsx` | 实体化仪器组件（Canvas/SVG） | 仅派发 Reducer Action，不写核心判定公式 |

## 三、如何新增一个班次（Shift）

1. 在 `src/content/shifts/` 新建 `shift3_xxx.ts`，导出 `ShiftDefinition`。
2. 在 `src/content/shifts/index.ts` 注册进 `SHIFTS` 数组。
3. 如需新畸变类型（例如 `DUAL_CARRIER` 或 `MORSE_CIPHER`），先在 `types.ts` 与 `tapeDecoder.ts` 扩展并补充单元测试。
4. 在 `src/__tests__/shiftWalkthrough.test.ts` 添加该班次的完整自动化通关与坏结局测试，确保 `npm run test` 和 `npm run build` 全绿。
