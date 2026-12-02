import type { SignalEncoding, TapePlaybackMode } from './types';

export function isPlaybackDecodingEncoding(
  encoding: SignalEncoding,
  mode: TapePlaybackMode,
): boolean {
  if (mode === 'STOPPED') return false;
  switch (encoding) {
    case 'DUAL_HARMONIC': return false;
    case 'CLEAN':
      return mode === 'NORMAL_1X';
    case 'COMPRESSED_2X':
      return mode === 'HALF_05X';
    case 'REVERSED':
      return mode === 'REVERSE';
  }
}

export function getEncodingBadge(encoding: SignalEncoding): {
  label: string;
  instruction: string;
  isDistorted: boolean;
} {
  switch (encoding) {
    case 'DUAL_HARMONIC':
      return { label: '双载波拍频', instruction: '核对岸台零点与浮标偏移，收窄滤波。', isDistorted: true };
    case 'CLEAN':
      return {
        label: '标准实频',
        instruction: '直接可读',
        isDistorted: false,
      };
    case 'COMPRESSED_2X':
      return {
        label: '2x 时间压缩失真',
        instruction: '需录带后切换 [0.5x 半速] 解调',
        isDistorted: true,
      };
    case 'REVERSED':
      return {
        label: '相位倒置失真',
        instruction: '需录带后切换 [REV 倒放] 还原',
        isDistorted: true,
      };
  }
}

function reverseTextPreservingLines(input: string): string {
  return input
    .split('\n')
    .reverse()
    .map((line) => Array.from(line).reverse().join(''))
    .join('\n');
}

function compressTextVisual(input: string): string {
  // Simulates high-speed 2x chipmunk / time-compressed telemetry burst
  const compact = input.replace(/[，。！？、\s]+/g, '');
  const chars = Array.from(compact);
  let burst = '';
  for (let i = 0; i < chars.length; i += 2) {
    burst += chars[i];
    if (i % 6 === 0) burst += '»';
  }
  return `[▸▸ 2x 压缩高速电文 ▸▸] ${burst} ... [需录带 0.5x 减速]`;
}

function stretchTextVisual(input: string): string {
  const chars = Array.from(input);
  return `[0.5x 低速拖长] ${chars.slice(0, 48).join('·')}${chars.length > 48 ? '……' : ''}`;
}

/**
 * Formats live radio monitor transcript BEFORE tape forensics.
 * Distorted signals visibly show their physical distortion so players deduce which tape button to use!
 */
export function formatLiveMonitorText(rawTranscript: string, encoding: SignalEncoding): string {
  switch (encoding) {
    case 'DUAL_HARMONIC': return '主副载波互拍 ▒—▒—▒ · 相位未分离';
    case 'CLEAN':
      return rawTranscript;
    case 'COMPRESSED_2X':
      return compressTextVisual(rawTranscript);
    case 'REVERSED':
      return `[◂◂ 相位倒置回波 ◂◂]\n${reverseTextPreservingLines(rawTranscript)}`;
  }
}

/**
 * Formats tape deck playback output according to physical tape speed/direction.
 */
export function formatTapePlaybackText(
  rawTranscript: string,
  encoding: SignalEncoding,
  mode: TapePlaybackMode,
): { text: string; decoded: boolean; statusBanner: string } {
  if (mode === 'STOPPED') {
    return {
      text: '磁带已装入卡槽。选择下方 [1.0x 正常] / [0.5x 半速] / [REV 倒放] 进行物理回放。',
      decoded: false,
      statusBanner: '待机 STANDBY',
    };
  }

  if (isPlaybackDecodingEncoding(encoding, mode)) {
    const banner =
      encoding === 'COMPRESSED_2X'
        ? '0.5x 半速解调完成 · 完整电文已还原'
        : encoding === 'REVERSED'
          ? 'REV 倒放解调完成 · 相位已校正'
          : '1.0x 原速回放 · 信号清晰';
    return {
      text: rawTranscript,
      decoded: true,
      statusBanner: banner,
    };
  }

  // Mismatched playback mode -> authentic physical artifact!
  if (mode === 'REVERSE') {
    if (encoding === 'COMPRESSED_2X') {
      return {
        text: `[REV + 2x 叠加畸变]\n${reverseTextPreservingLines(compressTextVisual(rawTranscript))}`,
        decoded: false,
        statusBanner: '方向与倍速不匹配',
      };
    }
    return {
      text: `[REV 倒放输出]\n${reverseTextPreservingLines(rawTranscript)}`,
      decoded: false,
      statusBanner: '倒放模式（原带无需倒放）',
    };
  }

  if (mode === 'HALF_05X') {
    if (encoding === 'REVERSED') {
      return {
        text: `[0.5x 慢速倒置]\n${stretchTextVisual(reverseTextPreservingLines(rawTranscript))}`,
        decoded: false,
        statusBanner: '声调放慢，但仍是倒放语序',
      };
    }
    return {
      text: stretchTextVisual(rawTranscript),
      decoded: false,
      statusBanner: '0.5x 慢放（原带为常速）',
    };
  }

  // mode === 'NORMAL_1X' on distorted tape
  return {
    text: formatLiveMonitorText(rawTranscript, encoding),
    decoded: false,
    statusBanner:
      encoding === 'COMPRESSED_2X'
        ? '语速异常急促 · 尝试 [0.5x 半速]'
        : '语序完全颠倒 · 尝试 [REV 倒放]',
  };
}
