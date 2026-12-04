# RESTAURAR-BACKUP — voltar o banco para o dump de antes de um deploy

Último recurso: só quando uma migration apagou ou corrompeu dado. Reverter a imagem
([REVERTER-VERSAO.md](REVERTER-VERSAO.md)) vem antes, e quase sempre basta.

O serviço `migrate` grava, antes de cada deploy que encontra dado, um dump `pg_dump -Fc` no volume
`backups` da stack: `playplus-<UTC>-antes-de-<versão>.dump` (os 10 mais novos).

1. Reverta a imagem para a versão que rodava sobre aquele dump (REVERTER-VERSAO.md).
2. No Portainer, pare `api` e `worker` (o banco não pode receber escrita durante a restauração).
3. Console de um contêiner com o volume e o cliente do Postgres — o `migrate` tem os dois:

   ```bash
   docker run --rm -it --network playplus_default -v playplus_backups:/backups \
     --entrypoint sh ghcr.io/cesarvieira/playplus-migrate:vAAAA.MM.N
   ls -1t /backups
   pg_restore --clean --if-exists --no-owner \
     -d "postgresql://playplus:<BANCO_SENHA>@postgres:5432/playplus" /backups/<arquivo>.dump
   ```

4. Inicie `api` e `worker`.

## Como confirmar

`/health` 200; o catálogo e o admin mostram o que havia antes do deploy.
