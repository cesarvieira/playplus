# Playbooks

Procedimentos de operação que alguém (ou um agente) executa **à mão**, passo a passo, quando o
assunto aparece — não documentação de arquitetura. Escritos **sob demanda**: na primeira vez que o
procedimento é feito de verdade, quem fez registra aqui.

- Nome em caixa alta, começando por verbo: `REPROCESSAR-VIDEO.md`, `ROTACIONAR-CHAVE-MIDIA.md`,
  `RESTAURAR-BACKUP.md`.
- Cada passo é um comando (ou um clique) com a saída esperada; termina em **como confirmar** que deu
  certo.
- O que o procedimento faz e por quê mora no ADR ou na EF que o originou — o playbook só aponta.

| Playbook                                   | Quando usar                                                           |
| ------------------------------------------ | --------------------------------------------------------------------- |
| [DEPLOY.md](DEPLOY.md)                     | configurar produção pela primeira vez (Portainer, GitHub, R2, Sentry) |
| [FAZER-RELEASE.md](FAZER-RELEASE.md)       | publicar uma versão `vAAAA.MM.N`                                      |
| [REVERTER-VERSAO.md](REVERTER-VERSAO.md)   | voltar para a versão anterior                                         |
| [RESTAURAR-BACKUP.md](RESTAURAR-BACKUP.md) | voltar o banco ao dump de antes de um deploy                          |

Procedimentos que já existem fora daqui: rotação do `M2M_SERVICE_TOKEN` (README § Rotação manual),
[operação do worker](../../worker-operations.md), [media gate](../../media-gate-operations.md).
