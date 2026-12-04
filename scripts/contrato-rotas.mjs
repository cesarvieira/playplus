// Contrato de rotas: todo `método + caminho` que web e admin chamam precisa existir na api.
//
// O Play+ não publica OpenAPI; o contrato de TIPOS é o packages/shared (DTOs, ERROR_CODES), e o
// typecheck já o cobre. O que nenhum tipo cobre é o CAMINHO: um front chamando `/videos/:id/publish`
// depois que a rota virou `/videos/:id/publication` compila, passa nos testes com dublê e quebra
// em produção. Este script lê as rotas declaradas no Fastify e as chamadas dos fronts — estático,
// sem subir nada — e reprova chamada sem rota.
//
// Rotas: `fastify.get('/x', …)` e `fastify.route({ method, url })` em apps/api/src; todas sob o
// prefixo /v1, exceto /health. Chamadas: o primeiro argumento literal de api(), ofetch(),
// apiOfetch(), apiOfetchRaw() e serverApiFetch(event, …) em apps/{web,admin}/{app,server}; o método
// vem do `method:` da própria chamada (padrão GET). `${…}` vira parâmetro; a query é ignorada.
//
//   node scripts/contrato-rotas.mjs          → exit 0 alinhado · 1 chamada sem rota
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const raiz = process.cwd();

function arquivos(dir, extensoes) {
  const saida = [];
  let entradas;
  try {
    entradas = readdirSync(path.join(raiz, dir), { withFileTypes: true });
  } catch {
    return saida;
  }
  for (const entrada of entradas) {
    const rel = path.posix.join(dir, entrada.name);
    if (entrada.isDirectory()) {
      if (['node_modules', 'tests', '.nuxt', '.output', 'dist'].includes(entrada.name)) continue;
      saida.push(...arquivos(rel, extensoes));
    } else if (extensoes.some(ext => entrada.name.endsWith(ext))) {
      saida.push(rel);
    }
  }
  return saida;
}

const normalizar = caminho =>
  caminho
    .split('?')[0]
    .replace(/\$\{[^}]*\}/g, ':p')
    .replace(/:[A-Za-z_]\w*/g, ':p')
    .replace(/\/+$/, '') || '/';

// ---- rotas da api ----------------------------------------------------------
const rotas = new Set();
for (const arquivo of arquivos('apps/api/src', ['.ts'])) {
  const texto = readFileSync(path.join(raiz, arquivo), 'utf8');
  for (const m of texto.matchAll(/fastify\.(get|post|put|patch|delete)\(\s*(['"`])([^'"`]+)\2/g)) {
    rotas.add(`${m[1].toUpperCase()} ${m[3]}`);
  }
  for (const m of texto.matchAll(/fastify\.route\(\{([\s\S]*?)\}\);/g)) {
    const url = /url:\s*(['"`])([^'"`]+)\1/.exec(m[1])?.[2];
    const metodos = [...(/method:\s*([^\n]+)/.exec(m[1])?.[1] ?? '').matchAll(/['"](\w+)['"]/g)].map(x => x[1]);
    for (const metodo of metodos) if (url) rotas.add(`${metodo.toUpperCase()} ${url}`);
  }
}
const declaradas = new Set(
  [...rotas].map((rota) => {
    const [metodo, caminho] = rota.split(' ');
    const comPrefixo = caminho === '/health' ? caminho : `/v1${caminho}`;
    return `${metodo} ${normalizar(comPrefixo)}`;
  }),
);

// ---- chamadas dos fronts ---------------------------------------------------
const CHAMADA = /\b(api|ofetch|apiOfetch|apiOfetchRaw|serverApiFetch)(?:<[^>()]*>)?\(\s*(?:event\s*,\s*)?(['"`])(\/[^'"`]*)\2/g;

function fimDaChamada(texto, inicio) {
  let profundidade = 1;
  for (let i = inicio; i < texto.length; i++) {
    if (texto[i] === '(') profundidade++;
    if (texto[i] === ')' && --profundidade === 0) return i;
  }
  return texto.length;
}

const chamadas = [];
for (const app of ['apps/web', 'apps/admin']) {
  for (const arquivo of [...arquivos(`${app}/app`, ['.ts', '.vue']), ...arquivos(`${app}/server`, ['.ts'])]) {
    const texto = readFileSync(path.join(raiz, arquivo), 'utf8');
    for (const m of texto.matchAll(CHAMADA)) {
      const abre = m.index + m[0].indexOf('(') + 1;
      const corpo = texto.slice(abre, fimDaChamada(texto, abre));
      const metodo = (/method:\s*['"](\w+)['"]/.exec(corpo)?.[1] ?? 'GET').toUpperCase();
      const linha = texto.slice(0, m.index).split('\n').length;
      chamadas.push({ onde: `${arquivo}:${linha}`, chave: `${metodo} ${normalizar(`/v1${m[3]}`)}` });
    }
  }
}

// ---- o veredito ------------------------------------------------------------
const orfas = chamadas.filter(chamada => !declaradas.has(chamada.chave));
if (orfas.length > 0) {
  process.stdout.write(`✗ ${orfas.length} chamada(s) dos fronts sem rota na api:\n`);
  for (const orfa of orfas) process.stdout.write(`  ${orfa.chave}   ← ${orfa.onde}\n`);
  process.stdout.write(`\nrotas declaradas (${declaradas.size}):\n  ${[...declaradas].sort().join('\n  ')}\n`);
  process.exit(1);
}
process.stdout.write(`OK: ${chamadas.length} chamada(s) dos fronts batem com ${declaradas.size} rota(s) da api.\n`);
