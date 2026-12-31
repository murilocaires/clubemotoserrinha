import { home } from "@/content/home";

export default function Loading() {
  return (
    <p role="status" className="text-text-muted">
      {home.loading}…
    </p>
  );
}
