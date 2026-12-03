declare module "lzma" {
  export type LzmaResult = Uint8Array | number[] | string | null;
  export function decompress(
    data: Uint8Array | number[],
    onFinish: (result: LzmaResult, error?: unknown) => void,
    onProgress?: (percent: number) => void,
  ): void;
  export function decompress(data: Uint8Array | number[]): LzmaResult;
  export function compress(
    data: Uint8Array | number[] | string,
    mode: number,
    onFinish: (result: number[] | null, error?: unknown) => void,
  ): void;
  export function LZMA(): {
    decompress: typeof decompress;
    compress: typeof compress;
  };
}
