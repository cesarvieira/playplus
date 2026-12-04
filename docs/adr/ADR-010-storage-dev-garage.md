# ADR-010: Storage S3 de desenvolvimento passa do MinIO para o Garage

**Data:** 2026-11-30
**Status:** Aceito
**Emenda:** a parte de dev da [ADR-007](./ADR-007-media-private-origin-signed-token.md) (origin e gate)

## Contexto

O `docker-compose.yml` de dev usava `minio/minio` e `minio/mc`. As duas imagens saíram do Docker Hub
e do quay.io (`pull access denied` / 401): o compose não subia numa máquina nova, e a etapa
`dev-do-zero` do `forja-hooks.toml` reprovava. Quem tinha a imagem em cache não percebia.

Produção usa Cloudflare R2 e não é afetada. O leilaodeumminuto fez a mesma troca para o
**Garage** (S3 na 3900, `garage-ui` na 3909).

## Decisão

1. **Garage `dxflrs/garage:v2.5.0`**, nó único, com `server --single-node --default-bucket`: layout,
   bucket (`STORAGE_BUCKET`) e chave (`STORAGE_ACCESS_KEY`/`STORAGE_SECRET_KEY`, importada) nascem
   na subida, de forma idempotente. O healthcheck só fica verde quando o bucket existe. A região é
   `us-east-1`, a do `STORAGE_REGION`; o Garage recusa assinatura de outra região.
2. **Chave de fixture no formato do Garage** (`GK` + 24 hex, segredo de 64 hex) no `.env.example`.
   `minioadmin` é recusado: quem tem `.env` antigo precisa copiar o novo par.
3. **Leitura sem assinatura pelo website mode.** O Garage não tem bucket policy anônima (o
   `mc anonymous set download` do MinIO). O equivalente é o website mode (`[s3_web]`, porta 3902),
   que serve GET/HEAD sem assinatura e com Range. O serviço one-shot `garage-init` roda
   `garage bucket website --allow` (a imagem não tem shell: é o próprio CLI, na rede do `garage`).
4. **O Caddy separa os dois caminhos no host `storage.`:**
   - GET/HEAD sem `Authorization` → `forward_auth` na API (ADR-007) → website (3902), tirando o
     `/<bucket>` do caminho e mandando `Host: <bucket>.web.garage`. A URL pública não muda
     (`CDN_BASE_URL=https://storage.<domínio>/<bucket>`, path-style).
   - O resto (PUT presignado, chamadas assinadas do SDK) → API S3 (3900), com o Host original,
     para a assinatura conferir.
5. **CORS passa ao Caddy.** O MinIO tinha `MINIO_API_CORS_ALLOW_ORIGIN`; o Garage só aceita CORS por
   `PutBucketCors`. O Caddy responde o preflight do admin e do web e devolve
   `Access-Control-Allow-Origin` nas respostas do `storage.`.
6. **Console:** o host `minio.<domínio>` sai. O `garage-ui` fica em `http://localhost:3909`
   (login: `GARAGE_ADMIN_TOKEN`, padrão `playplus-dev`).

## Diferenças em relação ao MinIO (dev)

| Ponto                   | MinIO                                   | Garage                                          |
| ----------------------- | --------------------------------------- | ----------------------------------------------- |
| Leitura anônima         | bucket `anonymous download` na porta S3 | só no website (3902), **não publicado no host** |
| Acesso direto no host   | 9000 legível sem assinatura             | 3900 exige assinatura (anônimo → 403)           |
| Init                    | `minio-init` com `mc`                   | flags do servidor + `garage-init` (website)     |
| CORS                    | variável do MinIO                       | Caddy                                           |
| Console                 | `https://minio.<domínio>`               | `http://localhost:3909` (`garage-ui`)           |
| Host das presigned URLs | `MINIO_SERVER_URL`                      | o Host que chega (Caddy o preserva); sem config |

O dev ficou um pouco mais fechado: sem o gate do Caddy não há leitura anônima a partir do host.

## Consequências

- O compose sobe numa máquina nova; `bash scripts/dev-do-zero.sh` passa.
- Quem já tem `.env` precisa trocar `STORAGE_ACCESS_KEY`/`STORAGE_SECRET_KEY` pelo par do
  `.env.example`; o volume `minio_data` antigo pode ser apagado (o conteúdo não migra).
- `minio.playplus.localhost` pode sair do hosts e do certificado do mkcert.
- Produção (R2 privado + Cloudflare Worker) não muda. Não replicar o website mode no R2.
