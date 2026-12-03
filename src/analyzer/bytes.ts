/**
 * Bounds-checked binary readers for deterministic SWF inspection.
 * Every read is guarded: malformed or truncated input raises ParseError,
 * which the analyzer converts into a LIMITED-coverage report instead of a crash.
 */

export class ParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ParseError";
  }
}

/** Decode bytes as Latin-1 (one character per byte) for byte-level string scans. */
export function latin1(bytes: Uint8Array): string {
  let out = "";
  // Chunk to avoid argument-count limits on String.fromCharCode.
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    out += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return out;
}

export class ByteReader {
  private pos = 0;

  constructor(private readonly data: Uint8Array) {}

  get position(): number {
    return this.pos;
  }

  get remaining(): number {
    return this.data.length - this.pos;
  }

  get length(): number {
    return this.data.length;
  }

  eof(): boolean {
    return this.pos >= this.data.length;
  }

  private need(n: number): void {
    if (n < 0 || this.pos + n > this.data.length) {
      throw new ParseError(
        `Unexpected end of data: need ${n} byte(s) at offset ${this.pos}, ${this.remaining} remaining`,
      );
    }
  }

  u8(): number {
    this.need(1);
    return this.data[this.pos++];
  }

  u16(): number {
    this.need(2);
    const v = this.data[this.pos] | (this.data[this.pos + 1] << 8);
    this.pos += 2;
    return v;
  }

  u32(): number {
    this.need(4);
    const v =
      (this.data[this.pos] |
        (this.data[this.pos + 1] << 8) |
        (this.data[this.pos + 2] << 16) |
        (this.data[this.pos + 3] << 24)) >>>
      0;
    this.pos += 4;
    return v;
  }

  /** Unsigned 8.8 fixed-point (SWF frame rate). */
  fixed8(): number {
    return this.u16() / 256;
  }

  bytes(n: number): Uint8Array {
    this.need(n);
    const v = this.data.subarray(this.pos, this.pos + n);
    this.pos += n;
    return v;
  }

  skip(n: number): void {
    this.need(n);
    this.pos += n;
  }

  /** Null-terminated string (SWF STRING field). */
  cString(): string {
    const start = this.pos;
    while (this.pos < this.data.length && this.data[this.pos] !== 0) this.pos++;
    if (this.pos >= this.data.length) throw new ParseError("Unterminated string");
    const s = latin1(this.data.subarray(start, this.pos));
    this.pos++; // consume the null terminator
    return s;
  }
}

/** MSB-first bit reader used by RECT, MATRIX and shape records. */
export class BitReader {
  private bytePos = 0;
  private bitPos = 0;

  constructor(private readonly data: Uint8Array) {}

  bit(): number {
    if (this.bytePos >= this.data.length) {
      throw new ParseError("Unexpected end of bit stream");
    }
    const b = (this.data[this.bytePos] >> (7 - this.bitPos)) & 1;
    this.bitPos++;
    if (this.bitPos === 8) {
      this.bitPos = 0;
      this.bytePos++;
    }
    return b;
  }

  ubits(n: number): number {
    if (n < 0 || n > 32) throw new ParseError(`Invalid bit count ${n}`);
    let v = 0;
    for (let i = 0; i < n; i++) v = v * 2 + this.bit();
    return v;
  }

  sbits(n: number): number {
    if (n === 0) return 0;
    const v = this.ubits(n);
    const half = 2 ** (n - 1);
    return v >= half ? v - 2 ** n : v;
  }

  align(): void {
    if (this.bitPos !== 0) {
      this.bitPos = 0;
      this.bytePos++;
    }
  }

  /** Byte offset just past the bits consumed so far (rounded up). */
  get byteOffset(): number {
    return this.bytePos + (this.bitPos !== 0 ? 1 : 0);
  }
}
