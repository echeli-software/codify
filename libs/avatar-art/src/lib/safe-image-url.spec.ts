import { safeImageUrl } from './safe-image-url.js';

describe('safeImageUrl', () => {
  it.each([
    'https://cdn.codify.dev/sprites/hat.png',
    '/assets/sprites/hat.png',
    'data:image/png;base64,iVBORw0KGgo=',
    'data:image/webp;base64,UklGR',
    'data:image/jpeg;base64,/9j/',
    'data:image/gif;base64,R0lGOD',
    'blob:https://app.codify.dev/5d0c7c1e-1111-2222-3333-444455556666',
    'capacitor://localhost/_capacitor_file_/sprites/hat.png',
  ])('allows %s', (url) => {
    expect(safeImageUrl(url)).toBe(url);
  });

  it.each([
    'javascript:alert(1)',
    ' JavaScript:alert(1)',
    '//evil.example/x.png',
    '/\\evil.example/x.png',
    'data:text/html;base64,PHNjcmlwdD4=',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'http://cdn.codify.dev/hat.png',
    'ftp://cdn.codify.dev/hat.png',
    'capacitor://evil/x.png',
    'hat.png',
    '',
    null,
    undefined,
    42,
  ])('rejects %p', (url) => {
    expect(safeImageUrl(url)).toBeNull();
  });

  it('allows http localhost / 127.0.0.1 only with allowLocalHttp (dev)', () => {
    const urls = [
      'http://localhost:3000/api/assets/dev/1',
      'http://127.0.0.1:3000/api/assets/dev/1',
    ];
    for (const u of urls) {
      expect(safeImageUrl(u)).toBeNull();
      expect(safeImageUrl(u, { allowLocalHttp: true })).toBe(u);
    }
    expect(
      safeImageUrl('http://localhost.evil.example/x.png', {
        allowLocalHttp: true,
      }),
    ).toBeNull();
    expect(
      safeImageUrl('http://evil.example/x.png', { allowLocalHttp: true }),
    ).toBeNull();
  });
});
