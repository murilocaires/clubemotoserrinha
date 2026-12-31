// Barra comandos destrutivos ou que contornam os portões de qualidade.
// É uma rede de proteção contra engano, não uma fronteira de segurança.
import { decide, readInput } from "./lib.mjs";

const input = readInput();
const raw = input.tool_input?.command ?? "";
const isSubagent = Boolean(input.agent_id);

// Texto de commit e heredoc são conteúdo, não comando.
const cmd = raw
  .replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, "$3")
  .replace(/(\s-[a-z]*m|\s--message)[ =]?("(?:\\.|[^"\\])*"|'[^']*')/g, "$1 MSG");

const DENY = [
  [/\bgit\s+push\b[^;&|]*(\s--force(?!-with-lease)\b|\s-[a-z]*f\b|\s\+\S)/, "Push forçado apaga histórico de outros. Use um novo commit."],
  [/\bgit\s+push\b[^;&|]*[\s:](refs\/heads\/)?main(?=\s|$|[;&|])/, "Nada vai direto para a main: envie um ramo e abra um pull request."],
  [/\bgit\b[^;&|]*\s--no-verify\b/, "Não pule os hooks: corrija a causa da falha."],
  [/\bprisma\b[^;&|]*\b(migrate\s+reset|db\s+push)\b|--accept-data-loss\b/, "Use migração versionada (skill migracao-prisma). Reset e db push perdem dados ou histórico."],
  [/\brm\s+(?=[^;&|]*(?:-[a-zA-Z]*[rR]|--recursive))[^;&|]*\s["']?(\/|~\/?|\$HOME\/?|\.\.?\/?|\*|\/\*|(\.\/)?\.(git|claude)\/?)["']?(?=\s|$|[;&|])/, "Remoção recursiva ampla demais. Aponte a pasta exata."],
  [/\b(curl|wget)\b[^;&]*\|\s*(sudo\s+)?(ba|z|da)?sh\b/, "Não execute script remoto direto. Baixe, leia e depois rode."],
  [/\b(cat|less|more|head|tail|grep|rg|sed|awk|cp|source|strings|base64)\b[^;&|]*(^|[\s/"'=])\.env(?!\.example)(\.[\w.]+)?(?=["'\s;&|)]|$)/, "Arquivo .env contém segredos. Use .env.example para saber os nomes."],
];

const DENY_SUBAGENT = [
  [/\bgit\s+(stash|reset|clean|restore|rebase|merge|switch)\b|\bgit\s+checkout\b/, "Outros agentes podem estar editando a mesma árvore. Só a sessão principal mexe no estado do git."],
  [/\bgit\s+(commit|push)\b/, "Só a sessão principal faz commit e push, depois da revisão."],
];

const ASK = [
  [/\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f)/, "Descarta trabalho não commitado."],
  [/\b(drop\s+(table|database|schema)|truncate\s+)/i, "Comando SQL destrutivo."],
  [/\bprisma\s+migrate\s+deploy\b/, "Aplica migração em banco que pode ser de produção."],
];

for (const [re, why] of DENY) if (re.test(cmd)) decide("deny", why);
if (isSubagent) for (const [re, why] of DENY_SUBAGENT) if (re.test(cmd)) decide("deny", why);
for (const [re, why] of ASK) if (re.test(cmd)) decide("ask", why);
