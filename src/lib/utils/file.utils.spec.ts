import {describe, expect, it} from 'vitest';
import {type NdwuFileSizeUnits, formatSize} from './file.utils';

const RU: NdwuFileSizeUnits = {b: 'Б', kb: 'КБ', mb: 'МБ', gb: 'ГБ'};

describe('formatSize', () => {
  it('keeps current output for invalid and ordinary sizes', () => {
    expect(formatSize(0)).toBe('0 B');
    expect(formatSize(-5)).toBe('0 B');
    expect(formatSize(Number.NaN)).toBe('0 B');
    expect(formatSize(512)).toBe('512 B');
    expect(formatSize(1536)).toBe('1.5 KB');
    expect(formatSize(1024 * 1024)).toBe('1 MB');
    expect(formatSize(5 * 1024 ** 4)).toBe('5120 GB');
  });

  it('uses supplied units', () => {
    expect(formatSize(1536, RU)).toBe('1.5 КБ');
    expect(formatSize(0, RU)).toBe('0 Б');
    expect(formatSize(3 * 1024 ** 3, RU)).toBe('3 ГБ');
  });
});
