# Backlog do Play+ no formato de HISTÓRIA do Preator

> **37 issues abertas → 16 histórias verticais.** Nada foi descartado: cada critério de aceite,
> dependência, decisão pendente e nota de roadmap das issues originais está preservado abaixo,
> redistribuído nos cinco campos do contrato (`preator/esteira/motor/backlog-modelo/MODELO-TICKET.md`)
> e nos cinco cabeçalhos do formulário (`historia.yml`).
>
> **Este arquivo é rascunho de conversão, não a fila.** A fila é o GitHub Issues e é a única
> (`preator/adocao/molde/FILA-EM-ISSUES.md`). Depois de revisado, cada história vira uma issue —
> e este arquivo se apaga.

---

## O que mudou na conversão, e por quê

| Backlog antigo | Contrato do Preator |
|---|---|
| "backend e frontend **nunca** na mesma issue" (regra explícita em #109/#112) | história é **vertical**: tela + backend + gate de navegação juntos. Capacidade sem tela é estoque invisível. |
| `pts-1..5` | `complexity: S · M · L` |
| Prioridade alta/média/baixa | `priority: p0 · p1 · p2` |
| `spike` como issue própria (#80, #104) e `docs` de alinhamento (#90) | **fork** dentro da história (campo 5). Dúvida sem spec não é tarefa — é escalação ao humano, e a história fica `bloqueada` até a decisão subir para a EF. |
| Épico placeholder (#110, #111) | história `p2`; a de séries entra **bloqueada** — não tem EF. |
| `Milestone: iter-NN-*` | dependência declarada entre histórias (o DAG do condutor), não iteração. |
| Depende de #NN | mantido, remapeado para os novos números de história. |

## Três achados que a conversão expôs (e que não dá para esconder num campo)

1. **Nenhuma história passa o Portão A hoje.** `.preator/especificacoes/` está vazio (só `.gitkeep`).
   O que existe é `docs/streaming-features.md` — um **roadmap**, que descreve solução (colunas,
   endpoints, componentes), não regra fechada. Cada história abaixo aponta a seção do roadmap como
   *insumo* e declara o caminho da EF que precisa ser escrita antes de entrar na esteira.
   Portão A fechado é decisão sua, não da conversão.

2. **A skill de negócio está vazia.** `.preator/skills/negocio/SKILL.md` é o molde em branco, e
   `preator/conhecimento/negocio/` não tem domínio de mídia/streaming (é ERP: fiscal, contábil, DP).
   Três histórias tocam regra de domínio de verdade — classificação etária (ClassInd), semântica de
   "assistido" e códigos de idioma BCP-47. Pela Regra #0 elas **não podem ser executadas** com a
   skill vazia: viraram fork explícito. As demais são decisão de produto, não regra externa, e isso
   está dito em cada uma em vez de fingir uma citação.

3. **O campo `Escopo` pede uma pasta; história vertical num monorepo atravessa três.** Declarei a
   pasta **âncora** (a que o condutor abre para levantar o gap) e listei as pastas de tarefa logo
   abaixo — cada uma disjunta, uma por worker. Onde duas histórias disputariam o mesmo arquivo,
   consolidei em uma só (é o caso de #100+#101, que colidiriam em `PlayerControls.vue`).

---
---

# H01 · Admin edita os metadados do vídeo

> **Origem:** #76 (formulário de edição de metadados) · #77 (seletor de categorias no UploadModal)

| Campo | Valor |
|---|---|
| **Papel que lidera** | frontend |
| **Modo** | construir |
| **Prioridade** | p1 — importante |
| **Complexidade** | M |
| **Escopo — a pasta** | `apps/admin/app` — âncora. Tarefas: `apps/admin/app/pages/videos`, `apps/admin/app/components` |
| **Referência de tela** | edição do vídeo (admin) + `UploadModal` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/CATALOGO/metadados.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §1 (Metadados de Conteúdo).

Resumo: o administrador descreve o vídeo — sinopse, ano, classificação, diretor, tags e categorias —
na tela de edição, e escolhe categorias já no momento do upload. O backend desta história **já
existe**: #72–#75 entregaram os tipos no shared, as migrations de metadados/tags/categorias, o use
case `update-video-metadata` com `PATCH /videos/:id` e as rotas `GET/POST /categories`. Esta história
é a tela que expõe o que hoje é capacidade invisível.

**DoR pendente:** aprovação de UX do formulário (herdado de #76).

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia (molde em branco)**.

Regras que esta história aplica:
- `rating` usa a escala já fixada no schema: `livre | 10 | 12 | 14 | 16 | 18` (ClassInd). A tela só
  **oferece** a escala; quem a interpreta é H04. Sem regra de domínio nova aqui.
- Validação client-side **espelha** o schema Zod do `PATCH` (ano, rating) — não inventa validação
  própria nem relaxa a do servidor.

### 3 · O que fazer — a história inteira

- [ ] **Dados:** ✅ nada — migrations de #73 já no banco (`description`, `year`, `rating`, `director`, `tags`, `categories`)
- [ ] **Regra:** ✅ nada — `update-video-metadata.use-case.ts` (#74) já aplica
- [ ] **Contrato:** ✅ `PATCH /videos/:id` (#74) e `GET/POST /categories` (#75) existem — o admin **importa** os tipos de `@playplus/shared`, não redeclara
- [ ] **Tela A:** formulário de edição na página do vídeo — sinopse, ano, classificação (select), diretor, tags, categorias; estados loading/erro/sucesso
- [ ] **Tela B:** multi-select de categorias no `UploadModal` existente, populado por `GET /categories`, aplicado ao vídeo recém-criado — reaproveitar o modal, **não** criar fluxo paralelo
- [ ] **Tela B:** estado vazio ("nenhuma categoria ainda") com atalho para criar
- [ ] **Evidência:** comando + saída real do PATCH e do vídeo criado com categorias

### 4 · Definition of Done — Portão B

- [ ] Salvar chama `PATCH /videos/:id` e reflete **sem reload**
- [ ] Validação client-side espelha o schema Zod (ano, rating)
- [ ] Erros da API exibidos com copy clara
- [ ] Categorias selecionadas no upload persistem no vídeo recém-criado
- [ ] Teste de **integração** real: HTTP → banco de verdade
- [ ] A tela **abre** no artefato de deploy, com dado, zero erro de console e de rede
- [ ] Migrations aplicam do zero em banco limpo
- [ ] Documentação as-built
- [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- **UX não aprovado** e `.preator/CONTEXT.md` não declara onde vive o design deste produto (seção
  "O design deste produto" em branco). Improvisar a tela é fork, não licença criativa: **decidir se
  há design e onde, antes do spawn.**

---

# H02 · Espectador vê os metadados e filtra o catálogo por categoria

> **Origem:** #78 (exibir metadados em `[id].vue`) · #79 (filtro por categoria no catálogo)

| Campo | Valor |
|---|---|
| **Papel que lidera** | frontend |
| **Modo** | construir |
| **Prioridade** | p1 — importante |
| **Complexidade** | M |
| **Escopo — a pasta** | `apps/web/app` — âncora. Tarefas: `apps/web/app/pages`, `apps/web/app/stores` (catálogo) |
| **Referência de tela** | catálogo `/` + detalhe `/[id]` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/CATALOGO/metadados.md` — **a escrever** (a mesma de H01).
Insumo: `docs/streaming-features.md` §1.

Resumo: o espectador lê sinopse, ano, classificação e categorias na página do vídeo, e estreita o
catálogo por categoria. Layout **mínimo** de propósito — o redesenho completo da ficha é H09.

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Sem regra de domínio externo: o que esta
história aplica é convenção de apresentação.
- Campo ausente **não renderiza vazio** — nunca `undefined` na tela.
- Badge de classificação segue a paleta do tema web.

### 3 · O que fazer — a história inteira

- [ ] **Dados / Regra / Contrato:** ✅ nada — os campos já vêm no `GET /videos/:id` e na listagem (#73–#75)
- [ ] **Tela A:** sinopse, ano, classificação e categorias em `apps/web/app/pages/[id].vue`
- [ ] **Tela B:** filtro por categoria no catálogo (`/`) — pills ou select, refletido em `?category=`, **combinável com a paginação existente**
- [ ] **Tela B:** estado vazio específico ("nenhum vídeo em X")
- [ ] **Evidência:** comando + saída, com o filtro sobrevivendo a refresh

### 4 · Definition of Done — Portão B

- [ ] Campos ausentes não renderizam vazio (sem "undefined")
- [ ] Badge de classificação segue a paleta do tema web
- [ ] Filtro atualiza a listagem **sem full reload**
- [ ] Estado vazio específico por categoria
- [ ] Filtro sobrevive a refresh (query string)
- [ ] Teste de integração real; a tela abre no artefato de deploy, zero erro de console e de rede
- [ ] Documentação as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- (nenhum)

---

# H03 · Perfis de família — escolher, criar e trocar de perfil

> **Origem:** #80 (spike de propagação → **virou fork**) · #81 (tipos no shared) · #82 (migration + módulo) · #83 (rotas + middleware) · #85 (tela de seleção) · #86 (avatar no header)

| Campo | Valor |
|---|---|
| **Papel que lidera** | backend |
| **Modo** | construir |
| **Prioridade** | **p0 — crítico** (destrava H04, H05, H06, H07, H08) |
| **Complexidade** | L |
| **Escopo — a pasta** | `apps/api/src/modules/profile` — âncora. Tarefas: `packages/shared/src` (tipos), `apps/api/src/modules/profile`, `apps/web/app/pages/profiles`, `apps/web/app/components` (header) |
| **Referência de tela** | seleção de perfil pós-login + `AppHeader` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/PERFIS/perfis-de-familia.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §9 (Perfis de família) · `docs/api.md` (fluxo M2M/`X-User-Id`).

Resumo: uma conta, vários perfis (adultos e crianças). Depois do login o usuário escolhe um perfil;
o perfil ativo acompanha toda request autenticada e pode ser trocado sem re-login. Perfil é do
agregado **User**; `child` carrega `maxRating`, que H04 aplica.

**DoR pendente:** aprovação de UX da tela de seleção (herdado de #85).

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. As regras abaixo vêm do roadmap e precisam
subir para a EF antes do código:
- `kind: 'adult' | 'child'`; perfil `child` **exige** `max_rating`; nome obrigatório.
- **Posse:** o perfil tem de pertencer ao usuário do token. Perfil de outro usuário → `403 FORBIDDEN`.
  O id deriva do token, nunca do request.
- Deletar perfil **cascateia** o estado dependente (progresso e watchlist, que nascem em H06/H08).

### 3 · O que fazer — a história inteira

- [ ] **Dados:** migration `profiles` — `user_id` FK cascade, `name`, `avatar_url`, `kind`, `max_rating`. Gerada do modelo, nunca escrita à mão
- [ ] **Contrato (shared):** `Profile` (`id`, `name`, `avatarUrl`, `kind`, `maxRating`), `CreateProfileDto`, `UpdateProfileDto`, erros tipados `PROFILE_NOT_FOUND` e `PROFILE_LIMIT_REACHED` (se houver limite). `kind` e `maxRating` tipados como enum/union **coerentes com o `rating` de vídeo**. Sem lógica no shared
- [ ] **Regra:** módulo `profile` nas quatro camadas DDD; use cases CRUD com a regra em `domain/`, **fora de `http/`**
- [ ] **Contrato (API):** `GET/POST /me/profiles`, `PATCH/DELETE /me/profiles/:id`
- [ ] **Regra (fiação):** middleware do perfil ativo — valida conforme a decisão do fork, confere posse e injeta `currentProfile` no contexto da request
- [ ] **Tela A:** seleção pós-login — grid de avatares + "Gerenciar Perfis" (criar/editar/excluir na própria tela). Perfil ativo persistido (cookie ou store Pinia) e enviado em todas as requests
- [ ] **Tela B:** avatar do perfil ativo no `AppHeader` **existente**, com dropdown para trocar de perfil (sem re-login) e sair — reaproveitar o header, não criar um segundo
- [ ] **Contrato (docs):** `docs/api.md` atualizado — rotas, middleware e erros
- [ ] **Evidência:** comando + saída provando os 403 e a troca de perfil

### 4 · Definition of Done — Portão B

- [ ] Migration aplica **e reverte**; aplica do zero em banco limpo
- [ ] Regra implementada de verdade — o handler aplica, não só a entidade existe
- [ ] Perfil de outro usuário → 403 `FORBIDDEN` (isolamento provado, não presumido)
- [ ] Rota que exige perfil, chamada sem header/claim → erro **tipado** e claro
- [ ] Login sem perfil selecionado → redireciona para a seleção
- [ ] CRUD de perfis funcional na própria tela
- [ ] Perfil ativo **sobrevive a refresh**
- [ ] Troca de perfil recarrega catálogo e estado dependente do perfil
- [ ] Dropdown acessível por teclado, fecha com `Escape`
- [ ] Teste de **integração** real: HTTP → banco de verdade (handler com fake não prova fiação)
- [ ] As duas telas abrem no artefato de deploy, com dado, zero erro de console e de rede
- [ ] `docs/api.md` as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- 🔴 **BLOQUEANTE — como o perfil ativo trafega** (era o spike #80; bloqueia H04–H08).
  Duas opções na mesa:
  - **A:** header `X-Profile-Id` validado por middleware — recomendação do roadmap, troca de perfil sem re-login
  - **B:** claim `profileId` no access token

  A análise **obrigatoriamente** cobre: (1) interação com o fluxo M2M/delegação do admin SSR
  (`X-User-Id`, ver `docs/api.md`); (2) como o **WebSocket** (auth por `?token=`) conhece o perfil
  ativo — query param extra? mensagem de handshake?; (3) validação de posse.
  **A decisão sobe para a EF** (ADR curto ou nota em `docs/api.md`) **antes** de virar código.
  Enquanto aberto: história `bloqueada`.
- **Limite de perfis por conta:** o tipo `PROFILE_LIMIT_REACHED` foi previsto "se houver limite" —
  ninguém decidiu se há. Decisão de produto, não de implementação.
- **UX não aprovado** + design do produto não declarado em `.preator/CONTEXT.md` (mesmo fork de H01).

---

# H04 · O catálogo respeita a classificação etária do perfil

> **Origem:** #84

| Campo | Valor |
|---|---|
| **Papel que lidera** | backend |
| **Modo** | construir |
| **Prioridade** | **p0 — crítico** (é controle parental: falha aqui é conteúdo adulto na tela da criança) |
| **Complexidade** | S |
| **Escopo — a pasta** | `apps/api/src/modules/video` (query do catálogo) |
| **Referência de tela** | catálogo `/` e detalhe `/[id]` sob perfil `child` — sem tela nova; a prova é a mesma tela sob outro perfil |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/PERFIS/classificacao-etaria.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §9.

Resumo: perfil `child` só enxerga o que está dentro do seu `maxRating`. **Depende de:** H03
(middleware de perfil ativo) e do `rating` de metadados, já entregue em #73.

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — 🔴 **VAZIA, e aqui isso importa de verdade.**
A escala é a **ClassInd** (classificação indicativa brasileira: livre/10/12/14/16/18) — regra externa,
de origem legal, que pela Regra #0 não pode ser respondida de memória.

Regras que esta história aplica:
- `currentProfile.kind === 'child'` → catálogo filtra `rating <= profile.maxRating`.
- **Vídeo sem rating não aparece para perfil `child`** — postura conservadora: conteúdo não
  classificado **não** é infantil por default.
- Perfil `adult` sem restrição vê tudo, respeitando a publicação.
- `GET /videos/:id` de vídeo bloqueado → **404**, não 403: não vazar a existência do conteúdo.

### 3 · O que fazer — a história inteira

- [ ] **Dados:** ✅ nada — `rating` já existe (#73)
- [ ] **Regra:** filtro por classificação na query do catálogo, em `application/`, derivado do `currentProfile` injetado pelo middleware de H03
- [ ] **Contrato:** sem rota nova; o comportamento do `GET /videos` e `GET /videos/:id` muda conforme o perfil ativo — documentar em `docs/api.md`
- [ ] **Tela:** ✅ nenhuma tela nova — o catálogo existente passa a mostrar coisas diferentes por perfil
- [ ] **Evidência:** saída real das três consultas — adult, child dentro do limite, child acima do limite

### 4 · Definition of Done — Portão B

- [ ] Perfil `adult` sem restrição vê tudo (respeitando publicação)
- [ ] Perfil `child` não vê rating acima do limite **nem vídeos sem rating**
- [ ] `GET /videos/:id` de vídeo bloqueado → 404 (não vaza existência)
- [ ] Teste de integração real cobrindo os três casos acima
- [ ] Isolamento provado: trocar de perfil na mesma sessão muda o resultado
- [ ] `docs/api.md` as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- 🔴 **Regra #0 sem skill.** `preator/conhecimento/negocio/` não tem domínio de mídia — é ERP
  (fiscal, contábil, DP). A escala ClassInd e o que cada faixa significa precisam de skill escrita
  **antes** do spawn. Skill vazia → PARE e escale: história `bloqueada` até existir.
- Depende da decisão do fork de H03 (como o perfil chega ao handler).

---

# H05 · Admin marca um vídeo como privado e escolhe quais perfis o veem

> **Origem:** #87 (migration visibility + `video_profile_access`) · #88 (query de dois eixos + allowlist) · #89 (toggle + multi-select no admin)

| Campo | Valor |
|---|---|
| **Papel que lidera** | backend |
| **Modo** | construir |
| **Prioridade** | p1 — importante |
| **Complexidade** | L |
| **Escopo — a pasta** | `apps/api/src/modules/video` — âncora. Tarefas: `apps/api/src/infra/database/schema`, `apps/api/src/modules/video`, `apps/admin/app/pages/videos` |
| **Referência de tela** | edição do vídeo (admin) + `VideoTable` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/CATALOGO/visibilidade.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §13 (Visibilidade por perfil) — inclui a query de referência.

Resumo: além da classificação etária, um vídeo pode ser **privado** e visível só para uma lista de
perfis. Os dois eixos combinam. **Depende de:** H03 (perfis) e H04 (eixo do rating).

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Regras (decisão de produto, a subir para a EF):
- Catálogo = publicação **+** rating (eixo 1) **+** visibilidade (eixo 2: `public` **OU** perfil na allowlist).
- `default 'public'` na migration **preserva o comportamento atual** — nenhum vídeo existente some.
- Vídeo `private` para perfil fora da allowlist: invisível no catálogo **e** 404 no detalhe.

### 3 · O que fazer — a história inteira

- [ ] **Dados:** `ALTER TABLE videos ADD COLUMN visibility VARCHAR(10) NOT NULL DEFAULT 'public'` (`public | private`)
- [ ] **Dados:** tabela `video_profile_access(video_id, profile_id)` — PK composta, FKs cascade
- [ ] **Contrato (shared):** campo `visibility` no tipo `Video` e no `UpdateVideoDto`
- [ ] **Regra:** query do catálogo combinando os dois eixos, conforme a query de referência do roadmap §13
- [ ] **Contrato (API):** `PUT /videos/:id/access` 🔒 admin — **substitui** a allowlist (`{ profileIds: [] }`); `GET /videos/:id/access` 🔒 admin
- [ ] **Tela:** toggle "Privado/Público" na edição do vídeo; quando privado, multi-select dos perfis da conta (via `GET /me/profiles`); badge "🔒 Privado" na `VideoTable`
- [ ] **Contrato (docs):** `docs/api.md` atualizado
- [ ] **Evidência:** saída real provando invisível-fora / visível-dentro da allowlist

### 4 · Definition of Done — Portão B

- [ ] Migration aplica **e reverte**; `default 'public'` preserva o comportamento atual
- [ ] **Migration sobrevive ao upgrade com dado** — contagens de `videos` preservadas (é `ALTER`, não recriar tabela)
- [ ] Vídeo `private` invisível para perfil fora da allowlist — catálogo **E** detalhe → 404
- [ ] Vídeo `private` visível para perfil na allowlist, **respeitando o rating** (os dois eixos juntos)
- [ ] Alternar para privado sem perfil selecionado **exige confirmação** (o vídeo fica invisível para todos)
- [ ] Allowlist salva via `PUT /videos/:id/access` e recarrega corretamente
- [ ] Teste de integração real; a tela do admin abre no artefato de deploy, zero erro de console e de rede
- [ ] `docs/api.md` as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- Depende da decisão do fork de H03.

---

# H06 · O vídeo retoma de onde o perfil parou

> **Origem:** #90 (divergência de contrato → **virou fork**) · #91 (tipos no shared) · #92 (migration + upsert) · #93 (persistência WS/GET + watch-history) · #94 (`useProgress` no player)

| Campo | Valor |
|---|---|
| **Papel que lidera** | backend |
| **Modo** | construir |
| **Prioridade** | p1 — importante |
| **Complexidade** | L |
| **Escopo — a pasta** | `apps/api/src/modules/watch-session` — âncora. Tarefas: `packages/shared/src`, `apps/api/src/modules/watch-session`, `apps/web/app/composables` |
| **Referência de tela** | player em `/[id]` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/PROGRESSO/progresso-de-reproducao.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §5 · `docs/api.md` (evento WS `player.progress`).

Resumo: o progresso de reprodução é **por perfil**. Fechar o vídeo e reabrir retoma da posição
salva. **Depende de:** H03 (perfil ativo).

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Regras (a subir para a EF):
- **`completed = true` quando `position >= duration * 0.9`** (90%). A regra mora em `domain/`
  ou `application/` — **nunca no client**.
- Upsert **idempotente** por `(profile_id, video_id)` — `UNIQUE` + `ON CONFLICT`.
- `position` validado dentro de `[0, duration]`.
- "Continuar assistindo" = `0 < position < duration * 0.9`.

### 3 · O que fazer — a história inteira

- [ ] **Dados:** migration `watch_progress` — `UNIQUE (profile_id, video_id)`, `position` em segundos, `completed`, `watched_at`
- [ ] **Contrato (shared):** `WatchProgress` (`profileId`, `videoId`, `position`, `completed`, `watchedAt`) + DTO de atualização, conforme o contrato final do fork. **Usados por api e web sem duplicação local**
- [ ] **Regra:** use case de upsert aplicando a regra dos 90%
- [ ] **Contrato (API):** handler do evento `player.progress` (ou `PUT`, conforme o fork) → upsert pelo perfil ativo; `GET /videos/:id/progress` do perfil ativo; `GET /me/watch-history` paginada; `progress` no `GET /videos/:id` passa a ser **por perfil**
- [ ] **Tela:** `useProgress` — envia posição a cada ~10s com debounce durante o playback; ao montar o player busca o progresso e faz **seek** para `position`; flush ao pausar/sair (`visibilitychange`/unmount). Integra com o `usePlayer` **existente**, sem caminho paralelo
- [ ] **Contrato (docs):** `docs/api.md` sem ambiguidade sobre transporte, payload e escopo por perfil
- [ ] **Evidência:** saída real do upsert + gravação da retomada

### 4 · Definition of Done — Portão B

- [ ] Migration aplica do zero e **reverte**
- [ ] Regra dos 90% aplicada em domain/application, **não no client**
- [ ] Upsert idempotente por (perfil, vídeo)
- [ ] `position` validado dentro de `[0, duration]`
- [ ] **Progresso isolado por perfil** — trocar de perfil mostra progresso diferente
- [ ] Fechar e reabrir o vídeo **retoma de onde parou**
- [ ] **Sem request a cada tick de `timeupdate`** — só no intervalo
- [ ] Sem regressão nos controles do `usePlayer` existente
- [ ] Teste de integração real: HTTP/WS → banco de verdade
- [ ] O player abre no artefato de deploy, zero erro de console e de rede
- [ ] `docs/api.md` as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- 🔴 **BLOQUEANTE — o contrato do progresso diverge de si mesmo** (era a issue #90).
  `docs/api.md` define `player.progress` via **WebSocket** e progresso por **usuário**;
  `docs/streaming-features.md` §5 propõe `PUT /videos/:id/progress` **REST** e por **perfil**.
  Recomendação herdada: manter **WS** (o contrato já existe, evita polling) com `profile_id`
  resolvido no contexto da conexão, e **REST só para leitura inicial**. Quem decide é o humano;
  a decisão sobe para `docs/api.md` **antes** do código — incluindo a semântica de `completed`.
  Enquanto aberto: história `bloqueada`.
- Depende da decisão do fork de H03 — em especial de **como o WebSocket conhece o perfil ativo**.

---

# H07 · "Continuar Assistindo" no catálogo

> **Origem:** #95

| Campo | Valor |
|---|---|
| **Papel que lidera** | frontend |
| **Modo** | construir |
| **Prioridade** | p1 — importante |
| **Complexidade** | M |
| **Escopo — a pasta** | `apps/web/app/components` — âncora (`MediaCard`), + `apps/web/app/pages/index.vue` |
| **Referência de tela** | catálogo `/` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/PROGRESSO/continuar-assistindo.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §5. **Depende de:** H06 (`/me/watch-history`).

Resumo: o catálogo mostra onde cada vídeo parou e traz para o topo o que está pela metade.

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Sem regra de domínio externo. Aplica a regra
de H06 já resolvida no backend: a seção lista `0 < position < duration * 0.9`; o badge "✓ Assistido"
aparece quando `completed`. **O front não recalcula os 90%** — consome o que a API devolve.

### 3 · O que fazer — a história inteira

- [ ] **Dados / Regra / Contrato:** ✅ nada — `GET /me/watch-history` entregue em H06
- [ ] **Tela:** `MediaCard` — barra de progresso sobre a thumbnail quando parcial; badge "✓ Assistido" quando `completed`. Estender o componente existente
- [ ] **Tela:** seção "Continuar Assistindo" no topo do catálogo, alimentada por `/me/watch-history`
- [ ] **Evidência:** captura da seção com dado e da seção ausente sem dado

### 4 · Definition of Done — Portão B

- [ ] A seção **some** quando não há progresso parcial (não fica cabeçalho órfão)
- [ ] Troca de perfil atualiza barras, badges **e** a seção
- [ ] A tela abre no artefato de deploy, com dado, zero erro de console e de rede
- [ ] Sem regressão no grid/paginação existentes
- [ ] Documentação as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- (nenhum)

---

# H08 · Minha Lista — o espectador salva o que quer ver depois

> **Origem:** #96 (migration + tipo) · #97 (endpoints + flag `in_watchlist`) · #98 (botão + página)

| Campo | Valor |
|---|---|
| **Papel que lidera** | backend |
| **Modo** | construir |
| **Prioridade** | p1 — importante |
| **Complexidade** | M |
| **Escopo — a pasta** | `apps/api/src/modules/watchlist` — âncora. Tarefas: `apps/api/src/modules/watchlist`, `packages/shared/src`, `apps/web/app/pages/watchlist` + `apps/web/app/components` |
| **Referência de tela** | `MediaCard`, detalhe `/[id]`, página `/watchlist` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/WATCHLIST/minha-lista.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §10. **Depende de:** H03 (perfis).

Resumo: a lista é **do perfil ativo**, não da conta.

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Regras (a subir para a EF):
- **Idempotência:** adicionar duas vezes não duplica **nem erra**.
- A watchlist **respeita visibilidade e rating**: vídeo bloqueado para o perfil não entra na lista
  nem aparece nela. Herda H04 e H05 — não reimplementa o filtro.

### 3 · O que fazer — a história inteira

- [ ] **Dados:** migration `watchlist(profile_id, video_id, added_at)` — PK composta, FKs cascade
- [ ] **Contrato (shared):** tipo `WatchlistItem`
- [ ] **Contrato (API):** `POST /watchlist/:videoId` (idempotente), `DELETE /watchlist/:videoId`, `GET /watchlist` paginada do perfil ativo
- [ ] **Contrato (API):** flag `in_watchlist: boolean` no response de `GET /videos/:id`
- [ ] **Tela:** botão ♡/+ no `MediaCard` **e** na página de detalhe — toggle com optimistic update e **rollback em erro**
- [ ] **Tela:** página `/watchlist` ("Minha Lista") reaproveitando o **grid padrão do catálogo**, não um grid novo
- [ ] **Contrato (docs):** `docs/api.md` atualizado
- [ ] **Evidência:** saída real do POST duplicado provando idempotência

### 4 · Definition of Done — Portão B

- [ ] Migration aplica **e reverte**
- [ ] Adicionar duas vezes não duplica nem erra
- [ ] Vídeo bloqueado por visibilidade/rating **não entra nem lista**
- [ ] Toggle instantâneo; **rollback com feedback** se a API falhar
- [ ] Troca de perfil re-renderiza o estado dos botões **e** a lista
- [ ] Teste de integração real: HTTP → banco de verdade
- [ ] As telas abrem no artefato de deploy, zero erro de console e de rede
- [ ] `docs/api.md` as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- (nenhum)

---

# H09 · A ficha do filme — página de detalhe redesenhada

> **Origem:** #99

| Campo | Valor |
|---|---|
| **Papel que lidera** | frontend |
| **Modo** | **validar-reescrever** (o `[id].vue` existe e vai ser refeito, não criado) |
| **Prioridade** | p1 — importante |
| **Complexidade** | L |
| **Escopo — a pasta** | `apps/web/app/pages` (`[id].vue`) |
| **Referência de tela** | detalhe `/[id]` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/CATALOGO/pagina-de-detalhe.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §3.

Resumo: hoje `[id].vue` vai direto ao player, com título e data embaixo. Vira ficha: banner/poster
grande, sinopse, metadados, "Assistir", progresso e watchlist. **Depende de:** H02 (metadados na
tela), H06 e H07 (progresso), H08 (watchlist).

**DoR pendente:** aprovação de UX (herdado de #99).

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Sem regra de domínio externo. O que esta
história **não pode quebrar** é comportamento já provado:
- Vídeo não-`ready` mantém o comportamento atual — **não monta HLS**, usa `PlayerUnavailable`.
- "Assistir" vira "Continuar" quando existe progresso salvo, e retoma dele.

### 3 · O que fazer — a história inteira

- [ ] **Dados / Regra / Contrato:** ✅ nada — tudo já exposto por H02, H06 e H08
- [ ] **Tela:** redesenho — banner/poster grande, título, sinopse, metadados (ano, duração, classificação, diretor, categorias)
- [ ] **Tela:** botão "Assistir" (player inline ou modal), indicador "Já assistido"/barra de progresso, botão de watchlist
- [ ] **Tela:** preservar os estados de processamento e erro existentes (`PlayerUnavailable`)
- [ ] **Tela:** **SSR** — metadados renderizados server-side (`title` e og tags)
- [ ] **Evidência:** HTML do SSR mostrando as tags, e gravação do "Continuar"

### 4 · Definition of Done — Portão B

- [ ] "Assistir" **retoma do progresso salvo** quando existe ("Continuar")
- [ ] Vídeo não-ready mantém o comportamento atual (**sem montar HLS**)
- [ ] SSR: metadados renderizados server-side (title/og tags) — verificável no HTML da resposta
- [ ] Nenhuma regressão nos testes de `useVideoDetail` e do player
- [ ] A tela abre no artefato de deploy, com dado, zero erro de console e de rede
- [ ] Documentação as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- **UX não aprovado** e design do produto não declarado em `.preator/CONTEXT.md`. Numa história de
  **redesenho**, improvisar a tela é o pior caso: substitui uma tela que funciona por uma inventada.
- **"player inline ou modal" é decisão aberta** herdada de #99 — decidir na EF, não no worktree.

---

# H10 · Controles do player: velocidade e qualidade

> **Origem:** #100 (velocidade de reprodução) · #101 (seletor de qualidade)
> **Por que juntas:** as duas mexem em `usePlayer.ts` e `PlayerControls.vue`. Como issues separadas
> seriam duas tarefas na mesma pasta — exatamente o que a doutrina proíbe ("um módulo = um worker";
> dois workers no mesmo módulo produziram implementações divergentes).

| Campo | Valor |
|---|---|
| **Papel que lidera** | frontend |
| **Modo** | construir |
| **Prioridade** | p1 — importante |
| **Complexidade** | M |
| **Escopo — a pasta** | `apps/web/app/composables` (`usePlayer.ts`) + `apps/web/app/components` (`PlayerControls.vue`) |
| **Referência de tela** | player em `/[id]` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/PLAYER/controles.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §14 (velocidade) e §4 (troca de qualidade).
**Sem dependência de backend** — as duas histórias originais nasceram sem dependência.

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Sem regra de domínio externo. Restrições
técnicas que valem como regra:
- Safari usa **HLS nativo**: `levels` do hls.js não existe. Ou some com o seletor, ou mostra só
  `currentResolution` — **nunca um seletor quebrado**.
- `-1` significa **Auto** (ABR), via `hls.currentLevel`.

### 3 · O que fazer — a história inteira

- [ ] **Dados / Contrato:** ✅ nada — história puramente de player
- [ ] **Regra (composable):** `usePlayer` — `playbackRate` + `setPlaybackRate(rate)` → `videoRef.playbackRate`; opções `[0.5, 0.75, 1, 1.25, 1.5, 2]`; persistir em `localStorage`
- [ ] **Regra (composable):** `usePlayer` — expor `levels` mapeados para `{ label: '1080p', index }[]`, `currentLevelIndex` e `setQuality(index)` (`-1` = Auto)
- [ ] **Tela:** `PlayerControls` — botão de velocidade com o label atual (`1×`) + dropdown destacando a ativa
- [ ] **Tela:** `PlayerControls` — menu de qualidade (Auto, 1080p, 720p, 480p, 240p) destacando a ativa, **integrado ao badge ABR existente**
- [ ] **Tela:** caminho Safari — esconder o seletor de qualidade ou exibir só `currentResolution`
- [ ] **Evidência:** gravação trocando nível manualmente e voltando para Auto

### 4 · Definition of Done — Portão B

- [ ] Preferência de velocidade **lembrada entre sessões** (`localStorage`)
- [ ] Troca manual muda o nível no hls.js; **Auto retoma o ABR**
- [ ] Safari **não exibe seletor quebrado**
- [ ] A11y igual aos controles existentes: navegável por teclado, fecha com `Escape`
- [ ] Sem regressão nos testes de `usePlayer`/`PlayerControls` já existentes (#62, #63)
- [ ] O player abre no artefato de deploy, zero erro de console e de rede
- [ ] Documentação as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- (nenhum)

---

# H11 · Buscar no catálogo

> **Origem:** #102 (full-text com índice GIN) · #103 (campo de busca com debounce)

| Campo | Valor |
|---|---|
| **Papel que lidera** | backend |
| **Modo** | construir |
| **Prioridade** | p1 — importante |
| **Complexidade** | M |
| **Escopo — a pasta** | `apps/api/src/modules/video` — âncora. Tarefas: `apps/api/src/modules/video`, `apps/web/app/components` (`AppHeader`) |
| **Referência de tela** | `AppHeader` (ou topo do catálogo) + catálogo `/` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/CATALOGO/busca.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §6. **Depende de:** `description` dos metadados (#73, ✅ pronto).

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Sem regra de domínio externo. Regras técnicas:
- Full-text **em português**: `to_tsvector('portuguese', title || ' ' || description) @@ plainto_tsquery('portuguese', $q)`.
- A busca **respeita todos os filtros de visibilidade do perfil ativo** — não é um caminho lateral
  que escapa de H04/H05.
- `q` vazio = listagem normal.

### 3 · O que fazer — a história inteira

- [ ] **Dados:** índice **GIN** em coluna computada/expressão (migration)
- [ ] **Regra:** `GET /videos?q=` combinando com os filtros existentes (categoria, publicação, perfil)
- [ ] **Contrato:** `docs/api.md` atualizado com o parâmetro `q`
- [ ] **Tela:** campo de busca no `AppHeader` (ou topo do catálogo), **debounce de 300ms**, refletido em `?q=`
- [ ] **Tela:** estado vazio "nenhum resultado para X"
- [ ] **Evidência:** `EXPLAIN` mostrando o índice em uso + saída da busca filtrada por perfil

### 4 · Definition of Done — Portão B

- [ ] Migration do índice aplica do zero **e sobrevive ao upgrade com dado**
- [ ] Busca respeita **todos** os filtros de visibilidade do perfil ativo
- [ ] `q` vazio = listagem normal
- [ ] **Sem request por tecla** — só depois do debounce
- [ ] Limpar a busca restaura o catálogo, **incluindo "Continuar Assistindo"**
- [ ] Teste de integração real: HTTP → banco de verdade
- [ ] A tela abre no artefato de deploy, zero erro de console e de rede
- [ ] `docs/api.md` as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- (nenhum)

---

# H12 · Admin sobe legendas para o vídeo

> **Origem:** #104 (spike SRT→WebVTT → **virou fork**) · #105 (migration + tipo) · #106 (endpoints) · #107 (seção Legendas no admin)

| Campo | Valor |
|---|---|
| **Papel que lidera** | backend |
| **Modo** | construir |
| **Prioridade** | p1 — importante |
| **Complexidade** | L |
| **Escopo — a pasta** | `apps/api/src/modules/video/subtitles` — âncora. Tarefas: `apps/api/src/infra/database/schema`, `apps/api/src/modules/video`, `apps/admin/app/pages/videos` |
| **Referência de tela** | edição do vídeo (admin) — seção Legendas |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/LEGENDAS/legendas.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §7.

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — 🔴 **vazia, e há regra externa aqui:** os códigos de
idioma são **BCP-47** (norma), não uma lista inventada.

Regras que esta história aplica:
- **A conversão SRT→WebVTT acontece na API, nunca no client** (roadmap §7).
- No máximo **um `is_default` por vídeo** — constraint parcial ou regra de domínio.
- `isDefault: true` **desmarca o default anterior**.
- SRT malformado → `VALIDATION_ERROR` com mensagem útil, não 500.

### 3 · O que fazer — a história inteira

- [ ] **Dados:** migration `subtitles` — `video_id` FK cascade, `language` (BCP-47), `label`, `storage_key`, `is_default`
- [ ] **Contrato (shared):** tipo `Subtitle`
- [ ] **Regra:** unicidade do default por vídeo; conversão SRT→VTT conforme a decisão do fork
- [ ] **Contrato (API):** `POST /videos/:id/subtitles` 🔒 admin — arquivo + `{ language, label, isDefault }`; converte SRT→VTT se necessário; sobe ao storage em `hls/{id}/subs/{lang}.vtt`; persiste
- [ ] **Contrato (API):** `GET /videos/:id/subtitles` (lista com URLs); `DELETE /videos/:id/subtitles/:subtitleId` 🔒 admin — **remove do storage E do banco**; `subtitles[]` no `GET /videos/:id`
- [ ] **Tela:** seção Legendas na edição do vídeo — upload `.srt`/`.vtt` por idioma (select BCP-47 + label), toggle "padrão", listagem das legendas vinculadas com remoção
- [ ] **Contrato (docs):** `docs/api.md` atualizado
- [ ] **Evidência:** upload de um SRT real (PT-BR) convertido, e a saída do SRT malformado

### 4 · Definition of Done — Portão B

- [ ] Migration aplica **e reverte**; unicidade de default por vídeo garantida
- [ ] SRT malformado → `VALIDATION_ERROR` com mensagem útil
- [ ] `isDefault: true` desmarca o default anterior
- [ ] Remoção apaga do storage **e** do banco (sem órfão dos dois lados)
- [ ] Upload com feedback de progresso/erro; remoção com confirmação
- [ ] Teste de integração real: HTTP → banco de verdade → storage
- [ ] A tela do admin abre no artefato de deploy, zero erro de console e de rede
- [ ] `docs/api.md` as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- 🔴 **BLOQUEANTE — abordagem da conversão SRT→WebVTT** (era o spike #104).
  A análise cobre: biblioteca vs conversão própria (o formato é simples); **encoding** — UTF-8 com
  e sem BOM, e **Latin-1, comum em SRT PT-BR**; limite de tamanho do arquivo.
  Entregável: decisão + prova de conceito **descartável**, documentada e **subida para a EF**.
  Enquanto aberto: história `bloqueada`.

---

# H13 · Espectador liga a legenda no player

> **Origem:** #108

| Campo | Valor |
|---|---|
| **Papel que lidera** | frontend |
| **Modo** | construir |
| **Prioridade** | p1 — importante |
| **Complexidade** | M |
| **Escopo — a pasta** | `apps/web/app/composables` (`usePlayer.ts`) + `apps/web/app/components` (`VideoPlayer.vue`, `PlayerControls.vue`) |
| **Referência de tela** | player em `/[id]` |

> ⚠️ **Compartilha pasta com H10.** As duas tocam `usePlayer.ts` e `PlayerControls.vue`: **não
> podem rodar em paralelo**. Serialize — H10 antes, H13 depois (ou o inverso), como dependência
> declarada no DAG, nunca como dois worktrees simultâneos.

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/LEGENDAS/legendas.md` — **a escrever** (a mesma de H12).
Insumo: `docs/streaming-features.md` §7. **Depende de:** H12 (`subtitles[]` no detalhe).

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Restrições técnicas que valem como regra:
- Chrome/Firefox usam **hls.js** (`SUBTITLE_TRACKS_UPDATED`); Safari usa **HLS nativo** e precisa de
  `<track kind="subtitles">` injetado a partir de `subtitles[]`. Os dois caminhos, não um.
- `-1` **desativa** a legenda.
- A legenda marcada como default vem **pré-selecionada**.

### 3 · O que fazer — a história inteira

- [ ] **Dados / Regra / Contrato:** ✅ nada — `subtitles[]` entregue em H12
- [ ] **Regra (composable):** `usePlayer` — `subtitleTracks`, `currentSubtitleIndex`, `setSubtitle(index)` (`-1` desativa); escutar `SUBTITLE_TRACKS_UPDATED`
- [ ] **Tela:** `VideoPlayer` — injetar `<track kind="subtitles">` para Safari a partir de `subtitles[]`
- [ ] **Tela:** `PlayerControls` — botão CC + dropdown ("Desativada" + idiomas), com a default pré-selecionada
- [ ] **Evidência:** gravação em hls.js e em Safari (ou o registro explícito de que Safari não foi coberto)

### 4 · Definition of Done — Portão B

- [ ] Legendas funcionam em **Chrome/Firefox (hls.js) e Safari (track elements)**
- [ ] Preferência de idioma persiste durante a sessão
- [ ] A11y igual aos demais menus do player (teclado, `Escape`)
- [ ] Sem regressão em H10 nem nos testes existentes do player
- [ ] O player abre no artefato de deploy, zero erro de console e de rede
- [ ] Documentação as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- **Como provar Safari?** O gate de navegação do projeto não tem crawler declarado
  (`preator-perfil.sh`: `CRAWL_CMD` comentado) e o parque é Windows. Ou existe uma forma de provar
  o caminho nativo, ou o DoD registra explicitamente que ele **não** foi coberto — o que a doutrina
  aceita, desde que dito. Fingir cobertura, não.

---

# H14 · Admin troca a thumbnail gerada por uma customizada

> **Origem:** #109 (presigned upload — backend) · #112 (UI de upload — admin)
> **Por que juntas:** as duas issues existem porque o backlog antigo proibia backend e frontend na
> mesma issue ("desmembrada de #109 conforme regra de uma superfície por issue"). O contrato do
> Preator inverte a regra: capacidade sem tela é estoque invisível.

| Campo | Valor |
|---|---|
| **Papel que lidera** | backend |
| **Modo** | construir |
| **Prioridade** | p2 — depois |
| **Complexidade** | M |
| **Escopo — a pasta** | `apps/api/src/modules/video` — âncora. Tarefas: `apps/api/src/modules/video`, `apps/admin/app/pages/videos` |
| **Referência de tela** | edição do vídeo (admin) + `VideoTable` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/CATALOGO/thumbnail.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §2.

Resumo: adiado da iteração de thumbnail porque o frame automático (#68, ✅ entregue pelo worker)
cobria o essencial. Aqui o admin substitui esse frame por uma imagem própria.

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Sem regra de domínio externo. Regras de produto:
- Thumbnail customizada tem **precedência** sobre a gerada pelo worker.
- **Remover a customizada restaura a gerada** (ou o placeholder) — não deixa o vídeo sem imagem.
- O binário **nunca passa pela API**: upload direto ao storage via presigned, como já é no upload de vídeo.

### 3 · O que fazer — a história inteira

- [ ] **Dados:** ✅ nada de novo — `thumbnail_key` já existe (#65); a customizada usa key própria (ex.: `hls/{id}/thumbnail-custom.jpg`)
- [ ] **Contrato (API):** endpoint 🔒 admin de presigned upload de imagem — **validar content-type e tamanho máximo**
- [ ] **Regra:** confirmação do upload atualiza `thumbnail_key`; precedência sobre a gerada; remoção volta à gerada
- [ ] **Tela:** upload de imagem na edição do vídeo com **preview antes de confirmar**, feedback de progresso e erro
- [ ] **Tela:** ação "Remover thumbnail customizada"
- [ ] **Contrato (docs):** `docs/api.md` atualizado
- [ ] **Evidência:** saída provando que o binário não passou pela API

### 4 · Definition of Done — Portão B

- [ ] Upload direto ao storage via presigned — **o binário nunca passa pela API**
- [ ] `thumbnail_url` reflete a customizada após a confirmação
- [ ] Remover a customizada **restaura a gerada** (ou o placeholder)
- [ ] Preview exibido **antes** de confirmar o upload
- [ ] `VideoTable` reflete a nova thumbnail **sem reload**
- [ ] Erros de upload exibidos com copy clara
- [ ] Content-type e tamanho máximo validados (rejeição provada, não presumida)
- [ ] Teste de integração real; a tela abre no artefato de deploy, zero erro de console e de rede
- [ ] `docs/api.md` as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- **Interação com o gate de mídia (ADR-007).** O storage está fechado atrás de origin privado com
  token assinado. O presigned de **escrita** de imagem precisa caber nesse desenho — confirmar em
  `docs/media-gate-operations.md` antes do spawn, não durante.

---

# H15 · Destaque na home — o hero banner

> **Origem:** #110 (placeholder de épico EP-13)

| Campo | Valor |
|---|---|
| **Papel que lidera** | frontend |
| **Modo** | construir |
| **Prioridade** | p2 — depois (polimento final da home) |
| **Complexidade** | M |
| **Escopo — a pasta** | `apps/web/app/components` (`HeroBanner`) — âncora. Tarefas: `apps/api/src/modules/video`, `apps/admin/app/pages/videos`, `apps/web/app/components` |
| **Referência de tela** | topo do catálogo `/` |

### 1 · EF fechada — Portão A

Referência: `.preator/especificacoes/CATALOGO/destaque.md` — **a escrever**.
Insumo: `docs/streaming-features.md` §8.

> A issue original era um **placeholder de épico**, sem `pts-*`, com a nota "desmembrar por
> superfície antes de entrar em iteração". No contrato do Preator o desmembramento por superfície é
> justamente o que **não** se faz: ela vira uma história vertical, e o condutor a decompõe em
> tarefas por pasta na hora de executar.

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Sem regra de domínio externo. Regra de produto:
- Sem nenhum vídeo marcado como `featured`, o hero cai para **o mais recente** — a home nunca
  aparece sem topo.
- O destaque **respeita** visibilidade e classificação do perfil ativo (H04/H05): não destacar para
  a criança o que ela não pode abrir.

### 3 · O que fazer — a história inteira

- [ ] **Dados:** coluna `featured boolean` em `videos`
- [ ] **Contrato:** `featured` no tipo `Video`/`UpdateVideoDto` e no response do catálogo
- [ ] **Tela (admin):** toggle "Destaque" na edição do vídeo
- [ ] **Tela (web):** `HeroBanner` no topo do catálogo — poster grande, título, sinopse curta, botão "Assistir"; fallback para o vídeo mais recente
- [ ] **Evidência:** home com destaque, home sem destaque (fallback) e home sob perfil `child`

### 4 · Definition of Done — Portão B

- [ ] Migration aplica do zero e **sobrevive ao upgrade com dado**
- [ ] Sem `featured` marcado, o hero exibe o mais recente (**nunca** um topo vazio)
- [ ] O destaque respeita visibilidade e rating do perfil ativo
- [ ] A home abre no artefato de deploy, com e sem destaque, zero erro de console e de rede
- [ ] `docs/api.md` as-built · [ ] `PROVA_DE_COMPORTAMENTO=PASS`

### 5 · Forks

- **Um destaque ou vários?** A issue original não diz se `featured` é exclusivo. Decisão de produto,
  para a EF.

---

# H16 · Séries, temporadas e episódios — 🔴 BLOQUEADA

> **Origem:** #111 (épico EP-14, ~25 pts, "requer refinamento antes de planejar")

| Campo | Valor |
|---|---|
| **Papel que lidera** | architect |
| **Modo** | construir |
| **Prioridade** | p2 — depois |
| **Complexidade** | L (bruta: ~25 pts — **não cabe numa história**) |
| **Escopo — a pasta** | indefinido até a quebra — agregado novo `Series → Season → Episode → video` |
| **Referência de tela** | página de série (accordion de temporadas) + admin de séries |

### 1 · EF fechada — Portão A — ❌ **NÃO FECHADO**

Referência: `.preator/especificacoes/SERIES/series.md` — **não existe**.
Insumo: `docs/streaming-features.md` §11.

**Esta história não entra na esteira.** Ela está aqui para não se perder, com a label `bloqueada`.
Spec incompleta é motivo para **parar**, não para começar. **Depende de:** H01/H02 (metadados) e
H06/H07 (progresso).

Escopo bruto herdado da issue: agregado novo (`Series` → `Season` → `Episode` → `video`), CRUD no
admin, `GET /catalog` com `type: movie | series`, página de série com accordion de temporadas,
"próximo episódio" baseado em progresso e auto-play no player.

### 2 · Regra de negócio — Regra #0

Skill: `.preator/skills/negocio/SKILL.md` — **vazia**. Sem skill, sem execução.

### 3 · O que fazer — antes de virar histórias

- [ ] Refinar em histórias verticais com critérios de aceite (fase 1 — Requisitos)
- [ ] **Decisão de modelagem:** herança de visibilidade série→episódios
- [ ] **Decisão de modelagem:** progresso por episódio vs por série
- [ ] Aprovação de UX: página de série, admin de séries, "próximo episódio em 10s"
- [ ] Quebrar em **3+ histórias**, cada uma atravessando os dois portões sozinha

### 4 · Definition of Done — Portão B

Não se aplica enquanto o Portão A não fechar. O DoD nasce com cada história derivada.

### 5 · Forks

- 🔴 **Toda a modelagem.** Herança de visibilidade e escopo do progresso são decisões de domínio sem
  spec: fork ao humano, e a decisão sobe para a EF **antes** de existir a primeira história.
- 🔴 **Tamanho.** ~25 pts numa história viola a atomicidade — ou atravessa os dois portões, ou não
  está pronta. A quebra é pré-requisito, não detalhe de planejamento.

---
---

# Mapa de rastreabilidade — 37 issues → 16 histórias

| História | Issues consumidas | Prior. | Compl. | Estado sugerido |
|---|---|---|---|---|
| H01 · Admin edita metadados | #76, #77 | p1 | M | pronta (fork de UX) |
| H02 · Metadados e filtro na web | #78, #79 | p1 | M | **pronta** |
| H03 · Perfis de família | #80→fork, #81, #82, #83, #85, #86 | p0 | L | `bloqueada` |
| H04 · Classificação etária | #84 | p0 | S | `bloqueada` (skill) |
| H05 · Visibilidade privada | #87, #88, #89 | p1 | L | depende de H03/H04 |
| H06 · Retomar de onde parou | #90→fork, #91, #92, #93, #94 | p1 | L | `bloqueada` |
| H07 · Continuar Assistindo | #95 | p1 | M | depende de H06 |
| H08 · Minha Lista | #96, #97, #98 | p1 | M | depende de H03 |
| H09 · Ficha do filme | #99 | p1 | L | depende de H02/H06/H08 |
| H10 · Velocidade + qualidade | #100, #101 | p1 | M | **pronta** |
| H11 · Busca | #102, #103 | p1 | M | **pronta** |
| H12 · Legendas (admin) | #104→fork, #105, #106, #107 | p1 | L | `bloqueada` |
| H13 · Legendas (player) | #108 | p1 | M | depende de H12 · serializa com H10 |
| H14 · Thumbnail customizada | #109, #112 | p2 | M | **pronta** |
| H15 · Hero banner | #110 | p2 | M | **pronta** |
| H16 · Séries | #111 | p2 | L | `bloqueada` — sem EF |

**Nenhuma issue aberta ficou de fora.** As três que eram spike/docs (#80, #90, #104) viraram forks
bloqueantes dentro das histórias que elas destravavam — que é onde a decisão é lida por quem executa.

## O DAG entre as histórias

```
H03 (perfis) ─┬─▶ H04 (rating) ─▶ H05 (visibilidade)
              ├─▶ H06 (progresso) ─┬─▶ H07 (continuar assistindo)
              │                    └─▶ H09 (ficha do filme)
              └─▶ H08 (watchlist) ─────▶ H09

H01, H02 (metadados) ────▶ H09
H12 (legendas admin) ────▶ H13 (legendas player)
H10 ──serializa com──── H13   (mesma pasta: usePlayer + PlayerControls)

sem dependência: H10, H11, H14, H15
```

**Comece por H03.** Ela é `p0` e destrava cinco histórias — mas está `bloqueada` no fork de
propagação do perfil. Uma decisão sua destrava o backlog inteiro.

**Enquanto ela não sai:** H02, H10, H11, H14 e H15 estão prontas para a esteira hoje, sem depender
de nenhum fork.
