import { describe, expect, it } from "vitest";
import { packMarkBin, parseMarkBin } from "./geometry";

describe("the mark's geometry file", () => {
  it("reads back what was written: a vertex count, the positions, then the normals", () => {
    const position = new Float32Array([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    const normal = new Float32Array([0, 0, 1, 0, 1, 0, 1, 0, 0]);
    const out = parseMarkBin(packMarkBin(position, normal));
    expect(Array.from(out.position)).toEqual(Array.from(position));
    expect(Array.from(out.normal)).toEqual(Array.from(normal));
  });

  it("refuses a file whose length doesn't match its count", () => {
    const buf = packMarkBin(new Float32Array(9), new Float32Array(9));
    expect(() => parseMarkBin(buf.slice(0, buf.byteLength - 4))).toThrow();
  });
});
