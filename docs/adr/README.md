# Architecture Decision Records (ADR)

Registro de decisões arquiteturais do Play+. Numeração sequencial.

| ADR                                                               | Título                                      | Status |
| ----------------------------------------------------------------- | ------------------------------------------- | ------ |
| [ADR-001](./ADR-001-monorepo-bootstrap-v0.md)                     | Bootstrap monorepo v0                       | Aceito |
| [ADR-002](./ADR-002-worker-events-valkey-pubsub.md)               | Eventos worker→API via Valkey pub/sub       | Aceito |
| [ADR-003](./ADR-003-hls-delivery-dev-nginx-proxy.md)              | Entrega HLS em dev via nginx                | Aceito |
| [ADR-004](./ADR-004-admin-role-includes-viewer.md)                | Role admin inclui permissões viewer         | Aceito |
| [ADR-005](./ADR-005-video-upload-complete-and-job-idempotency.md) | upload_complete e idempotência de transcode | Aceito |
| [ADR-006](./ADR-006-auth-ssr-m2m-token-rotation.md)               | Autenticação SSR + M2M com token rotation   | Aceito |
| [ADR-007](./ADR-007-media-private-origin-signed-token.md)         | Origin privado + token assinado na borda    | Aceito |
| [ADR-008](./ADR-008-desacoplamento-pacotes-externos.md)           | Desacoplamento de pacotes externos          | Aceito |
| [ADR-009](./ADR-009-adocao-da-forja.md)                           | Troca do preator pela forja 5.2             | Aceito |
| [ADR-010](./ADR-010-storage-dev-garage.md)                        | Storage de dev: MinIO → Garage              | Aceito |
| [ADR-011](./ADR-011-deploy-portainer-e-release-calver.md)         | Deploy no Portainer e release CalVer        | Aceito |

Baseline já decidida em [stack.md](../stack.md) — não duplicar em ADR.

## Como escrever um ADR

Arquivo `ADR-NNN-slug.md` (número sequencial, slug em kebab-case ASCII). O número é único: o
pre-push reprova repetido, fora do padrão ou fora desta tabela (`scripts/checar-adrs.mjs`).

```markdown
# ADR-NNN: <a decisão, numa frase>

**Data:** AAAA-MM-DD
**Status:** Proposto | Aceito | Substituído por ADR-NNN
**Decide:** <a pergunta que este ADR responde, em uma linha>
**História:** #<issue> (quando nasceu de uma)
**Emenda:** ADR-NNN (quando altera parte de outro — e o outro ganha uma nota apontando para cá)

## Contexto

<o problema, com o que foi medido quando a decisão é empírica — tabela com o número real>

## Decisão

## Alternativas consideradas

## Consequências
```

`Decide`, `História` e `Emenda` são opcionais nos ADRs anteriores a este modelo; `Data` e `Status`
são obrigatórios em todos.
