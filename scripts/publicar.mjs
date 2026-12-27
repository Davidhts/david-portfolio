// Construye la versión pública y la sube a la rama gh-pages. Uso: npm run publicar  (con --probar solo construye en .publico/)
import { execSync } from "node:child_process";
import { cpSync, rmSync, writeFileSync } from "node:fs";
const BASE = "/david-portfolio", REPO = "https://github.com/Davidhts/david-portfolio.git", DIR = ".publico" + BASE;
const run = (c, o = {}) => execSync(c, { stdio: "inherit", ...o });
rmSync(".publico", { recursive: true, force: true });
run("npx next build", { env: { ...process.env, NEXT_PUBLIC_BASE: BASE } });
cpSync("out", DIR, { recursive: true });
writeFileSync(`${DIR}/.nojekyll`, "");
if (!process.argv.includes("--probar")) {
  const id = (k) => execSync(`git config ${k}`).toString().trim(), git = (c) => run("git " + c, { cwd: DIR });
  git("init -q -b gh-pages"); git(`config user.name "${id("user.name")}"`); git(`config user.email "${id("user.email")}"`); git("config core.autocrlf false");
  git("add -A"); git('commit -q -m "Web publicada"'); git(`push -f ${REPO} gh-pages`);
}
run("npx next build"); // deja otra vez la versión local
