# REVERTER-VERSAO — voltar para a versão anterior

Decisão: [ADR-011](../../adr/ADR-011-deploy-portainer-e-release-calver.md). Rollback é reimplantar
imagens que já existem — sem build.

1. Ache a versão anterior: `git tag -l 'v20*' --sort=-creatordate | head -3`.
2. Reimplante:

   ```bash
   gh workflow run deploy.yml -f versao=vAAAA.MM.N
   ```

   O workflow pula o build, chama o webhook com essa tag e espera o `/health` responder com ela.

3. **Migrations não voltam.** A versão anterior roda sobre o schema novo — é para isso que migration
   destrutiva só existe como contração (`-- fase-de-contracao:`). Se a nova versão **apagou dado**,
   reverter a imagem não traz o dado de volta: [RESTAURAR-BACKUP.md](RESTAURAR-BACKUP.md).

## Como confirmar

`curl https://<API_HOST_PUBLICO>/health` responde `"version": "vAAAA.MM.N"` (a anterior).
