<!-- História: #<issue> · EF: docs/especificacoes/<issue>-<slug>/EF.md (ou "sem EF: <por quê>") -->

## O que muda

<!-- O comportamento novo, do ponto de vista de quem usa — não a lista de arquivos. -->

## Por quê

<!-- A regra (R<n> da EF, RN-… da skill de negócio) ou o problema que isto resolve. -->

## Como foi provado

<!-- Saída REAL, colada — nunca "passou". O carimbo do motor basta para o que ele cobre: -->

- [ ] `git push` verde no motor da forja (commit do `.prova-pre-push.json`: `<sha>`)
- [ ] Prova completa quando toca fila, banco, compose ou deploy (`bash forja/esteira/gates/prova-comportamento.sh .`)

```text
<trecho da saída que prova o comportamento novo>
```

## Atenção no merge

<!-- O que quem mescla precisa saber, ou "nada". -->

- [ ] Migration: expande / contrai (`-- fase-de-contracao:`) / não há
- [ ] Variável de ambiente nova ou removida (`.env.example` e produção)
- [ ] Contrato mudou (`packages/shared`, `docs/api.md`, front no mesmo PR)
- [ ] ADR novo ou emendado
