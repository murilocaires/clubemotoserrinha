// Ao encerrar o turno: se há código alterado, exige `pnpm check` verde.
// Memoriza o último estado aprovado para não repetir a checagem à toa.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readInput } from "./lib.mjs";

const input = readInput();
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd;
const pkg = path.join(root, "package.json");
if (!existsSync(pkg) || !JSON.parse(readFileSync(pkg, "utf8")).scripts?.check) process.exit(0);

const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" }).stdout ?? "";
const files = [
  ...new Set(
    `${git("diff", "--name-only", "-z", "HEAD")}${git("ls-files", "-o", "--exclude-standard", "-z")}`.split("\0"),
  ),
]
  .filter((f) => /\.(tsx?|jsx?|mjs|css|prisma|sql|json)$/.test(f) && !f.startsWith(".claude/"))
  .sort();
if (files.length === 0) process.exit(0);

const hash = createHash("sha256").update(git("rev-parse", "HEAD"));
for (const f of files) {
  hash.update(f);
  const p = path.join(root, f);
  if (existsSync(p)) hash.update(readFileSync(p));
}
const digest = hash.digest("hex");
const cache = path.join(root, ".claude/.cache/quality-gate");
if (existsSync(cache) && readFileSync(cache, "utf8") === digest) process.exit(0);

const run = spawnSync("pnpm", ["check"], { cwd: root, encoding: "utf8", timeout: 570_000, maxBuffer: 50e6 });
if (run.status === 0) {
  mkdirSync(path.dirname(cache), { recursive: true });
  writeFileSync(cache, digest);
  process.exit(0);
}

const tail = `${run.stdout ?? ""}\n${run.stderr ?? ""}`.trim().slice(-3000);
if (input.stop_hook_active) {
  // Já houve uma tentativa: deixa encerrar, mas avisa a pessoa.
  process.stdout.write(JSON.stringify({ systemMessage: "Atenção: `pnpm check` continua falhando neste ponto." }));
} else {
  process.stdout.write(
    JSON.stringify({
      decision: "block",
      reason: `\`pnpm check\` falhou. Corrija a causa ou, se não for possível agora, explique claramente a falha à pessoa.\n\n${tail}`,
    }),
  );
}
