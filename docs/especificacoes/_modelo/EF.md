# EF — #<issue> · <título da história, como o espectador ou o admin diria>

> **Status:** 🟨 em refinamento | 🟩 fechada — Portão A (<data>) | 🟦 construída (as-built em §7)
> **História:** #<issue> · **Depende de:** <#n ou nenhuma> · **Papel que lidera:** <backend|frontend|…>
> **Regras de negócio:** <RN-V01, RN-M02… de `.agents/skills/negocio/SKILL.md`>
>
> **DONO:** esta EF é dona de <o que só ela decide>. Versão de dependência, nome de arquivo e de
> função têm o **código** como verdade — aqui não se recopiam.

---

## §0 · Objetivo, escopo e fronteira

**Objetivo.** <uma frase: o que passa a ser possível, para quem>

**Escopo (o que esta história escreve):**

| Caminho | O que é |
| ------- | ------- |
|         |         |

**Fora do escopo (nasce em outra história):** <lista, com o número quando houver>

## §1 · Dados

<tabelas e colunas novas ou alteradas, e se a migration expande ou contrai — ou "Não se aplica.">

## §2 · Regras

Numeradas para rastrear no teste e no as-built. Regra de negócio **cita a RN**; regra só desta
história ganha `R<n>`.

| #   | Regra | Fonte (RN, ADR, fork) |
| --- | ----- | --------------------- |
| R1  |       |                       |

## §3 · Telas

<qual tela, em que app, e o que ela mostra em cada estado (carregando, vazio, erro, pronto). Sem
mockup: o tema do admin é a fonte; tela do web sem decisão de design é fork em §6.>

## §4 · Contrato

<rotas (método + caminho), corpo e resposta, `ERROR_CODES` novos, eventos de WebSocket. O que mudar
aqui muda em `docs/api.md` e `packages/shared` no mesmo PR.>

## §5 · Prova (Portão B)

O comando e a **saída real** que provam cada regra — nunca "passou".

| Regra | Como se prova | Saída (trecho) |
| ----- | ------------- | -------------- |
| R1    |               |                |

## §6 · Forks

Dúvida sem fonte **não vira suposição**: vira fork, a história fica `bloqueada` até o humano
decidir, e a decisão sobe para esta EF antes do código.

| #   | Dúvida | Opções | Decisão do humano | Data |
| --- | ------ | ------ | ----------------- | ---- |
| F1  |        |        | ⟨aberto⟩          |      |

<"Nenhum fork aberto." quando todos tiverem decisão.>

## §7 · As-built

Preenchido ao fechar a história — o que **foi** construído, com `arquivo:linha` que o revisor
confere por amostragem.

### O que existe

| Regra | Onde está |
| ----- | --------- |
|       |           |

### Desvios desta EF

<o que saiu diferente do escrito, e por quê — ou "Nenhum.">

### O que falta

<o que ficou para outra história, com o número.>
