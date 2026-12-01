export interface ValleyLandmark {
  id: string;
  sectorId: string;
  nameZh: string;
  nameEn: string;
  /** Compass azimuth in degrees from Station 09 (0=N, 90=E, 180=S, 270=W) */
  azimuthDeg: number;
  /** Distance from Station 09 in map percentage radius (0..42) */
  radiusPct: number;
  elevationM: number;
  note: string;
}

export const VALLEY_SECTORS = [
  'A-1', 'A-2', 'A-3', 'A-4',
  'B-1', 'B-2', 'B-3', 'B-4',
  'C-1', 'C-2', 'C-3', 'C-4',
  'D-1', 'D-2', 'D-3', 'D-4',
] as const;

export const VALLEY_LANDMARKS: ValleyLandmark[] = [
  {
    id: 'north-reflector',
    sectorId: 'A-2',
    nameZh: '北峰冰壁反射塔',
    nameEn: 'NORTH REFLECTOR',
    azimuthDeg: 355,
    radiusPct: 37,
    elevationM: 3120,
    note: '自动气象浮标与电离层冰壁回波反射面。',
  },
  {
    id: 'outer-gate',
    sectorId: 'A-1',
    nameZh: '外闸防雪通道',
    nameEn: 'OUTER GATE',
    azimuthDeg: 305,
    radiusPct: 27,
    elevationM: 2810,
    note: '距九号哨主闸门 400 米，远程脉冲可控解锁。',
  },
  {
    id: 'b4-bridge',
    sectorId: 'B-4',
    nameZh: 'B-4 石拱桥',
    nameEn: 'STONE ARCH BRIDGE',
    azimuthDeg: 42,
    radiusPct: 34,
    elevationM: 2290,
    note: '峡谷主干道旧石桥，冬季冻融裂隙多发。',
  },
  {
    id: 'c2-ford',
    sectorId: 'C-4',
    nameZh: 'C-2 旧木厂浅滩',
    nameEn: 'TIMBER MILL FORD',
    azimuthDeg: 118,
    radiusPct: 32,
    elevationM: 2140,
    note: '河床冰层厚实，紧急情况下可绕行渡谷。',
  },
  {
    id: 'lake-kaltenthal',
    sectorId: 'D-2',
    nameZh: '冷杉湖冰盆',
    nameEn: 'LAKE KALTENTHAL',
    azimuthDeg: 216,
    radiusPct: 35,
    elevationM: 1980,
    note: '强地磁异常核心区，常滞留数日前的过往电波。',
  },
  {
    id: 'west-shed',
    sectorId: 'C-1',
    nameZh: '西坡气象棚',
    nameEn: 'WEST WEATHER SHED',
    azimuthDeg: 252,
    radiusPct: 33,
    elevationM: 2560,
    note: '野外观测避难棚，配有应急热能信标。',
  },
];

export function landmarkToXY(azimuthDeg: number, radiusPct: number): { x: number; y: number } {
  const rad = (azimuthDeg * Math.PI) / 180;
  return {
    x: 50 + radiusPct * Math.sin(rad),
    y: 50 - radiusPct * Math.cos(rad),
  };
}
