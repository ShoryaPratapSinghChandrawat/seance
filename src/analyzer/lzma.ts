// Import the environment-agnostic worker build directly. The package index
// ("lzma") resolves its worker via require("path").join(__dirname, ...), which
// throws "__dirname is not defined" in the browser bundle. The worker source
// has no Node globals and exports the same LZMA API in Node and the browser.
import lzmaWorker from "lzma/src/lzma_worker.js";

const { decompress } = lzmaWorker.LZMA_WORKER;

/**
 * Decode the LZMA body of a ZWS-compressed SWF.
 *
 * SWF uses a "mangled" LZMA header (verified against Ruffle v0.8.0
 * swf/src/read.rs): after the 8-byte SWF header and a 4-byte compressed length,
 * the stream is 5 property bytes followed directly by raw LZMA data — the
 * standard 8-byte uncompressed-size field is absent. We reconstruct a standard
 * .lzma header (props + u64le size + data) so LZMA-JS can decode it.
 *
 * Bomb safety: LZMA-JS stops decoding at the declared uncompressed size, so the
 * caller MUST validate that size against the decompression cap before calling.
 */
export function decompressLzmaSwf(
  propsAndData: Uint8Array,
  uncompressedSize: number,
): Promise<Uint8Array> {
  if (propsAndData.length < 5) {
    return Promise.reject(new Error("LZMA stream is missing property bytes"));
  }
  if (!Number.isInteger(uncompressedSize) || uncompressedSize < 0) {
    return Promise.reject(new Error("Invalid LZMA uncompressed size"));
  }

  const header = new Uint8Array(13 + (propsAndData.length - 5));
  header.set(propsAndData.subarray(0, 5), 0);
  let size = uncompressedSize;
  for (let i = 0; i < 8; i++) {
    header[5 + i] = size % 256;
    size = Math.floor(size / 256);
  }
  header.set(propsAndData.subarray(5), 13);

  return new Promise<Uint8Array>((resolve, reject) => {
    let settled = false;
    const finish = (result: Uint8Array | number[] | string | null, error?: unknown) => {
      if (settled) return;
      settled = true;
      if (error) {
        reject(new Error(typeof error === "string" ? error : "LZMA decompression failed"));
        return;
      }
      try {
        resolve(toBytes(result));
      } catch (e) {
        reject(e instanceof Error ? e : new Error(String(e)));
      }
    };
    try {
      decompress(header, finish);
    } catch (e) {
      finish(null, e);
    }
  });
}

function toBytes(result: Uint8Array | number[] | string | null): Uint8Array {
  if (result == null) throw new Error("LZMA produced no output");
  // LZMA-JS returns a UTF-8 string only when the payload looks like text;
  // re-encoding reproduces the exact bytes. Binary payloads come back as arrays.
  if (typeof result === "string") return new TextEncoder().encode(result);
  if (result instanceof Uint8Array) return result;
  return Uint8Array.from(result, (b) => b & 255);
}
