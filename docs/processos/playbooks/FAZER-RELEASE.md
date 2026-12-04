# FAZER-RELEASE — publicar uma versão (vAAAA.MM.N)

Decisão: [ADR-011](../../adr/ADR-011-deploy-portainer-e-release-calver.md). A tag é o gatilho do
deploy; nada sai para produção sem ela.

1. Na `main` atualizada e limpa, com a prova completa verde:

   ```bash
   bash forja/esteira/gates/prova-comportamento.sh .
   bash scripts/release.sh
   ```

   O script mostra a próxima versão e, desde a anterior: commits, migrations novas (⚠️ as de
   contração) e variáveis novas/removidas no `.env.example` e no `docker-compose.prod.yml`.

2. **Variável nova na stack?** Cadastre no Portainer _antes_ do passo 4 — o compose usa
   `${VAR:?}` e recusa subir sem ela.
3. **Migration de contração?** Confirme que a versão no ar já não usa o que ela apaga.
4. Crie e publique a tag:

   ```bash
   bash scripts/release.sh --criar
   git push origin vAAAA.MM.N
   ```

5. Acompanhe _Actions → Deploy_: imagens → webhook → `/health` com a versão nova → Release no
   GitHub com as notas.

## Deu errado

- **Build falhou:** nada foi para o ar. Corrija na `main` e faça a próxima versão (`.N+1`); não
  reaproveite a tag.
- **`/health` não chegou na versão nova:** Portainer → stack `playplus` → serviço `migrate` (log do
  dump e das migrations) e `api`. Se a migration falhou, a versão anterior segue no ar e o dump está
  no volume `backups`. Para voltar: [REVERTER-VERSAO.md](REVERTER-VERSAO.md).
