// Checa os ADRs de docs/adr: nome `ADR-NNN-slug.md`, número único, cabeçalho com `# ADR-NNN:`,
// `**Data:**` e `**Status:**`, e cada um listado na tabela do docs/adr/README.md.
//
// Por que existe: num projeto irmão havia três pares de ADR com o mesmo número — duas decisões
// diferentes respondendo pelo mesmo "ADR-015" em citações de código e de revisão.
//
//   node scripts/checar-adrs.mjs   → exit 0 ok · 1 problema
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const dir = path.join(process.cwd(), 'docs/adr');
const arquivos = readdirSync(dir).filter(nome => nome.endsWith('.md') && nome !== 'README.md');
const indice = readFileSync(path.join(dir, 'README.md'), 'utf8');

const problemas = [];
const porNumero = new Map();

for (const nome of arquivos) {
  const m = /^ADR-(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.exec(nome);
  if (!m) {
    problemas.push(`${nome}: nome fora do padrão ADR-NNN-slug.md (kebab-case ASCII)`);
    continue;
  }
  const numero = m[1];
  porNumero.set(numero, [...(porNumero.get(numero) ?? []), nome]);

  const cabeca = readFileSync(path.join(dir, nome), 'utf8').split('\n').slice(0, 12).join('\n');
  if (!cabeca.startsWith(`# ADR-${numero}:`)) problemas.push(`${nome}: o título deve começar com "# ADR-${numero}:"`);
  if (!/^\*\*Data:\*\*\s*\S/m.test(cabeca)) problemas.push(`${nome}: falta "**Data:**" no cabeçalho`);
  if (!/^\*\*Status:\*\*\s*\S/m.test(cabeca)) problemas.push(`${nome}: falta "**Status:**" no cabeçalho`);
  if (!indice.includes(`](./${nome})`)) problemas.push(`${nome}: não está na tabela de docs/adr/README.md`);
}

for (const [numero, nomes] of porNumero) {
  if (nomes.length > 1) problemas.push(`ADR-${numero} repetido: ${nomes.join(', ')}`);
}

if (problemas.length > 0) {
  process.stdout.write(`✗ ${problemas.length} problema(s) nos ADRs:\n  ${problemas.join('\n  ')}\n`);
  process.exit(1);
}
process.stdout.write(`OK: ${arquivos.length} ADR(s), numeração única e indexada.\n`);
