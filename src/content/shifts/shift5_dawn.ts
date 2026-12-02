import type { ShiftDefinition, ShiftResolution } from '../../engine/types';
import { aligned, amendment, channel, finding, option } from './watchForms';

const records = {
  dawn: ['寂静破晓', 'The Quiet Dawn', '06:11。救援队点了两遍名。林岚把水听器借给最后一个孩子听，耳机里只有融雪滴在空桶底的声音。九号站的值班员交回钥匙，签名只有一层笔压。'],
  choir: ['永恒回波', 'Sub-Harmonic Choir', '06:11。档案员从山路上听见三遍早安，来自三个不同的清晨。接通的各站至今轮流守听。登记表的交班时间留白，纸卷每年更换。'],
  redacted: ['绝密抹除', 'Redacted Protocol', '06:11。测绘队用刀片刮掉湖名。接线员交出最后一盘原带，领回一张无字收据。此后寄往冷杉谷的信件一律盖戳退回。'],
  tenth: ['第十个声音', 'The Tenth Voice', '06:11。名册共有九人。点到最后，墙里的扬声器替值班员应了第十声。调查组拆下喇叭以后，那声「到」仍从空螺孔里传出来。'],
} as const;

type Ending = keyof typeof records;
const flags = (id: Ending) => 'shift5_' + id;
export const SHIFT_5: ShiftDefinition = {
  id:'shift5', index:4, code:'SHIFT 05', title:'黎明前的静默频段', dateLabel:'1983-11-15 · 黎明',
  startClock:'05:30', ambientTempC:-19, initialEmf:30, briefingMemoTitle:'交钥匙以前',
  briefingMemoBody:['空白调查卷已夹进机架。巡山员说，天亮前最后一次呼叫会沿全谷的旧线同时落地。'],
  memoNotes:['总机手续带 92.4 / 355°。现世汇流母线 100.2 / 355°。调查组的收件联在 107.2 / 355°。',
    '静默接地须由救援队、西棚、冰湖与旧台共同签收。场强满 70 μT 时，地线会返送。'],
  signals:[
    channel('dawn-register','总机手续带',92.4,355,.5,'A-2','11-14 16:30',
      '静默接地验词「熄灯」。请查人证、湖底反相记录、前任原盘签名；外线已封存的，按保密件移交。并线长鸣会把整座山谷留在同一声应答里。'),
    channel('dawn-bus','九站汇流排',100.2,355,.5,'A-2','05:30 · 总机',
      '山谷各站已接入。此地一旦接地，所有人将最后听见一次彼此的声音。请值班员决定要不要留下这条线。'),
    channel('dawn-receipt','调查组收件联',107.2,355,.5,'A-2','11:30 · 未签发',
      '兹收到事故报告一份。结案意见一栏空白。纸页边缘尚有积雪。',{
        waveformProfile:'TIME_ECHO',variants:(Object.keys(records) as Ending[]).map(id =>
          amendment(flags(id),records[id][2]))}),
  ],
  relayDirectives:[option('earth','静默接地','断开漂移层与谷地'),option('link','保持并线','令所有呼号共同振荡'),option('seal','移交封存','将母带与地图交出')],
  relayCiphers:[option('dark','熄灯','接地验词'),option('call','长鸣','公开应答')],
  evaluateRelay(tx,causal,frame) {
    const team = causal.includes('shift1_saved_perfect') || causal.includes('shift1_saved_partial');
    const lin = causal.includes('shift2_saved_real');
    const stable = causal.includes('shift3_stable');
    const closed = causal.includes('shift4_closed');
    let id: Ending = 'tenth';
    if (aligned(tx,100.2,355)) {
      if (tx.directiveId === 'seal' || causal.includes('shift3_cordon')) id = 'redacted';
      else if (tx.directiveId === 'link') id = 'choir';
      else if (tx.directiveId === 'earth' && tx.cipherId === 'dark' && team && lin && stable && closed && frame.driftEmf < 70) id = 'dawn';
    }
    const [title, english, deposition] = records[id];
    const tiers: Record<Ending, ShiftResolution['tier']> = {dawn:'PERFECT',choir:'PARTIAL',redacted:'PARTIAL',tenth:'TRAGIC'};
    const exhibit = [
      '北极光二号 · ' + (causal.includes('shift1_saved_partial') ? '伤员抵站' : team ? '全员抵站' : '缺席'),
      '西棚 · ' + (lin ? '林岚亲签' : '无人签收'),
      '湖岸 · ' + (stable ? '铅坠触底' : causal.includes('shift3_cordon') ? '军管封条' : '地磁风暴'),
      '旧台 · ' + (closed ? '原带签收' : causal.includes('shift4_cut') ? '跨接线已拆' : '复写重影'),
      '发报前表读数 · ' + frame.driftEmf.toFixed(1) + ' μT',
    ];
    return finding('shift5',flags(id),tiers[id],title + ' · ' + english,
      deposition + '\n\n' + exhibit.join('\n'),'收件联留在 107.2 kHz / 355°。',0);
  },
};
