# avatar-art

Outlined pet renderer for Codify: 10 hand-drawn species plus modular
"monstrinhos", rendered as SVG strings (`renderPetSvg`) or through the
`<cdf-pet>` Angular component. Animations live in
`src/lib/pet-animations.scss` (exported as `@codify/avatar-art/scss/pet-animations`).

Art rules: docs/superpowers/specs/2026-12-01-avatar-and-pets-design.md §7.4.

## Running unit tests

Run `NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm nx test avatar-art`.
