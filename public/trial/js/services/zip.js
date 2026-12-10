/** Small ZIP STORE writer, UTF-8 filenames, CRC32; no compression dependency. */
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const b of bytes) {
    crc ^= b;
    for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
export function makeZip(files) {
  const encoder = new TextEncoder(),
    parts = [],
    central = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nb = encoder.encode(name),
      data = encoder.encode(text),
      crc = crc32(data);
    let header = new Uint8Array(30 + nb.length),
      h = new DataView(header.buffer);
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x800, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, data.length, true);
    h.setUint32(22, data.length, true);
    h.setUint16(26, nb.length, true);
    header.set(nb, 30);
    parts.push(header, data);
    let c = new Uint8Array(46 + nb.length),
      v = new DataView(c.buffer);
    v.setUint32(0, 0x02014b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 20, true);
    v.setUint16(8, 0x800, true);
    v.setUint32(16, crc, true);
    v.setUint32(20, data.length, true);
    v.setUint32(24, data.length, true);
    v.setUint16(28, nb.length, true);
    v.setUint32(42, offset, true);
    c.set(nb, 46);
    central.push(c);
    offset += header.length + data.length;
  }
  const length = central.reduce((s, x) => s + x.length, 0),
    end = new Uint8Array(22),
    v = new DataView(end.buffer);
  v.setUint32(0, 0x06054b50, true);
  v.setUint16(8, central.length, true);
  v.setUint16(10, central.length, true);
  v.setUint32(12, length, true);
  v.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end], { type: 'application/zip' });
}
