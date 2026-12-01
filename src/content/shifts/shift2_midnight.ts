import { angularDeltaDeg } from '../../engine/signalPhysics';
import type { ShiftDefinition } from '../../engine/types';

export const SHIFT_2_MIDNIGHT: ShiftDefinition = {
  id: 'shift2',
  index: 1,
  code: 'SHIFT 02',
  title: '零点敲门声',
  dateLabel: '1983-11-15 · 零点',
  startClock: '00:18',
  ambientTempC: -22,
  initialEmf: 36,
  briefingMemoTitle: '紧急异动记录 · 00:18',
  briefingMemoBody: [
    '零点刚过，室外暴风雪骤然升级至 -22°C。因上一班的因果干预，山谷里的漂移驻波（EMF）明显升温。',
    '刚才 98.4 kHz 现世波段响起急促呼救，自称气象员【林岚】已被困在哨所外闸门 400 米处，恳求立刻远程解锁外闸。但别忘了《操作规程 SEC 04》——在按下发报键前，检查示波器波形，并用【高增益】扫一扫极微弱的深层频段。',
  ],
  memoNotes: [
    '配电提示：开启【高增益 AMP (+45W)】前，必须先关掉【台灯】或【电暖器】防止 100W 过载跳闸！',
    '现世实频（98.4 kHz / 305°）：仔细观察“外闸求救者”的示波器波形与声学底噪是否自然。',
    '深层先兆（106.8 kHz / 355°）与西坡方向（252°）：需要高增益才能从静态噪声中拉出微弱真相！',
  ],
  signals: [
    {
      id: 's2-mimic-gate',
      callsign: '“林岚” · 外闸呼救',
      band: 'PRESENT',
      frequencyKHz: 98.4,
      azimuthDeg: 305,
      filterCenter: 0.5,
      encoding: 'CLEAN',
      waveformProfile: 'MIMIC_DEAD_SINE',
      sectorId: 'A-1',
      timestampLabel: '1983-11-15 00:19 [现世实频 · 波形异常]',
      rawTranscript:
        '“九号站！我是气象员林岚！我就在 305° 外闸防雪门外，体温快撑不住了！快用 98.4 kHz 发出【外闸解锁脉冲】放我进去！验证暗语……是【冰川-3】对吧？求你快开门——”',
      acousticSignatureNote:
        '⚠ 异常警告：背景绝对寂静（零暴风雪风噪），示波器呈现反常光滑的 142.0 Hz 纯正弦死波！',
      variants: [
        {
          requiresFlags: ['shift2_saved_real'],
          timestampLabel: '1983-11-15 00:36 [现世实频 · 拟态失谐]',
          rawTranscript:
            '“……为什么不给 305° 开门……我们明明学会了她的声音……下一次，我们会学得更像你……” [142Hz 刺耳蜂鸣骤断]',
          rewrittenTag: '拟态已退散',
        },
      ],
    },
    {
      id: 's2-future-self',
      callsign: 'STATION-09 自回波',
      band: 'PRE_ECHO',
      frequencyKHz: 106.8,
      azimuthDeg: 355,
      filterCenter: 0.72,
      requiresHighGain: true,
      encoding: 'COMPRESSED_2X',
      waveformProfile: 'TIME_ECHO',
      sectorId: 'A-2',
      timestampLabel: '1983-11-15 01:40 [先兆预波 +1.5h · 需高增益]',
      rawTranscript:
        '“听着，这是九号站一小时后的我自己留下的紧急磁带！绝对不要给 305° 外闸开门！那个 98.4 kHz 是 142Hz 死正弦拟态体！真正的林岚被暴雪困在 252°【西坡气象棚】，她的手台冻到频偏掉到了【95.1 kHz】，开高增益就能听见她！”',
      acousticSignatureNote: '声学特征：微弱深层先兆（需高增益）· 2x 时间压缩（录带后 0.5x 破译）',
      variants: [
        {
          requiresFlags: ['shift2_saved_real'],
          timestampLabel: '1983-11-15 01:45 [先兆预波 · 未来已改写]',
          encoding: 'CLEAN',
          rawTranscript:
            '“01:45 黎明前记录：西坡气象棚应急热能信标已成功点燃，林岚体征稳定。她带来了一份令人不安的观测图——漂移层的源头不在高空，而在冷杉湖冰层下方三百米……”',
          acousticSignatureNote: '声学特征：因果稳定 · 已解锁下一夜线索（冷杉湖冰下源点）',
          rewrittenTag: '未来已改写',
        },
      ],
    },
    {
      id: 's2-past-lin',
      callsign: 'LIN-LAN 例行报备',
      band: 'PAST',
      frequencyKHz: 89.4,
      azimuthDeg: 252,
      filterCenter: 0.42,
      encoding: 'REVERSED',
      waveformProfile: 'ORGANIC_VOICE',
      sectorId: 'C-1',
      timestampLabel: '1983-11-14 18:05 [过往回波 -6h]',
      rawTranscript:
        '“九号站存档，气象员林岚 18:05 报备：我今晚驻守 252° 西坡气象棚。气压表指针刚才剧烈倒转，冷杉湖冰面下出现了规律蓝光。若夜间失联需远程启动气象棚热能信标，我的个人防伪暗语是【雪线之下（BELOW SNOWLINE）】。”',
      acousticSignatureNote: '声学特征：相位倒置过往回波（录带后 REV 倒放还原）+ 真实山风底噪',
    },
    {
      id: 's2-real-lin',
      callsign: 'LIN-LAN 真实微弱信号',
      band: 'PRESENT',
      frequencyKHz: 95.1,
      azimuthDeg: 252,
      filterCenter: 0.68,
      requiresHighGain: true,
      encoding: 'CLEAN',
      waveformProfile: 'ORGANIC_VOICE',
      sectorId: 'C-1',
      timestampLabel: '1983-11-15 00:21 [现世实频 · 极微弱需高增益]',
      rawTranscript:
        '“……咳咳……九号站能听见吗……我是林岚，在 252° 西坡气象棚……手台电池冻裂频偏到 95.1 了……外面有东西学我的声音在敲铁皮……请核对我的暗语并启动【气象棚热能信标】，不然我熬不到天亮……”',
      acousticSignatureNote: '声学特征：真实颤抖人声 + 强烈风雪敲打铁皮声（高增益锁定）',
      variants: [
        {
          requiresFlags: ['shift2_saved_real'],
          timestampLabel: '1983-11-15 00:34 [现世实频 · 热能信标已点燃]',
          rawTranscript:
            '“暗语【雪线之下】确认！棚顶热能信标和应急电热丝全部启动了！门外那道影子退回雪雾里了……天亮后我带着冷杉湖冰下声呐图回哨所找你！”',
          rewrittenTag: '救援已生效',
        },
      ],
    },
  ],
  relayDirectives: [
    { id: 'unlock-outer-gate', label: '发送脉冲 · 解锁外闸铁门 (305°)', sublabel: '打开哨所主通道外闸' },
    { id: 'ignite-west-shed', label: '激活信标 · 西坡气象棚热能救援 (252°)', sublabel: '远程点亮避难棚热能与防冻信标' },
    { id: 'lockdown-silent', label: '全站静默 · 锁死所有气密闸门', sublabel: '拒绝任何外部解锁请求' },
  ],
  relayCiphers: [
    { id: 'cipher-glacier3', label: '冰川-3 (GLACIER-3)', sublabel: '外闸呼救者提及的口令' },
    { id: 'cipher-snowline', label: '雪线之下 (BELOW SNOWLINE)', sublabel: '林岚个人防伪暗语' },
    { id: 'cipher-silent', label: '无口令（静默协议）', sublabel: '不发送个人验证词' },
  ],
  evaluateRelay: (sub) => {
    // Breach condition: unlocking outer gate!
    if (sub.directiveId === 'unlock-outer-gate') {
      return {
        shiftId: 'shift2',
        tier: 'BREACH',
        title: '警报：外闸失守 · 驻波拟态体入侵',
        summary:
          '你向 305° 发送了外闸解锁脉冲。防雪铁门沉重弹开，但外面没有脚印，也没有风雪——只有一道完美的 142.0 Hz 共振波顺着走廊涌进机房。窗玻璃瞬间爬满冰裂，示波器锁死成一只冰冷的几何瞳孔。',
        futureRewriteHint: '点击【回溯本班时间线】，通过高增益与示波器波形揪出真正的林岚！',
        causalFlagsToAdd: ['shift2_breach'],
        emfDelta: 65,
        flare: {
          id: 'shift2_flare',
          color: 'red',
          xNorm: 0.28,
          yNorm: 0.44,
          label: '外闸红警',
        },
        allowsAdvance: false,
      };
    }

    const freqRealOk = Math.abs(sub.frequencyKHz - 95.1) <= 0.4;
    const azRealOk = angularDeltaDeg(sub.azimuthDeg, 252) <= 22;

    if (
      sub.directiveId === 'ignite-west-shed' &&
      sub.cipherId === 'cipher-snowline' &&
      freqRealOk &&
      azRealOk
    ) {
      return {
        shiftId: 'shift2',
        tier: 'PERFECT',
        title: '识破拟态 · 西坡气象棚热能信标已点亮',
        summary:
          '你无视了 305° 完美的 142Hz 死正弦诱饵，切断非必要负载换取高增益，精准切入 95.1 kHz / 252° 并以暗语【雪线之下】唤醒了气象棚应急热源。窗外西坡雪岭深处，一簇温暖的翠绿信标撕破了黑夜。',
        futureRewriteHint:
          '拨回【106.8 kHz / 355° 先兆预波】查验被改写的黎明记录——冷杉湖冰下的秘密正在等待第三夜。',
        causalFlagsToAdd: ['shift2_saved_real'],
        emfDelta: 15,
        flare: {
          id: 'shift2_flare',
          color: 'green',
          xNorm: 0.22,
          yNorm: 0.58,
          label: '西坡信标',
        },
        allowsAdvance: true,
      };
    }

    if (sub.directiveId === 'ignite-west-shed') {
      return {
        shiftId: 'shift2',
        tier: 'PARTIAL',
        title: '中继偏频 · 气象棚信号微弱未稳',
        summary:
          '你尝试激活西坡气象棚，但调谐频点（需 95.1 kHz / 252°）或个人防伪暗语（雪线之下）未完全吻合。应急热丝断断续续亮起又熄灭，林岚在风雪中岌岌可危。',
        futureRewriteHint: '建议【回溯本班时间线】重新校准 95.1 kHz / 252° 与正确暗语。',
        causalFlagsToAdd: ['shift2_partial'],
        emfDelta: 12,
        flare: {
          id: 'shift2_flare',
          color: 'amber',
          xNorm: 0.24,
          yNorm: 0.58,
          label: '微弱余火',
        },
        allowsAdvance: true,
      };
    }

    return {
      shiftId: 'shift2',
      tier: 'TRAGIC',
      title: '全站静默 · 熬过孤独寒夜',
      summary:
        '你拉下全站气密锁，拒绝回应任何声音。外闸的敲击声在三点钟消失了，但 95.1 kHz 处那道真实的喘息声也在凌晨四点彻底冻僵。你活到了天亮，却再也忘不掉那个频点。',
      futureRewriteHint: '可【回溯本班时间线】尝试用高增益救出真正的林岚。',
      causalFlagsToAdd: ['shift2_lockdown'],
      emfDelta: 8,
      allowsAdvance: true,
    };
  },
};
