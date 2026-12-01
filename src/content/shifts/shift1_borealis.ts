import { angularDeltaDeg } from '../../engine/signalPhysics';
import type { ShiftDefinition } from '../../engine/types';

export const SHIFT_1_BOREALIS: ShiftDefinition = {
  id: 'shift1',
  index: 0,
  code: 'SHIFT 01',
  title: '北极光二号失联案',
  dateLabel: '1983-11-14 · 雪夜',
  startClock: '23:14',
  ambientTempC: -14,
  initialEmf: 16,
  briefingMemoTitle: '值班交接便笺 · 23:10 留',
  briefingMemoBody: [
    '接班人：冷杉谷今晚迎来十年最强暴风雪。外线电话全部断绝，只有 K-09 短波接收机还能穿透漂移层。',
    '刚才 96.8 kHz 现世波段传来过极地救援车队【北极光二号（BOREALIS-2）】的呼救，他们正驶向峡谷深处。请核查所有时间波段的回波与先兆，在发报台向他们发送正确的渡谷路线与认证暗语。',
  ],
  memoNotes: [
    '现世实频（94–102 kHz）：听清北极光二号此刻的呼救与方位（约东南方向）。',
    '先兆预波（102–108 kHz）：东北方（~042°）似乎有极快的高速压缩电文，录带后试 0.5x。',
    '过往回波（88–94 kHz）：西南湖区（~216°）滞留着三天前的工程巡检带，录带后试 REV。',
  ],
  signals: [
    {
      id: 's1-buoy',
      callsign: 'METEO-09 浮标',
      band: 'PRESENT',
      frequencyKHz: 94.4,
      azimuthDeg: 355,
      filterCenter: 0.5,
      encoding: 'CLEAN',
      waveformProfile: 'MORSE_BEACON',
      sectorId: 'A-2',
      timestampLabel: '1983-11-14 23:15 [现世自动信标]',
      rawTranscript:
        '【北峰自动气象浮标】气压 968 hPa 急降。室外温度 -14°C，阵风 11 级。电离层漂移系数 1.84（异常活跃）。注意：88–94 kHz 与 102–108 kHz 出现清晰时间旁瓣。',
      acousticSignatureNote: '声学特征：规则机械等幅报（CW）+ 暴风雪风切声',
      morseHint: '..-. --- --.',
    },
    {
      id: 's1-present-borealis',
      callsign: 'BOREALIS-2 救援队',
      band: 'PRESENT',
      frequencyKHz: 96.8,
      azimuthDeg: 118,
      filterCenter: 0.52,
      encoding: 'CLEAN',
      waveformProfile: 'ORGANIC_VOICE',
      sectorId: 'C-4',
      timestampLabel: '1983-11-14 23:18 [现世实频 LIVE]',
      rawTranscript:
        '“九号站！这里是北极光二号！能见度不足三米，我们距离【B-4 石拱桥】只剩十五分钟车程。桥面能通车吗？如果需要绕道，请给出具体坐标和工兵暗语——暴风雪里伪信号太多，没有暗语我不敢让队员改道！”',
      acousticSignatureNote: '声学特征：真实人声呼吸起伏 + 柴油履带车引擎低鸣 + 风噪',
      variants: [
        {
          requiresFlags: ['shift1_saved_perfect'],
          timestampLabel: '1983-11-14 23:29 [现世实频 · 已确认转向]',
          rawTranscript:
            '“收到！暗语【松脂-7】核对无误！全队正在转向 C-2 旧木厂浅滩，已发射绿色确认信号弹。九号站，谢谢你救了我们五条命！”',
          rewrittenTag: '救援已转向',
        },
        {
          requiresFlags: ['shift1_saved_partial'],
          timestampLabel: '1983-11-14 23:31 [现世实频 · 迟疑改道]',
          rawTranscript:
            '“暗语对不上……但你们提到了 C-2 旧木厂，我决定冒险信一次。全车减速掉头——物资雪橇滑进雪沟了，但人都在！”',
          rewrittenTag: '勉强改道',
        },
        {
          requiresFlags: ['shift1_tragic'],
          timestampLabel: '1983-11-14 23:34 [现世实频 · 信号中断]',
          rawTranscript:
            '“……桥墩在裂！主梁塌了！九号站——！！” [刺耳金属断裂声与冰水轰鸣后归于死寂]',
          rewrittenTag: '信号已失联',
        },
      ],
    },
    {
      id: 's1-future-collapse',
      callsign: 'PRE-ECHO 04:10',
      band: 'PRE_ECHO',
      frequencyKHz: 105.4,
      azimuthDeg: 42,
      filterCenter: 0.62,
      encoding: 'COMPRESSED_2X',
      waveformProfile: 'TIME_ECHO',
      sectorId: 'B-4',
      timestampLabel: '1983-11-15 04:10 [先兆预波 +5h]',
      rawTranscript:
        '“……零四点十分，北极光二号残骸位置已确认……B-4 石拱桥北桥墩在昨晚 23:33 整体垮塌，五名队员连同履带车坠入冷杉峡谷……为什么 96.8 kHz 的九号站昨晚没有警告他们改道？……”',
      acousticSignatureNote: '声学特征：2x 时域折叠压缩 + 空谷回响（录带后 0.5x 可解调）',
      variants: [
        {
          requiresFlags: ['shift1_saved_perfect'],
          timestampLabel: '1983-11-15 04:15 [先兆预波 · 未来已改写]',
          encoding: 'CLEAN',
          rawTranscript:
            '“……零四点十五分，全员五人已通过 C-2 旧木厂浅滩，安全抵达谷底避难所。B-4 石拱桥在半小时后自己塌进了冰河里……九号站那位醒着的报务员，今晚欠你一顿热汤。”',
          acousticSignatureNote: '声学特征：因果稳定 · 温暖清晰的未来日志（悲剧已被抹除）',
          rewrittenTag: '未来已改写',
        },
        {
          requiresFlags: ['shift1_saved_partial'],
          timestampLabel: '1983-11-15 04:22 [先兆预波 · 未来已偏移]',
          encoding: 'CLEAN',
          rawTranscript:
            '“……零四点二十二分，北极光二号徒步抵达避难所。因临时急转损失了物资车，两人冻伤，但五个人都活着躲过了 B-4 塌桥。要是昨晚暗语能对上，我们本可以早十分钟转向。”',
          acousticSignatureNote: '声学特征：因果偏移 · 局部存活时间线',
          rewrittenTag: '未来已偏移',
        },
        {
          requiresFlags: ['shift1_tragic'],
          timestampLabel: '1983-11-15 04:10 [先兆预波 · 悲剧已锁死]',
          encoding: 'CLEAN',
          rawTranscript:
            '“……零四点十分，B-4 石拱桥彻底坍塌。救援队无一生还。记录显示，九号站在 23 点半曾错误放行……”',
          acousticSignatureNote: '声学特征：因果坍缩 · 沉重的冷寂回波',
          rewrittenTag: '悲剧已锁死',
        },
      ],
    },
    {
      id: 's1-past-engineer',
      callsign: 'ENG-LOG 巡检带',
      band: 'PAST',
      frequencyKHz: 90.6,
      azimuthDeg: 216,
      filterCenter: 0.38,
      encoding: 'REVERSED',
      waveformProfile: 'TIME_ECHO',
      sectorId: 'D-2',
      timestampLabel: '1983-11-11 16:40 [过往回波 -3d]',
      rawTranscript:
        '“冷杉谷工程处 11 月 11 日巡检记录：B-4 石拱桥北侧主墩出现贯穿性冻裂，严禁重车通行！紧急渡谷必须绕行【C-2 旧木厂浅滩】，冰层厚度 1.4 米。本季度救援队防伪核验暗语统一变更为：【松脂-7（AMBER-7）】。”',
      acousticSignatureNote: '声学特征：电离层相位倒置回波（录带后 REV 倒放可还原）',
    },
  ],
  relayDirectives: [
    { id: 'route-b4', label: '核准通行 · B-4 石拱桥', sublabel: '按原路线直行过桥' },
    { id: 'route-c2', label: '紧急改道 · C-2 旧木厂浅滩', sublabel: '避开危桥，经浅滩冰面渡谷' },
    { id: 'route-hold', label: '原地待命 · 关闭引擎避风', sublabel: '等待天明再行动' },
  ],
  relayCiphers: [
    { id: 'cipher-none', label: '无暗语（明码直发）', sublabel: '不附带校验口令' },
    { id: 'cipher-pine3', label: '冷杉-3 (PINE-3)', sublabel: '旧季度失效口令' },
    { id: 'cipher-amber7', label: '松脂-7 (AMBER-7)', sublabel: '工兵防伪核验暗语' },
  ],
  evaluateRelay: (sub) => {
    const freqOk = Math.abs(sub.frequencyKHz - 96.8) <= 0.4;
    const azOk = angularDeltaDeg(sub.azimuthDeg, 118) <= 22;

    if (!freqOk || !azOk) {
      return {
        shiftId: 'shift1',
        tier: 'TRAGIC',
        title: '发报失准 · 救援队未能收到指令',
        summary: `你的中继波束发射在 ${sub.frequencyKHz.toFixed(1)} kHz / ${String(sub.azimuthDeg).padStart(3, '0')}°，偏离了北极光二号所在的 96.8 kHz / 118° 现世通道。暴风雪吞没了空荡的电波，车队按原计划驶上了 B-4 石拱桥。`,
        futureRewriteHint: '提示：发报前务必将接收机调准目标的【现世频率】与【天线方位】。',
        causalFlagsToAdd: ['shift1_tragic'],
        emfDelta: 10,
        flare: {
          id: 'shift1_flare',
          color: 'red',
          xNorm: 0.72,
          yNorm: 0.56,
          label: 'B-4 遇险红焰',
        },
        allowsAdvance: true,
      };
    }

    if (sub.directiveId === 'route-c2' && sub.cipherId === 'cipher-amber7') {
      return {
        shiftId: 'shift1',
        tier: 'PERFECT',
        title: '因果成功改写 · 北极光二号安全渡谷',
        summary:
          '你准确切入 96.8 kHz / 118° 并以暗语【松脂-7】取得信任。窗外东南雪幕深处升起一发耀眼的绿色确认信号弹——五名队员及时避开了半小时后崩塌的石拱桥。',
        futureRewriteHint:
          '现在立刻把主频拨回【105.4 kHz / 042° 先兆预波】，亲耳听听被你改写后的未来！',
        causalFlagsToAdd: ['shift1_saved_perfect'],
        emfDelta: 18,
        flare: {
          id: 'shift1_flare',
          color: 'green',
          xNorm: 0.76,
          yNorm: 0.62,
          label: 'C-2 安全绿焰',
        },
        allowsAdvance: true,
      };
    }

    if (sub.directiveId === 'route-c2') {
      return {
        shiftId: 'shift1',
        tier: 'PARTIAL',
        title: '因果局部偏移 · 迟疑改道生还',
        summary:
          '你向 96.8 kHz 指明了 C-2 旧木厂浅滩，但因缺少正确的核验暗语，队长在雪暴中犹豫了数分钟才被迫急转，雪橇物资坠沟，两人冻伤，但全员保住了性命。',
        futureRewriteHint: '可拨回【105.4 kHz 先兆预波】查验偏移后的未来记录。',
        causalFlagsToAdd: ['shift1_saved_partial'],
        emfDelta: 14,
        flare: {
          id: 'shift1_flare',
          color: 'amber',
          xNorm: 0.74,
          yNorm: 0.6,
          label: 'C-2 应急黄焰',
        },
        allowsAdvance: true,
      };
    }

    return {
      shiftId: 'shift1',
      tier: 'TRAGIC',
      title: '错误放行 · B-4 石拱桥垮塌',
      summary:
        '北极光二号信任了九号站的指令，未能避开隐患路段。十分钟后，96.8 kHz 传来令人窒息的石梁断裂声，东南雪谷深处升起一发短促的红色求救焰，旋即熄灭。',
      futureRewriteHint: '可点击【回溯本班时间线】重新调查过往与先兆磁带，或继续进入下一班。',
      causalFlagsToAdd: ['shift1_tragic'],
      emfDelta: 12,
      flare: {
        id: 'shift1_flare',
        color: 'red',
        xNorm: 0.72,
        yNorm: 0.56,
        label: 'B-4 遇险红焰',
      },
      allowsAdvance: true,
    };
  },
};
