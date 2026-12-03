#!/usr/bin/env python3
"""Generate the original LZMA-compressed (ZWS) sample fixture.

Python's standard-library `lzma` produces a standard .lzma stream
(5 property bytes + 8-byte uncompressed size + raw data). SWF's ZWS layout omits
the 8-byte size field (verified against Ruffle v0.8.0 swf/src/read.rs), so we
strip bytes 5:13 and prepend the SWF header + a 4-byte compressed length.

The artifact is an original concentric-ring "vault" glyph. It makes no network
requests. Run: python3 scripts/make-lzma-sample.py
"""
import lzma
import struct
import math
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "samples")


def u16(v):
    return struct.pack("<H", v)


def u32(v):
    return struct.pack("<I", v)


class BitWriter:
    def __init__(self):
        self.out = bytearray()
        self.cur = 0
        self.n = 0

    def bit(self, b):
        self.cur = (self.cur << 1) | (b & 1)
        self.n += 1
        if self.n == 8:
            self.out.append(self.cur)
            self.cur = 0
            self.n = 0

    def ubits(self, v, n):
        for i in range(n - 1, -1, -1):
            self.bit((v >> i) & 1)

    def sbits(self, v, n):
        v = int(round(v))
        x = (v + (1 << n)) if v < 0 else v
        self.ubits(x, n)

    def done(self):
        if self.n:
            self.out.append(self.cur << (8 - self.n))
        return bytes(self.out)


def sbits_needed(v):
    v = int(round(v))
    if v == 0:
        return 1
    for n in range(1, 32):
        if -(1 << (n - 1)) <= v <= (1 << (n - 1)) - 1:
            return n
    return 32


def rect(xmin, ymin, xmax, ymax):
    n = max(sbits_needed(xmin), sbits_needed(ymin), sbits_needed(xmax), sbits_needed(ymax), 1)
    bw = BitWriter()
    bw.ubits(n, 5)
    bw.sbits(xmin, n)
    bw.sbits(xmax, n)
    bw.sbits(ymin, n)
    bw.sbits(ymax, n)
    return bw.done()


def tag(code, payload):
    if len(payload) < 0x3F:
        return u16((code << 6) | len(payload)) + payload
    return u16((code << 6) | 0x3F) + u32(len(payload)) + payload


def circle_records(cx, cy, r, first):
    seg = 8
    k = 1 / math.cos(math.pi / seg)
    recs = []
    px, py = cx + r, cy
    recs.append(("move", round(px), round(py), first))
    for i in range(seg):
        a0 = i * 2 * math.pi / seg
        a1 = (i + 1) * 2 * math.pi / seg
        am = (a0 + a1) / 2
        ax, ay = cx + r * math.cos(a1), cy + r * math.sin(a1)
        cxp, cyp = cx + r * k * math.cos(am), cy + r * k * math.sin(am)
        recs.append(("curve", round(cxp - px), round(cyp - py), round(ax - cxp), round(ay - cyp)))
        px, py = ax, ay
    return recs


def shape_with_style(fills, lines, records):
    head = bytearray([len(fills)])
    for f in fills:
        head.append(0x00)
        head.extend(f)
    head.append(len(lines))
    for l in lines:
        head.extend(struct.pack("<H", l[0]))
        head.extend(l[1])
    nfb = 0 if not fills else max(1, math.floor(math.log2(len(fills))) + 1)
    nlb = 0 if not lines else max(1, math.floor(math.log2(len(lines))) + 1)
    head.append((nfb << 4) | nlb)
    bw = BitWriter()
    for rec in records:
        if rec[0] == "move":
            _, x, y, first = rec
            bw.bit(0)
            flags = 1
            if first.get("fill0") is not None:
                flags |= 2
            if first.get("fill1") is not None:
                flags |= 4
            if first.get("line") is not None:
                flags |= 8
            bw.ubits(flags, 5)
            n = max(1, sbits_needed(x), sbits_needed(y))
            bw.ubits(n, 5)
            bw.sbits(x, n)
            bw.sbits(y, n)
            if first.get("fill0") is not None:
                bw.ubits(first["fill0"], nfb)
            if first.get("fill1") is not None:
                bw.ubits(first["fill1"], nfb)
            if first.get("line") is not None:
                bw.ubits(first["line"], nlb)
        elif rec[0] == "curve":
            _, cx, cy, ax, ay = rec
            bw.bit(1)
            bw.bit(0)
            n = max(2, sbits_needed(cx), sbits_needed(cy), sbits_needed(ax), sbits_needed(ay))
            bw.ubits(n - 2, 4)
            bw.sbits(cx, n)
            bw.sbits(cy, n)
            bw.sbits(ax, n)
            bw.sbits(ay, n)
    bw.ubits(0, 6)
    return bytes(head) + bw.done()


def define_shape(sid, bounds, fills, lines, records):
    return tag(2, u16(sid) + rect(*bounds) + shape_with_style(fills, lines, records))


def matrix(tx=0, ty=0):
    bw = BitWriter()
    bw.bit(0)
    bw.bit(0)
    n = max(1, sbits_needed(tx), sbits_needed(ty))
    bw.ubits(n, 5)
    bw.sbits(tx, n)
    bw.sbits(ty, n)
    return bw.done()


def place(depth, character, tx, ty):
    return tag(26, bytes([0x02 | 0x04]) + u16(depth) + u16(character) + matrix(tx, ty))


BG = (20, 18, 26)
ACID = (198, 238, 141)
GOLD = (245, 200, 107)
CYAN = (143, 227, 208)


def build_body():
    tags = [tag(9, bytes(BG))]
    rings = [(2600, CYAN), (2000, BG), (1500, ACID), (900, BG), (500, GOLD)]
    for i, (r, color) in enumerate(rings, start=1):
        tags.append(define_shape(i, (-r, -r, r, r), [color], [],
                                 circle_records(0, 0, r, {"fill0": 0, "fill1": 1, "line": 0})))
    for i in range(1, len(rings) + 1):
        tags.append(place(i, i, 4800, 3600))
    tags.append(tag(1, b""))  # ShowFrame
    tags.append(tag(0, b""))  # End
    return rect(0, 0, 480 * 20, 360 * 20) + u16(24 * 256) + u16(1) + b"".join(tags)


def main():
    body = build_body()
    declared = 8 + len(body)
    # Standard .lzma: props(5) + size(8) + data. SWF omits the size field.
    compressed = lzma.compress(body, format=lzma.FORMAT_ALONE,
                               filters=[{"id": lzma.FILTER_LZMA1, "lc": 3, "lp": 0, "pb": 2,
                                         "dict_size": 1 << 23}])
    props = compressed[:5]
    data = compressed[13:]
    payload = props + data
    header = b"ZWS" + bytes([13]) + u32(declared) + u32(len(payload))
    swf = header + payload
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "lzma-vault.swf")
    with open(path, "wb") as f:
        f.write(swf)
    print(f"Wrote {path} ({len(swf)} bytes, body {len(body)} bytes)")


if __name__ == "__main__":
    main()
