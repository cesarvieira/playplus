# Architecture Decision Records (ADR)

Registro de decisões arquiteturais do Play+. Numeração sequencial.

| ADR                                                               | Título                                      | Status |
| ----------------------------------------------------------------- | ------------------------------------------- | ------ |
| [ADR-001](./ADR-001-monorepo-bootstrap-v0.md)                     | Bootstrap monorepo v0                       | Aceito |
| [ADR-002](./ADR-002-worker-events-valkey-pubsub.md)               | Eventos worker→API via Valkey pub/sub       | Aceito |
| [ADR-003](./ADR-003-hls-delivery-dev-nginx-proxy.md)              | Entrega HLS em dev via nginx                | Aceito |
| [ADR-004](./ADR-004-admin-role-includes-viewer.md)                | Role admin inclui permissões viewer         | Aceito |
| [ADR-005](./ADR-005-video-upload-complete-and-job-idempotency.md) | upload_complete e idempotência de transcode | Aceito |
| [ADR-006](./adr-auth-ssr-m2m.md)                                  | Autenticação SSR + M2M com token rotation   | Aceito |
| [ADR-007](./ADR-007-media-private-origin-signed-token.md)         | Origin privado + token assinado na borda    | Aceito |
| [ADR-008](./ADR-008-desacoplamento-pacotes-externos.md)           | Desacoplamento de pacotes externos          | Aceito |
| [ADR-009](./ADR-009-adocao-da-forja.md)                           | Troca do preator pela forja 5.2             | Aceito |
| [ADR-010](./ADR-010-storage-dev-garage.md)                        | Storage de dev: MinIO → Garage              | Aceito |

Baseline já decidida em [stack.md](../stack.md) — não duplicar em ADR.
