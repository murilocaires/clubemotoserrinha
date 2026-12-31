export function apiUrl(): string {
  if (process.env.API_URL) return process.env.API_URL;
  if (process.env.NODE_ENV === "production") throw new Error("API_URL é obrigatória em produção.");
  return "http://127.0.0.1:3333";
}
