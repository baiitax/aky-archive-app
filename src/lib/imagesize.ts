/**
 * Pure byte-level image dimension reader (PNG, JPEG, GIF, WebP) with zero native dependencies.
 * Used after magic-byte validation so `media_assets.width` / `height` store real image dimensions.
 */
export function getImageSize(buf: Buffer | Uint8Array): { width: number; height: number } | null {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength);
  if (b.length < 24) return null;

  // PNG — IHDR width/height big-endian at byte 16 / byte 20
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    const width = b.readUInt32BE(16);
    const height = b.readUInt32BE(20);
    return width > 0 && height > 0 ? { width, height } : null;
  }

  // GIF — logical screen width/height little-endian at byte 6 / byte 8
  if (b.subarray(0, 3).toString('ascii') === 'GIF') {
    const width = b.readUInt16LE(6);
    const height = b.readUInt16LE(8);
    return width > 0 && height > 0 ? { width, height } : null;
  }

  // JPEG — scan SOF markers for frame height/width
  if (b[0] === 0xff && b[1] === 0xd8) {
    let offset = 2;
    const sofMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
    while (offset + 9 < b.length) {
      if (b[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      while (offset < b.length && b[offset] === 0xff) offset += 1;
      if (offset >= b.length) break;
      const marker = b[offset];
      offset += 1;
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
        continue;
      }
      if (offset + 2 > b.length) break;
      const segLen = b.readUInt16BE(offset);
      if (segLen < 2) break;
      if (sofMarkers.has(marker)) {
        if (offset + 7 > b.length) return null;
        const height = b.readUInt16BE(offset + 3);
        const width = b.readUInt16BE(offset + 5);
        return width > 0 && height > 0 ? { width, height } : null;
      }
      if (marker === 0xda) break; // start of scan
      offset += segLen;
    }
    return null;
  }

  // WebP — RIFF container, three chunk types: VP8X, VP8 (lossy), VP8L (lossless)
  if (b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP') {
    const fourcc = b.subarray(12, 16).toString('ascii');
    if (fourcc === 'VP8X' && b.length >= 30) {
      const width = 1 + (b[24] | (b[25] << 8) | (b[26] << 16));
      const height = 1 + (b[27] | (b[28] << 8) | (b[29] << 16));
      return { width, height };
    }
    if (fourcc === 'VP8 ' && b.length >= 30) {
      const width = b.readUInt16LE(26) & 0x3fff;
      const height = b.readUInt16LE(28) & 0x3fff;
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (fourcc === 'VP8L' && b.length >= 25) {
      const bits = b.readUInt32LE(21);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >>> 14) & 0x3fff) + 1;
      return { width, height };
    }
  }

  return null;
}
