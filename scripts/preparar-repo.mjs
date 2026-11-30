// Roda no `prepare`, ou seja, a cada `pnpm install`: deixa o clone pronto para os hooks da
// forja sem ninguém precisar lembrar de nada depois do `git clone`.
//
//   1. inicializa o submódulo forja/ se ele ainda não foi baixado (clone sem
//      --recurse-submodules, worktree nova). Submódulo já presente não é tocado: quem está
//      subindo a versão da forja não pode ter o checkout revertido por um install;
//   2. aponta core.hooksPath para .githooks, onde moram as cópias do githook.modelo.sh.
//
// Hook que existe no repositório mas não está apontado nunca roda — e um portão que depende de
// alguém lembrar de ligar não é portão.
//
// Fora de um repositório git (tarball, build do Docker) não faz nada. Falha aqui não derruba o
// install: avisa, e o próprio hook bloqueia o commit com a instrução.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const HOOKS_DIR = '.githooks';

const git = (...args) => spawnSync('git', args, { encoding: 'utf8' });

if (git('rev-parse', '--is-inside-work-tree').stdout?.trim() !== 'true') {
  process.exit(0);
}

if (!existsSync('forja/VERSION')) {
  const r = spawnSync('git', ['submodule', 'update', '--init', 'forja'], { stdio: 'inherit' });
  if (r.status !== 0) {
    process.stderr.write(
      '[preparar-repo] não consegui baixar o submódulo forja/: rode `git submodule update --init forja`\n',
    );
  }
}

if (existsSync(HOOKS_DIR)) {
  const atual = git('config', '--get', 'core.hooksPath').stdout.trim();
  if (atual !== HOOKS_DIR) {
    git('config', 'core.hooksPath', HOOKS_DIR);
    process.stdout.write(`core.hooksPath -> ${HOOKS_DIR}${atual ? ` (era "${atual}")` : ''}\n`);
  }
}
