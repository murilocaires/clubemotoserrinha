// Formata o arquivo recém-editado. Não faz nada enquanto o Biome não estiver instalado.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { readInput } from "./lib.mjs";

const input = readInput();
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd;
const file = input.tool_input?.file_path;
const biome = path.join(root, "node_modules/.bin/biome");
if (file && /\.(tsx?|jsx?|mjs|json|css)$/.test(file) && existsSync(file) && existsSync(biome))
  spawnSync(biome, ["format", "--write", "--no-errors-on-unmatched", file], { cwd: root, stdio: "ignore" });
