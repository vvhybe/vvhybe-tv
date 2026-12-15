/*
 * The silver mark's geometry, built once (scripts/build-mark.ts) into public/mark.bin: a little-endian Uint32
 * vertex count, then the positions (count × 3 float32), then the normals (the same), in logo units, centred.
 */

/** How deep the mark is extruded, in logo units, as vvhybe.com's hero has it. */
export const MARK_DEPTH = 360;

export function packMarkBin(position: Float32Array, normal: Float32Array): ArrayBuffer {
  const count = position.length / 3;
  const buf = new ArrayBuffer(4 + count * 24);
  new DataView(buf).setUint32(0, count, true);
  new Float32Array(buf, 4, count * 3).set(position);
  new Float32Array(buf, 4 + count * 12, count * 3).set(normal);
  return buf;
}

export function parseMarkBin(buf: ArrayBuffer) {
  const count = new DataView(buf).getUint32(0, true);
  if (buf.byteLength !== 4 + count * 24) throw new Error(`mark.bin: ${buf.byteLength} bytes for ${count} vertices`);
  // float32 views need 4-byte alignment, which the 4-byte count keeps
  return {
    position: new Float32Array(buf, 4, count * 3),
    normal: new Float32Array(buf, 4 + count * 12, count * 3),
  };
}
