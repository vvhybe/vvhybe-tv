import { describe, expect, it } from "vitest";
import { fillIn } from "./olddom";

// a node as old browsers have it: children, attributes, append; none of the methods fillIn adds
class OldNode {
  children: unknown[] = [];
  attrs = new Map<string, string>();
  get firstChild() {
    return this.children[0] ?? null;
  }
  removeChild(c: unknown) {
    this.children.splice(this.children.indexOf(c), 1);
    return c;
  }
  append(...cs: unknown[]) {
    this.children.push(...cs);
  }
  hasAttribute(n: string) {
    return this.attrs.has(n);
  }
  setAttribute(n: string, v: string) {
    this.attrs.set(n, v);
  }
  removeAttribute(n: string) {
    this.attrs.delete(n);
  }
}
type Filled = OldNode & {
  replaceChildren(...cs: unknown[]): void;
  toggleAttribute(n: string, force?: boolean): boolean;
};
const node = () => new OldNode() as Filled;
fillIn(OldNode.prototype);

describe("the DOM methods an old TV's browser lacks", () => {
  it("replaceChildren empties a node, or puts others in its children's place", () => {
    const n = node();
    n.append("a", "b");
    n.replaceChildren();
    expect(n.children).toEqual([]);
    n.append("a");
    n.replaceChildren("c", "d");
    expect(n.children).toEqual(["c", "d"]);
  });

  it("toggleAttribute sets or removes an attribute, forced or flipped, and says which", () => {
    const n = node();
    expect(n.toggleAttribute("data-on", true)).toBe(true);
    expect(n.attrs.get("data-on")).toBe("");
    expect(n.toggleAttribute("data-on", true)).toBe(true);
    expect(n.toggleAttribute("data-on")).toBe(false);
    expect(n.hasAttribute("data-on")).toBe(false);
    expect(n.toggleAttribute("data-on", false)).toBe(false);
    expect(n.toggleAttribute("data-on")).toBe(true);
  });

  it("leaves a browser's own methods alone", () => {
    const own = () => true;
    const proto = { replaceChildren: own, toggleAttribute: own };
    fillIn(proto);
    expect(proto.replaceChildren).toBe(own);
    expect(proto.toggleAttribute).toBe(own);
  });
});
