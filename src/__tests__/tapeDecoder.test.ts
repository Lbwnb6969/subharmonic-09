import { describe, expect, it } from 'vitest';
import {
  formatLiveMonitorText,
  formatTapePlaybackText,
  isPlaybackDecodingEncoding,
} from '../engine/tapeDecoder';

describe('tapeDecoder', () => {
  const sample = '安全渡谷路线是旧木厂浅滩';

  it('decodes COMPRESSED_2X only at HALF_05X', () => {
    expect(isPlaybackDecodingEncoding('COMPRESSED_2X', 'NORMAL_1X')).toBe(false);
    expect(isPlaybackDecodingEncoding('COMPRESSED_2X', 'HALF_05X')).toBe(true);
    expect(isPlaybackDecodingEncoding('COMPRESSED_2X', 'REVERSE')).toBe(false);

    const live = formatLiveMonitorText(sample, 'COMPRESSED_2X');
    expect(live).toContain('2x');
    expect(live).not.toBe(sample);

    const decoded = formatTapePlaybackText(sample, 'COMPRESSED_2X', 'HALF_05X');
    expect(decoded.decoded).toBe(true);
    expect(decoded.text).toBe(sample);
  });

  it('decodes REVERSED only at REVERSE', () => {
    expect(isPlaybackDecodingEncoding('REVERSED', 'NORMAL_1X')).toBe(false);
    expect(isPlaybackDecodingEncoding('REVERSED', 'REVERSE')).toBe(true);

    const live = formatLiveMonitorText(sample, 'REVERSED');
    expect(live).toContain('滩浅厂木旧');

    const decoded = formatTapePlaybackText(sample, 'REVERSED', 'REVERSE');
    expect(decoded.decoded).toBe(true);
    expect(decoded.text).toBe(sample);
  });
});
