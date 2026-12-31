export function LoadingMessage({ text }: { text: string }) {
  return (
    <p role="status" className="text-text-muted">
      {text}…
    </p>
  );
}
