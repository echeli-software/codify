/**
 * Scheme filter for image URLs placed in markup that is injected as trusted
 * (e.g. the pet portrait's uploaded habitat/frame sprites), so only
 * image-safe URLs get through:
 *
 * - `https:` (any host)
 * - `http://localhost` / `http://127.0.0.1` only with `allowLocalHttp`
 *   (dev: the API serves uploads from `http://localhost:3000/api/...`)
 * - `data:image/(png|webp|jpeg|gif)` (no SVG: it could carry script)
 * - `blob:`
 * - `capacitor://localhost/` (the native shell's device-local sprite copies)
 * - same-origin paths starting with a single `/`
 *
 * Anything else (`javascript:`, protocol-relative `//host`, `data:text/html`,
 * plain `http:`…) returns null, i.e. "no image".
 */
export interface SafeImageUrlOptions {
  /** Allow `http://localhost` and `http://127.0.0.1` (dev builds only). */
  allowLocalHttp?: boolean;
}

const DATA_IMAGE = /^data:image\/(?:png|webp|jpeg|gif)[;,]/i;
const LOCAL_HTTP = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:[/?#]|$)/i;

export function safeImageUrl(
  url: unknown,
  opts: SafeImageUrlOptions = {},
): string | null {
  if (typeof url !== 'string' || !url) return null;
  if (url.startsWith('/'))
    return url[1] === '/' || url[1] === '\\' ? null : url;
  if (DATA_IMAGE.test(url)) return url;
  if (/^https:\/\/[^/\\]/i.test(url)) return url;
  if (/^blob:/i.test(url)) return url;
  if (/^capacitor:\/\/localhost\//i.test(url)) return url;
  if (opts.allowLocalHttp && LOCAL_HTTP.test(url)) return url;
  return null;
}
