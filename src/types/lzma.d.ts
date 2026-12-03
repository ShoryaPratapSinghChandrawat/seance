declare module "lzma/src/lzma_worker.js" {
  export type LzmaResult = Uint8Array | number[] | string | null;
  export interface LzmaWorker {
    decompress(
      data: Uint8Array | number[],
      onFinish: (result: LzmaResult, error?: unknown) => void,
      onProgress?: (percent: number) => void,
    ): void;
    decompress(data: Uint8Array | number[]): LzmaResult;
    compress(
      data: Uint8Array | number[] | string,
      mode: number,
      onFinish: (result: number[] | null, error?: unknown) => void,
    ): void;
  }
  const mod: { LZMA: LzmaWorker; LZMA_WORKER: LzmaWorker };
  export default mod;
}
