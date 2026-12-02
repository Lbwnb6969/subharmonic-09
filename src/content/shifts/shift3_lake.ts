import type { ShiftDefinition } from '../../engine/types';
import { aligned, amendment, channel, finding, option } from './watchForms';

const receipt = '请在 104.6 kHz / 216° 抄收巡冰员晨报。';
export const SHIFT_3: ShiftDefinition = {
  id: 'shift3', index: 2, code: 'SHIFT 03', title: '冷杉湖冰下脉动',
  dateLabel: '1983-11-15 · 冰汛', startClock: '01:35', ambientTempC: -25, initialEmf: 32,
  briefingMemoTitle: 'D-2 · 三百米测深线',
  briefingMemoBody: ['湖底传来两道载波。岸边值守的人把耳朵贴到救生艇上，数出第三下才听见自己的心跳。'],
  memoNotes: ['岸台旧带 91.2 / 216° 记有滤波零点。浮标摩斯 97.2 / 216° 报当夜偏移。',
    '两数相加，调入 99.6 / 216°。留一盘分离后的副载波，给岸台作反相基准。'],
  signals: [
    channel('lake-zero','岸台校表带',91.2,216,.5,'D-2','11-14 18:12',
      '检修簿：滤波鼓零点 0.40。冰下副瓣向右偏；偏移量由浮标逐夜测得。',{encoding:'REVERSED'}),
    channel('lake-buoy','无人浮标 03',97.2,216,.5,'D-2','01:36 · 自动拍发',
      '浮标报码 02 04。校表单换算：正二十四格，每格 0.01。水深三百米。',{
        waveformProfile:'MORSE_BEACON', morseHint:'101011101110111000101010101110000000', acousticSignatureNote:'继电器等距落键；无人应答。',
        variants:[{requiresFlags:['shift2_saved_real'],rawTranscript:'林岚压住浮标电键：我量过两遍，向右二十四格，每格 0.01。那根测深线还在往下走。',rewrittenTag:'西棚人工复测'}]}),
    channel('lake-pair','水听器甲乙线',99.6,216,.64,'D-2','01:39 · 双载波',
      '乙线清晰。把本段录作反相样带。岸台校验词「铅坠」。维持反相，冰底就会松开测深线。',
      {encoding:'DUAL_HARMONIC',waveformProfile:'TIME_ECHO',acousticSignatureNote:'拍音消失，铅坠触底两响。'}),
    channel('lake-future','巡冰员晨报',104.6,216,.5,'D-2','07:42 · 尚未寄出',
      '探杆伸进冰孔，三百米缆绳都没碰到底。岸边的人还在等。',{waveformProfile:'TIME_ECHO',
      variants:[amendment('shift3_stable','07:42。铅坠触底。水听器线收回来时，线上挂着昨夜落水的手套。'),
        amendment('shift3_storm','07:42。冰孔翻出黑水。巡冰册最后一行只有被水洇开的姓。'),
        amendment('shift3_cordon','07:42。岗亭收走了巡冰册。封条压住昨日最后一串靴印。')]}),
  ],
  relayDirectives:[option('phase','反相回送','从样带接入乙线'),option('drive','强励磁','将全部励磁电流送入冰腔'),option('publish','公开坐标','开放测深电路供外站抄收')],
  relayCiphers:[option('lead','铅坠','岸台校验'),option('open','明码','不加密')],
  evaluateRelay(tx, _flags, frame) {
    if (tx.directiveId === 'publish') return finding('shift3','shift3_cordon','PARTIAL','岸线被接管',
      '坐标落进山外的抄报机。第一辆军车开上冰面以前，巡冰员已经被请下船。',receipt,9);
    if (tx.directiveId === 'phase' && tx.cipherId === 'lead' && aligned(tx,99.6,216) &&
      frame.tapes.some(t => t.signalId === 'lake-pair' && t.decoded)) {
      return finding('shift3','shift3_stable','PERFECT','冰腔归零',
        '样带上的第二下触底声与湖底相消。手摇绞盘终于肯往回转，岸边的人把结霜的手从轮辐上摘下来。',receipt,4);
    }
    return finding('shift3','shift3_storm','TRAGIC','冰腔失谐',
      '励磁绕组未能抵消乙线，冰腔把第一次脉冲原样送回。第二次抵岸时，码头的铁环全断了。',receipt,30);
  },
};
