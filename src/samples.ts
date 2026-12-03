/**
 * Original demo artifacts (see samples/README.md). The two required showcase
 * fixtures are listed first: one RESURRECTED-path artifact and one constructed
 * PARTIAL fixture that makes NO network requests. The rest exercise specific
 * analyzer/runtime paths and are clearly labelled as constructed examples.
 */
export interface SampleDef {
  id: string;
  file: string;
  name: string;
  kind: "showcase" | "fixture";
  expected: string;
  blurb: string;
  constructed?: boolean;
}

export const SAMPLES: SampleDef[] = [
  {
    id: "sigil",
    file: "spectral-sigil.swf",
    name: "Spectral Sigil",
    kind: "showcase",
    expected: "RESURRECTED path",
    blurb: "An original rotating sigil with one button. Pure AS1/2 timeline, no external references.",
  },
  {
    id: "relic",
    file: "haunted-relic.swf",
    name: "Haunted Relic",
    kind: "showcase",
    expected: "PARTIAL path",
    blurb: "A constructed fixture carrying two inert .invalid reference strings. It makes no network requests.",
    constructed: true,
  },
  {
    id: "echo",
    file: "as3-echo.swf",
    name: "AS3 Echo",
    kind: "fixture",
    expected: "AS3 detection",
    blurb: "A minimal ActionScript 3 marker. Ruffle's AVM2 result is measured honestly.",
    constructed: true,
  },
  {
    id: "vault",
    file: "lzma-vault.swf",
    name: "LZMA Vault",
    kind: "fixture",
    expected: "LZMA decode",
    blurb: "An original ZWS (LZMA) concentric-ring glyph; exercises full LZMA decoding.",
    constructed: true,
  },
  {
    id: "fractured",
    file: "fractured.swf",
    name: "Fractured",
    kind: "fixture",
    expected: "LIMITED coverage",
    blurb: "A deliberately truncated SWF. Failure is a valid result.",
    constructed: true,
  },
  {
    id: "text",
    file: "not-an-artifact.txt",
    name: "Not an artifact",
    kind: "fixture",
    expected: "UNKNOWN format",
    blurb: "A plain-text file with no SWF signature.",
    constructed: true,
  },
];

export async function loadSampleBytes(file: string): Promise<Uint8Array> {
  const res = await fetch(`/samples/${file}`);
  if (!res.ok) throw new Error(`Could not load the sample artifact (HTTP ${res.status}).`);
  return new Uint8Array(await res.arrayBuffer());
}
