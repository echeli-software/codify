import { formatBytes } from './bytes.pipe';

describe('formatBytes', () => {
  it('never prints the bare "byte" unit', () => {
    expect(formatBytes(0, 'en-US')).toBe('0 kB');
    expect(formatBytes(300, 'en-US')).toBe('1 kB');
  });

  it('scales to the largest fitting unit', () => {
    expect(formatBytes(36 * 1024, 'en-US')).toBe('36 kB');
    expect(formatBytes(1.5 * 1024 * 1024, 'en-US')).toBe('1.5 MB');
    expect(formatBytes(1.5 * 1024 * 1024, 'pt-BR')).toBe('1,5 MB');
  });
});
