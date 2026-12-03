# Third-party software & license review

SÉANCE is released under the **MIT License** (see `LICENSE`, © 2026 Shorya Pratap
Singh Chandrawat). This file records the exact bundled dependencies and the
license review performed before treating that choice as final.

## Review result

A scan of the full installed dependency tree (`node_modules`, **160 packages**)
found **no copyleft licenses** (no GPL / AGPL / LGPL / SSPL). Distribution:

| License | Count | Notes |
|---|---:|---|
| MIT | 135 | Permissive |
| Apache-2.0 | 5 | Permissive (incl. TypeScript, dev-only) |
| ISC | 7 | Permissive |
| BSD-2-Clause / BSD-3-Clause | 4 | Permissive |
| OFL-1.1 | 3 | SIL Open Font License — the bundled fonts |
| MIT OR Apache-2.0 | 1 | Ruffle (dual-licensed; used under MIT) |
| MIT-0 | 2 | MIT No Attribution (permissive, dev transitive) |
| BlueOak-1.0.0 | 1 | Permissive (`lru-cache`, dev transitive) |
| CC0-1.0 | 1 | Public-domain dedication (permissive, dev transitive) |
| CC-BY-4.0 | 1 | Attribution-only data (`caniuse-lite`, build-time) |

All are compatible with distributing SÉANCE under MIT. No GPL component is
included. Exact versions are pinned in `package-lock.json`.

## Direct dependencies (exact installed versions)

| Package | Version | Role | Bundled in app? | License |
|---|---:|---|---|---|
| `react` | 19.3.1 | UI runtime | Yes | MIT |
| `react-dom` | 19.3.1 | DOM renderer | Yes | MIT |
| `zod` | 4.6.7 | Schema validation (client + server) | Yes | MIT |
| `lzma` | 2.3.2 | LZMA-JS, ZWS SWF decompression | Yes | MIT |
| `@ruffle-rs/ruffle` | 0.8.0 | Self-hosted Flash runtime | Yes (copied to `/ruffle`) | MIT OR Apache-2.0 |
| `@fontsource/cormorant-garamond` | 5.3.0 | Display font | Yes | OFL-1.1 |
| `@fontsource/space-grotesk` | 5.3.0 | Body font | Yes | OFL-1.1 |
| `@fontsource/ibm-plex-mono` | 5.3.0 | Mono font | Yes | OFL-1.1 |
| `tsx` | 4.23.15 | Runs the TypeScript server | Server runtime | MIT |
| `vite` | 7.3.8 | Dev server / build | Dev only | MIT |
| `@vitejs/plugin-react` | 5.2.0 | React integration | Dev only | MIT |
| `typescript` | 5.9.3 | Type checking | Dev only | Apache-2.0 |
| `vitest` | 4.1.12 | Test runner | Dev only | MIT |
| `fast-check` | 4.11.0 | Property-based testing | Dev only | MIT |
| `jsdom` | 27.4.0 | DOM test environment (Node 20-compatible) | Dev only | MIT |
| `@testing-library/react` | 16.3.3 | UI tests | Dev only | MIT |
| `@types/node` | 22.20.7 | Node types | Dev only | MIT |
| `@types/react` | 19.3.3 | React types | Dev only | MIT |
| `@types/react-dom` | 19.3.0 | React DOM types | Dev only | MIT |

> **Why jsdom is pinned to 27.x:** jsdom 31 depends on `undici` 8, which binds
> `zlib.createZstdDecompress` at module load — an API only present in Node 22.15+.
> That made the jsdom test workers crash on Node 20. jsdom 27.4.0 has no `undici`
> dependency and officially supports Node `^20.19.0 || ^22.12.0`, so the full test
> suite runs on both Node 20 and 22. This is a dev/test-only dependency; the
> application itself does not use the npm `undici` package.

## Self-hosted Ruffle assets

`scripts/sync-ruffle.mjs` copies these from the pinned `@ruffle-rs/ruffle@0.8.0`
package into `public/ruffle/` (git-ignored, regenerated on install). No runtime
CDN is used. The package's license files are copied alongside the assets:

- `ruffle.js`
- `ruffle_web_bg.QDRSAAAZ.wasm`
- `ruffle_web-wasm_mvp_bg.UMWKJ7EM.wasm` (fallback build)
- `LICENSE_MIT`, `LICENSE_APACHE`

Ruffle is dual-licensed MIT OR Apache-2.0; SÉANCE uses it under the MIT option.

## Fonts (OFL-1.1)

Cormorant Garamond, Space Grotesk and IBM Plex Mono are bundled via `@fontsource`
(latin subsets) under the SIL Open Font License 1.1. The OFL permits bundling and
redistribution with this software; the fonts are not sold standalone and remain
under the OFL. Each `@fontsource` package ships its own OFL license text.

## Attribution (CC-BY-4.0)

`caniuse-lite@1.0.30001828` (browser-compatibility data © Alexis Deveria and
contributors, CC-BY-4.0) is a **build-time** transitive dependency of the Vite
toolchain. Its data is not redistributed as part of the application bundle; it
is used only during development/build to resolve browser targets.

## Original assets

All sample SWF artifacts, art, copy and the sigil/orbital artwork are original
(see `samples/README.md`). No third-party Flash content, copyrighted samples,
unlicensed music, or trademarks are included.
