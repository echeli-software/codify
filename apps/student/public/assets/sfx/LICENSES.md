# Sound kit

The sounds in this folder are original cues, mixed from recordings of real instruments. The recordings are by Versilian Studios:

- Versilian Community Sample Library (VCSL), https://github.com/sgossner/VCSL
- VSCO 2: Community Edition, https://github.com/sgossner/VSCO-2-CE

License of both: Creative Commons CC0 1.0 Universal (public domain dedication), https://creativecommons.org/publicdomain/zero/1.0/

The score is in `tools/scripts/sfx/cues.mjs` and the list of recordings in `tools/scripts/sfx/instruments.mjs`. Regenerate with `node tools/scripts/build-sfx.mjs` (needs ffmpeg). Do not edit the mp3 files by hand; the build replaces them.
