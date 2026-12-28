// Parcel box isometric artwork for MX Parcel Vol Weight Calc.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}
function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (!len2) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const cx = n / 2, cy = n / 2;
  const r = n * 0.30;
  const dx = r * 0.866;
  const dy = r * 0.5;
  const stroke = Math.max(2, n * 0.036);
  const verts = [
    [cx, cy - r],
    [cx + dx, cy - dy],
    [cx + dx, cy + dy],
    [cx, cy + r],
    [cx - dx, cy + dy],
    [cx - dx, cy - dy]
  ];
  const edges = [
    [verts[0], verts[1]], [verts[1], verts[2]], [verts[2], verts[3]],
    [verts[3], verts[4]], [verts[4], verts[5]], [verts[5], verts[0]],
    [[cx, cy], verts[1]], [[cx, cy], verts[3]], [[cx, cy], verts[5]]
  ];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let minDist = Infinity;
      for (const [[ax, ay], [bx, by]] of edges) {
        const d = distToSegment(x + 0.5, y + 0.5, ax, ay, bx, by);
        if (d < minDist) minDist = d;
      }
      const ink = minDist < stroke;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x2f5746, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
