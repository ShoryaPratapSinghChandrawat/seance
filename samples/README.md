# Original sample artifacts

Every artifact here is **original** and constructed byte-by-byte from the SWF /
AVM1 / AVM2 file formats (verified against the Ruffle v0.8.0 `swf` crate reader).
No third-party Flash content, tools, fonts, or trademarks are used. **None of
these artifacts make network requests.** The "external references" fixture only
pushes inert strings onto the AVM1 stack (Push/Pop) using RFC-2606 `.invalid`
hosts, which can never resolve.

## Fixtures

| File | Format | Expected path | Notes |
|---|---|---|---|
| `spectral-sigil.swf` | FWS v6, AS1/2 | **RESURRECTED** | Rotating sigil + one button (GotoFrame). No external references. The primary showcase. |
| `haunted-relic.swf` | CWS v8 (zlib), AS1/2 | **PARTIAL** | Constructed fixture with two inert `.invalid` reference strings. No network action. |
| `as3-echo.swf` | FWS v10, AS3 | AS3 detection | FileAttributes(AS3) + a minimal DoAbc2. Ruffle's AVM2 result is measured honestly. |
| `lzma-vault.swf` | ZWS v13 (LZMA) | LZMA decode | Concentric-ring glyph; exercises full LZMA decoding to COMPLETE coverage. |
| `fractured.swf` | truncated CWS | LIMITED / LOAD_FAILED | Deliberately truncated. Failure is a valid result. |
| `not-an-artifact.txt` | plain text | UNKNOWN | No SWF signature; demonstrates honest rejection. |

The two required showcase buttons in the UI are **Spectral Sigil** (RESURRECTED
path) and **Haunted Relic** (constructed PARTIAL fixture). The others are extra
fixtures that exercise specific analyzer/runtime paths.

## Regenerate

```sh
npm run samples
# equivalent to:
node scripts/make-samples.mjs        # FWS / CWS / AS3 / truncated / text fixtures
python3 scripts/make-lzma-sample.py  # ZWS (LZMA) fixture via Python's stdlib lzma
```

`make-samples.mjs` builds the SWF bytes directly (header, RECT, tags, shapes,
matrices, buttons, AVM1 actions, and a minimal valid ABC). `make-lzma-sample.py`
uses Python's standard-library `lzma` to produce a `.lzma` stream, then strips the
8-byte size field to match SWF's ZWS layout (props + raw data).

## A note on runtime verification

The analyzer's parsing of these fixtures is covered by automated tests
(`tests/samples.test.ts`). Whether each fixture *visually runs* in Ruffle is a
real-browser check (Ruffle is WebAssembly and cannot execute in the Node/jsdom
test environment). The spectral sigil has been confirmed running to a
**RESURRECTED** passport in headless Chromium on the production build; see
`docs/VERIFICATION.md` for the verification matrix and the live-browser result.
