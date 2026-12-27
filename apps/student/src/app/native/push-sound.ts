/**
 * The Codify notification sound (docs/17 §Push sound), rendered by
 * `tools/scripts/build-sfx.mjs` into the Android `res/raw` folder and the
 * iOS app bundle.
 */
export const PUSH_SOUND_FILE = 'codify_notification.wav';

/**
 * Android notification channel for pushes. Its sound is fixed once it
 * exists on a phone: to change the sound later, use a new id here, in the
 * API's `fcm-push.provider.ts` and in AndroidManifest.xml.
 */
export const PUSH_CHANNEL_ID = 'codify_updates';
