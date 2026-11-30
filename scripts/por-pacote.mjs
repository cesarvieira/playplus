// Roda uma ferramenta por pacote do monorepo, com os arquivos que o motor de hooks da forja
// passa (caminhos relativos à raiz). Chamado pelas etapas de forja-hooks.toml.
//
//   node scripts/por-pacote.mjs eslint <arquivos...>
//     eslint só no pacote dono de cada arquivo: cada app/package tem o próprio eslint.config,
//     e o da raiz ignora apps/** e packages/**.
//
//   node scripts/por-pacote.mjs vitest-related <arquivos...>
//     `vitest related` em cada pacote com vitest.config, com caminhos absolutos: uma mudança em
//     packages/shared pode quebrar teste de apps/api. Cobertura desligada, porque os thresholds
//     reprovariam um run parcial.
//
//   node scripts/por-pacote.mjs prettier-check <arquivo-lista>
//     `prettier --check` nos arquivos listados (um por linha — o {lista:} do motor), em lotes de
//     40: no Windows o pnpm é um .cmd e o cmd.exe corta a linha em 8.191 caracteres. Exit 1 =
//     fora do padrão; 2 = o prettier não conseguiu rodar (problema de ambiente, não de estilo).
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const [modo, ...args] = process.argv.slice(2);
const raiz = process.cwd();
const pacotes = ['apps/api', 'apps/web', 'apps/admin', 'packages/shared', 'packages/worker'];
const LOTE = 40;

function rodar(cwd, comando) {
  const r = spawnSync('pnpm', ['exec', ...comando], {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  return r.status ?? 2;
}

let status = 0;
if (modo === 'eslint') {
  for (const pacote of pacotes) {
    const meus = args.filter(f => f.startsWith(`${pacote}/`)).map(f => path.relative(pacote, f));
    if (meus.length === 0) continue;
    const cwd = path.join(raiz, pacote);
    status = Math.max(status, rodar(cwd, ['eslint', '--max-warnings', '0', '--no-warn-ignored', ...meus]));
  }
} else if (modo === 'vitest-related') {
  const absolutos = args.map(f => path.join(raiz, f));
  for (const pacote of pacotes) {
    if (!existsSync(path.join(raiz, pacote, 'vitest.config.ts'))) continue;
    const cwd = path.join(raiz, pacote);
    status = Math.max(
      status,
      rodar(cwd, ['vitest', 'related', '--run', '--passWithNoTests', '--coverage.enabled=false', ...absolutos]),
    );
  }
} else if (modo === 'prettier-check') {
  const arquivos = readFileSync(args[0] ?? '', 'utf8')
    .split(/\r?\n/)
    .filter(f => f && existsSync(path.join(raiz, f)));
  if (arquivos.length === 0) {
    process.stdout.write('::pulou:: nenhum .json/.md/.yml no range\n');
  }
  for (let i = 0; i < arquivos.length; i += LOTE) {
    const lote = arquivos.slice(i, i + LOTE);
    status = Math.max(status, rodar(raiz, ['prettier', '--check', '--no-error-on-unmatched-pattern', ...lote]));
  }
} else {
  process.stderr.write(`modo desconhecido: ${modo ?? '(nenhum)'} — use eslint, vitest-related ou prettier-check\n`);
  status = 2;
}
process.exit(status);
