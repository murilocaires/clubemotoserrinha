// Mantém cada agente dentro da sua área e protege arquivos sensíveis.
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { decide, readInput } from "./lib.mjs";

const input = readInput();
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd;
const target = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
if (!target) process.exit(0);
const abs = path.resolve(input.cwd ?? root, target);
const rel = path.relative(root, abs).split(path.sep).join("/");
const outside = rel.startsWith("../") || path.isAbsolute(rel);

if (/^\.env(\..+)?$/.test(path.basename(abs)) && path.basename(abs) !== ".env.example")
  decide("deny", "Segredos são preenchidos por uma pessoa. Atualize .env.example com o nome da variável.");

if (!outside && /(^|\/)migrations\/.+\/migration\.sql$/.test(rel)) {
  let committed = false;
  try {
    execFileSync("git", ["cat-file", "-e", `HEAD:${rel}`], { cwd: root, stdio: "ignore" });
    committed = true;
  } catch {}
  if (committed) decide("deny", "Migração já commitada é imutável. Crie uma nova.");
}

const TESTS = /(^|\/)[^/]+\.(test|spec)\.tsx?$|(^|\/)(test|tests|__tests__)\//;
const AREAS = {
  produto: [/^docs\//],
  arquiteto: [/^docs\//, /^packages\/contracts\//],
  designer: [/^docs\/design\//, /^apps\/web\/src\/(styles|components\/ui)\//],
  copywriter: [/^docs\/(produto|conteudo)\//, /^apps\/web\/src\/content\//],
  frontend: [/^apps\/web\//],
  backend: [/^apps\/api\//, /^packages\/db\//],
  devops: [/^(infra|\.github|docs\/operacao|packages\/config)\//, /^[^/]+$/, /(^|\/)(Dockerfile|\.dockerignore)$/, /^(apps|packages)\/[^/]+\/(package|tsconfig[\w.]*)\.json$/],
  qa: [/^(e2e|docs\/qa)\//, TESTS],
  seguranca: [],
  performance: [],
  revisor: [],
};

const agent = input.agent_type;
if (agent && Object.hasOwn(AREAS, agent)) {
  const inTmp = abs.startsWith(`${tmpdir()}${path.sep}`) && outside;
  const allowed =
    inTmp || (!outside && [new RegExp(`^\\.claude/agent-memory/${agent}/`), ...AREAS[agent]].some((re) => re.test(rel)));
  if (agent === "devops" && rel === "CLAUDE.md") decide("deny", "CLAUDE.md é da sessão principal.");
  if (!allowed)
    decide("deny", `"${rel}" está fora da área do agente ${agent}. Descreva a mudança necessária no relatório final para o orquestrador encaminhar ao dono.`);
}
