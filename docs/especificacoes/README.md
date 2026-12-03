# Especificações (EF)

Uma **EF por história**, escrita e fechada **antes do código**. É a fonte do que a história
constrói; a issue no GitHub é a fila, não a especificação.

```
docs/especificacoes/
  <issue>-<slug>/EF.md         ← uma pasta por história (#141 → 141-retomar-de-onde-parou/)
  <issue>-<slug>/amostras/     ← dado real que uma regra precisou medir (opcional)
  MATRIZ-DE-COMPLETUDE.md      ← o que está construído, onde, e o que falta
  _modelo/EF.md                ← copie daqui
```

## O ciclo

1. **Refinamento.** Copie `_modelo/EF.md`. Toda regra tem fonte: RN da skill de negócio, ADR ou
   fork decidido. Dúvida sem fonte vira **fork** em §6, e a issue recebe a label `bloqueada`.
2. **Portão A — EF fechada.** Nenhum fork aberto. A decisão de cada fork está na tabela de §6, com
   data. Um fork pode rever outro ("revisto pelo F4"). Se medir algo foi preciso, a medição vai
   para `amostras/` e é citada.
3. **Construção.** `/forja <issue>`. O código cita `R<n>`/`RN-…` onde a regra mora.
4. **Portão B — prova.** §5 com a saída real de cada regra; `git push` verde no motor da forja.
5. **As-built.** §7 preenchido e a linha da história atualizada em `MATRIZ-DE-COMPLETUDE.md`.

## O que **não** é EF

[`docs/streaming-features.md`](../streaming-features.md) é **roadmap**: descreve solução (colunas,
endpoints, componentes), não regra fechada. Cada seção dele vira EF quando a história entra em
refinamento — e o que a EF decidir vence o roadmap.

`_rascunho-preator/` guarda a conversão do backlog antigo nas 16 histórias (#136–#151). É material
de consulta: cada história ganha a sua EF aqui quando for refinada.
