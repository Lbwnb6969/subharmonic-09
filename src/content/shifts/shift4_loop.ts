import type { ShiftDefinition } from '../../engine/types';
import { aligned, amendment, channel, finding, option } from './watchForms';

const slip = '复听 103.8 / 355°，把交班页夹在原带后面。';
export const SHIFT_4: ShiftDefinition = {
  id:'shift4', index:3, code:'SHIFT 04', title:'昨日的我', dateLabel:'1983-11-15 · 复写班',
  startClock:'02:40', initialEmf:38, ambientTempC:-27, briefingMemoTitle:'双份签名 · 退件',
  briefingMemoBody:['同一份交接单从两个方向退回。两张都签了你的名字。上一位值班员离开时，带走了门钥匙，留下了手键。'],
  memoNotes:['前任失踪夜的原盘在 90.2 / 252°。倒带后听最后一次松键。',
    '两份自报都在 98.2。把天线从西棚 252° 摇向外闸 305°，分别听一遍松键后的空白。'],
  signals:[
    channel('loop-master','前任 · 封存原带',90.2,252,.5,'C-1','11-13 02:39',
      '我把簧片掰弯了一点。松手后会多碰一下。抄完的那一面缠白线，口令「白线轴」。明晚若听见我，给有第二下的那一路寄回这盘带。',
      {encoding:'REVERSED',acousticSignatureNote:'尾部先是碰簧声，再是袖口扫过毡垫。'}),
    channel('loop-west','STATION-09',98.2,252,.5,'C-1','02:40:09 · 自报',
      '是我。你上次松键时也碰了两下。我这里还差那盘原带。窗缝里塞的棉花湿了；我去换一团，等你。',
      {acousticSignatureNote:'松键后又轻碰一下。停顿处有风，随后是拉开抽屉的摩擦声。'}),
    channel('loop-gate','STATION-09',98.2,305,.5,'A-1','02:40:09 · 自报',
      '是我。我能一字不漏地背出你上一班发过的报。把原带交给我。你看，我连你的笔迹都有。',
      {waveformProfile:'MIMIC_DEAD_SINE',acousticSignatureNote:'键开与键闭的底噪完全相同。142 Hz 单线。'}),
    channel('loop-receipt','交班卷 · 自收',103.8,355,.5,'A-2','08:40 · 复写联',
      '接班人一栏有两个名字。纸背只有一个人的笔压。',{waveformProfile:'TIME_ECHO',
      variants:[amendment('shift4_closed','08:40。原带寄到了前天。前任摸到白线，重新坐下，将弯簧的事录进了你已听过的那盘磁带。'),
        amendment('shift4_double','08:40。外闸交来两盘一模一样的带子。再放第一盘时，连机房里的呼吸声也变得等长。'),
        amendment('shift4_cut','08:40。两个呼号一齐断了。交班簿空着一格；前任的杯子留在排水槽边。')]}),
  ],
  relayDirectives:[option('return','寄回原带','按天线方向接通回送磁头'),option('cut','拆下跨接线','同时断开两份自报')],
  relayCiphers:[option('white','白线轴','检修暗记'),option('carbon','复写联','沿用电传签名')],
  evaluateRelay(tx,_flags,frame) {
    if (tx.directiveId === 'cut') return finding('shift4','shift4_cut','PARTIAL','两端断线',
      '你把跨接线绕回绝缘柱。第二天有人来领失踪人员的杯子，杯底还黏着半块方糖。',slip,2);
    if (aligned(tx,98.2,252) && tx.cipherId === 'white' &&
      frame.tapes.some(t => t.signalId === 'loop-master' && t.decoded)) {
      return finding('shift4','shift4_closed','PERFECT','原盘签收',
        '西线在松键后又轻响了一下。你在寄件人栏签了名，翻过纸才发现收件人栏的铅笔印已经褪色。',slip,3);
    }
    return finding('shift4','shift4_double','TRAGIC','复写人签收',
      '回送磁头没对上原盘的接缝。空白处被另一道九号站呼号填满。发报键抬起来时，对面还在按。',slip,24);
  },
};
