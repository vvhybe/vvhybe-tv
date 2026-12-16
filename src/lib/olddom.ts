// The DOM methods the channel uses that an old TV's browser lacks (a 2018 Samsung's is Chromium 56:
// replaceChildren came in 86, toggleAttribute in 69), added where they are missing and nowhere else. The legacy
// build's polyfills cover the language; these are the page's.

type OldElement = {
  readonly firstChild: unknown;
  removeChild(child: never): unknown;
  append(...nodes: never[]): void;
  hasAttribute(name: string): boolean;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
};

/** Adds replaceChildren and toggleAttribute to `proto` (Element.prototype in the page) if it hasn't them. */
export function fillIn(proto: object) {
  const p = proto as Partial<Record<"replaceChildren" | "toggleAttribute", unknown>>;
  p.replaceChildren ??= function (this: OldElement, ...nodes: never[]) {
    while (this.firstChild) this.removeChild(this.firstChild as never);
    this.append(...nodes);
  };
  p.toggleAttribute ??= function (this: OldElement, name: string, force?: boolean) {
    const on = force ?? !this.hasAttribute(name);
    if (!on) this.removeAttribute(name);
    else if (!this.hasAttribute(name)) this.setAttribute(name, "");
    return on;
  };
}

if (typeof Element !== "undefined") fillIn(Element.prototype);
