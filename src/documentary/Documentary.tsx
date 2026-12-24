type Props = { flat: boolean; awake: boolean; onBack: () => void };

export function Documentary({ onBack }: Props) {
  return <button onClick={onBack}>…</button>;
}
