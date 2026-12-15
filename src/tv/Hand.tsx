import { cx } from "../lib/cx";

/**
 * A show's name in his hand, in his ink. A stand-in face (Aref Ruqaa) until his own handwriting is traced (spec,
 * Open 4); the break reveals it right to left, the way it is written, with a clip-path. Callers won't change when
 * the traced strokes replace it.
 */
export function Hand({ name, className }: { name: string; className?: string }) {
  return (
    <span data-hand className={cx("font-hand leading-[1.3] font-bold text-ink-lit", className)}>
      {name}
    </span>
  );
}
