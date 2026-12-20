# Aba Gabinetes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar à biblioteca de gabinetes uma aba própria, com tensão, ano e lotes, uma lista nativa maior e importação de px a partir de um RCFG.

**Architecture:** A camada de dados (`gabinetes.js`, `gab-arquivo.js`) ganha campos aditivos e continua testável no Node. A lista nativa e o leitor de RCFG ficam em arquivos novos, sem DOM. A janela atual (`#gab-modal`) vira a vista `#view-g`, uma aba sem número ao lado de Caderno, com lista à esquerda e ficha à direita.

**Tech Stack:** Vite, JS em módulos ES no estilo antigo (`var`/`function`), benches em `testes/*.mjs` (`bancada()` de `testes/util-projeto.mjs`, com `b.igual`, `b.ok`, `b.fim`), `npm run testar`.

**Spec:** `docs/superpowers/specs/2026-12-18-aba-gabinetes-design.md`

## Global Constraints

- Tensão: valor único em volts, padrão 220.
- Nada de perfil elétrico, chip, gamma ou calibração: só px, mm, pitch, peso, potência, FP, tensão, ano e lotes.
- Nenhum número inventado: nos nativos novos, potência, FP e tensão ficam em branco e o gabinete é marcado "a confirmar".
- mm dos nativos novos = px × pitch nominal, arredondado a 1 mm.
- Arquivos antigos (`VERSAO_ARQ` 1) continuam sendo aceitos: os campos novos são aditivos.
- Sem commits: o usuário commita quando pedir. O trabalho de 3D e das correções de 18/12 já está sem commit na branch.
- Textos da interface em português, no estilo da janela atual.

## Review Focus

- Arquivo de gabinetes antigo, sem `tensao`, `ano` ou `lotes`: entra com 220 V, ano 0 e lotes vazios, sem recusar.
- Lote com ano absurdo (1800, "abc") ou sem nome: o lote é descartado ou o ano vira 0; mais de 20 lotes são cortados.
- "Usar este" clicado duas vezes no mesmo nativo: não pode criar duas cópias.
- Gabinete "a confirmar" usado num painel: a checagem do pré-show avisa, e o aviso some depois que o usuário salva a ficha.
- RCFG inválido, `.rcfgx` (ZIP) ou arquivo sem `Width`/`Height`: mensagem clara, nenhum gabinete criado.

---

### Task 1: Campos novos na ficha (tensão, ano, lotes, a confirmar, origem)

**Files:**
- Modify: `src/modules/gabinetes.js` (função `limpaGab`; exportar `SEMENTE`)
- Modify: `src/modules/gab-arquivo.js` (função `conferirGab`)
- Test: `testes/gabinetes.mjs`

**Interfaces:**
- Produces: `limpaGab(g)` devolve também `tensao: number` (12 a 480, padrão 220), `ano: number` (1990 a 2100, 0 se não informado), `lotes: Array<{nome: string, ano: number, obs: string}>` (no máximo 20; nome até 40 caracteres e obrigatório; obs até 120), `aconf: boolean` (só `true` se vier `true`) e `origem: string` (id do nativo de onde veio, até 24 caracteres, "" se não houver).
- Produces: `export const SEMENTE` (os 16 de fábrica, hoje `const` interno).
- Produces: `conferirGab` devolve aviso "dados a confirmar no datasheet" quando `aconf` é `true`.

- [ ] **Step 1: Escrever os testes que falham** (antes de `b.fim()`, em `testes/gabinetes.mjs`)
  - `limpaGab({id:"a", nome:"X", rx:128, ry:128, mw:0.5, mh:0.5})` dá `tensao` 220, `ano` 0, `lotes` `[]`, `aconf` false, `origem` "".
  - Com `tensao: 5` o resultado cai no padrão 220. Com `tensao: 380` mantém 380.
  - `lotes: [{nome:"Lote 3", ano:2018, obs:"MBI5252"}, {nome:"", ano:2019}, {nome:"Velho", ano:1800}]` dá 2 lotes: o primeiro intacto e o segundo com `nome:"Velho"`, `ano:0`.
  - 25 lotes válidos dão 20.
  - Uma ida e volta por `arquivoGabinetes` e `lerArquivoGabinetes` mantém tensão, ano e lotes.
  - Um arquivo com os campos antigos (sem os novos) continua em `recusados.length === 0`.
  - `conferirGab({..., aconf:true}).aviso` contém "a confirmar".
  - `planejarMescla` com a mesma entrada e id, mas lotes diferentes, devolve `tipo: "atualiza"`.
- [ ] **Step 2: Rodar `node testes/gabinetes.mjs`.** Esperado: FALHA nos testes novos.
- [ ] **Step 3: Implementar em `limpaGab`** os campos acima, usando o helper `num` já existente. `export` em `SEMENTE`. Em `conferirGab`, acrescentar o aviso quando `g.aconf`.
- [ ] **Step 4: Rodar `node testes/gabinetes.mjs`.** Esperado: tudo certo, incluindo os 16 de fábrica ainda no arquivo.

### Task 2: Lista nativa ampliada

**Files:**
- Create: `src/modules/gab-nativos.js`
- Test: `testes/gabinetes.mjs`

**Interfaces:**
- Consumes: `SEMENTE`, `limpaGab`, `GABINETES` de `gabinetes.js`.
- Produces: `export const CATALOGO` (8 gabinetes novos), `export function nativos(): Gab[]` (SEMENTE + CATALOGO, cada um com `id` estável) e `export function usarNativo(idNativo: string, novoId: () => string): Gab | null`. Devolve o gabinete a salvar (id novo, `origem: idNativo`) ou `null` se já existir um com esse `origem` ou, para os de fábrica, se o mesmo id já estiver em `GAB`.
- Os 8 do CATALOGO (id `"n-" + pitch + "-" + rx + "x" + ry`), todos com `aconf: true`, `pw: 0`, `pb: 0`, `tensao: 220` e `fonte: "Catálogo RCG do acervo do usuário"`:
  - P2.9 168×168 → 487×487 mm
  - P4.8 120×120 → 576×576
  - P5 84×168 → 420×840
  - P5.33 108×108 → 576×576
  - P6.25 80×160 → 500×1000
  - P6.67 96×96 → 640×640
  - P6.67 288×144 → 1921×960
  - P10.42 48×96 → 500×1000
- Fora da lista: P10 e P16 (Linsn, só módulos, sem px de gabinete).

- [ ] **Step 1: Escrever os testes que falham.**
  - `nativos().length === 24`, com ids únicos.
  - Todo item do CATALOGO passa em `conferirGab` sem motivo de recusa, e `pitchMm` bate com o pitch nominal (±0,01 para os que dividem exato; P2.9 → 2,9).
  - `usarNativo("n-P4.8-120x120", ids)` devolve um gabinete com `origem` igual ao id do nativo e `aconf` true. Depois de salvar com `salvarGab`, a segunda chamada devolve `null`.
  - `usarNativo("6", ids)` (fábrica, já em `GAB`) devolve `null`.
- [ ] **Step 2: Rodar o teste.** Esperado: FALHA (módulo inexistente).
- [ ] **Step 3: Implementar `gab-nativos.js`.** `mw = Math.round(rx * pitch) / 1000`, o mesmo para `mh`.
- [ ] **Step 4: Rodar `node testes/gabinetes.mjs`.** Esperado: tudo certo.

### Task 3: Leitor de RCFG (só px)

**Files:**
- Create: `src/modules/gab-rcfg.js`
- Create: `testes/gab-rcfg.mjs`
- Modify: `package.json` (acrescentar `&& node testes/gab-rcfg.mjs` ao script `testar`)

**Interfaces:**
- Produces: `export function lerRcfg(texto: string): { erro: string, rx?: number, ry?: number, scan?: string, brilho?: number }`. Usa regex em `<Width>`, `<Height>` (os do nível raiz de `ScanBoardProperty`), `<ScanType>Scan_N</ScanType>` (vira `"1/N"`) e `<Brightness>`. Sem XML e sem `ScanBoardProperty`, devolve `erro`. O arquivo não é guardado.
- Entrada de teste: um trecho mínimo com `<ScanBoardProperty><Brightness>255</Brightness><ScanType>Scan_7</ScanType><Width>84</Width><Height>84</Height></ScanBoardProperty>`.

- [ ] **Step 1: Escrever os testes que falham.**
  - O trecho mínimo dá `{erro:"", rx:84, ry:84, scan:"1/7", brilho:255}`.
  - `Brightness` 51 dá `brilho: 51` (o chamador avisa quando é menor que 100).
  - Texto "abc" dá `erro` não vazio.
  - Um ZIP (começa com `PK`) dá `erro` que contém "descompacte".
  - XML sem `Width` dá `erro` não vazio.
- [ ] **Step 2: Rodar `node testes/gab-rcfg.mjs`.** Esperado: FALHA.
- [ ] **Step 3: Implementar `lerRcfg`.**
- [ ] **Step 4: Rodar `node testes/gab-rcfg.mjs`.** Esperado: tudo certo.

### Task 4: Aviso de "a confirmar" na checagem do pré-show

**Files:**
- Modify: `src/modules/caderno.js` (`dadosChecagem`: `d.gabsAConfirmar = nomes únicos dos gabinetes com aconf usados nos tiles`)
- Modify: `src/modules/checagem.js` (alerta novo)
- Test: `testes/checagem.mjs`

**Interfaces:**
- Consumes: `cabDe(t)` e `tiles` (como em `gab-ui.js`), `d.gabsAConfirmar: string[]`.
- Produces: alerta, no mesmo padrão do alerta `fasesTotal`: "Gabinete(s) com dados a confirmar: <nomes>. Confira potência, FP e tamanho no datasheet." Só aparece se a lista não estiver vazia.

- [ ] **Step 1: Escrever o teste que falha.** Em `testes/checagem.mjs`, `d.gabsAConfirmar = ["P4.8 120×120"]` gera um alerta com o nome. Lista vazia ou ausente não gera nada.
- [ ] **Step 2: Rodar `node testes/checagem.mjs`.** Esperado: FALHA.
- [ ] **Step 3: Implementar** os dois pontos, seguindo o padrão do `fasesTotal`.
- [ ] **Step 4: Rodar `node testes/checagem.mjs`.** Esperado: tudo certo.

### Task 5: A aba Gabinetes (vista, lista, ficha, lotes, nativos, RCFG)

**Files:**
- Modify: `index.html` (botão `#tab-g` depois de Caderno, sem número; `<section class="view" id="view-g">` no lugar do `#gab-modal`, que sai)
- Modify: `src/modules/abas.js` (`TABS` ganha `"g"`; o botão `#gab-top` e o `#gab-open` chamam `showTab("g")`)
- Modify: `src/modules/gab-ui.js` (reescrever `abrirGabinetes`, `lista`, `editar`, `salvar`, `init` para a vista; manter exportar, importar JSON, limpar e restaurar)
- Modify: `src/styles/*.css` (duas colunas: lista com largura fixa, ficha ao lado)
- Verificação: no navegador (`npm run dev`, preview), o node não cobre isto.

**Interfaces:**
- Consumes: `nativos()`, `usarNativo()` (Task 2), `lerRcfg()` (Task 3), `limpaGab` (Task 1), `abrirGabinetes(vindoDoAdd: boolean): void` (mantém a assinatura; `a-gabs` continua chamando com `true`).
- Produces: a vista `#view-g`.
  - Lista em dois grupos, "Meus gabinetes" e "Nativos", com busca e filtro por pitch. Cada linha mostra nome, pitch, px, mm e ano.
  - A ficha mostra os campos atuais mais Tensão (V) e Ano. Há também a lista de lotes: linhas de nome, ano e obs, com "+ Lote" e remover.
  - "Usar este" nos nativos chama `usarNativo` + `salvarGab` e seleciona o novo.
  - "Importar RCFG…" aceita `.rcfg`/`.xml`, preenche px na ficha nova e mostra no relatório o scan lido. Avisa se `brilho` for menor que 100: "este arquivo traz brilho gravado baixo (N de 255)".
  - Salvar pela ficha grava sem `aconf`, e isso confirma os dados.
  - Com `vindoDoAdd`, ao salvar volta à aba anterior (`curTab`) com o gabinete já selecionado por `preencherCabs(s.id)`.

- [ ] **Step 1: Montar o HTML e o CSS da vista.** Reaproveitar as classes `glist`, `grow`, `fld`, `two`, `acts`, `btn`, `gab-rel`. Remover `#gab-modal` e o listener de Escape dele.
- [ ] **Step 2: Reescrever `gab-ui.js`.** `lista()` agrupa e filtra. `editar()` preenche tensão, ano e lotes. `lerForm()` lê os lotes (linhas de nome, ano e obs) e `salvar()` mantém a conferência com `conferirGab` e a regra `commitAndReload` quando o gabinete está em uso.
- [ ] **Step 3: Ligar em `abas.js`** e abrir a aba dos pontos de entrada existentes (`#gab-top`, `#gab-open`, `#a-gabs`).
- [ ] **Step 4: Verificar no navegador** (preview, ~1280×800):
  - A aba abre, a lista tem os dois grupos e a busca por "P6.67" mostra os dois nativos.
  - "Usar este" cria um item em Meus e a segunda tentativa não duplica (botão desativado).
  - Salvar um gabinete com tensão 220, ano e 2 lotes persiste depois de recarregar.
  - Exportar e importar o JSON mantém os lotes.
  - Importar um `.rcfg` preenche px; um `.rcfgx` mostra a mensagem de descompactar.
  - A rota `#a-gabs` (a partir de Novo painel) volta ao Palco com o gabinete selecionado.
  - Sem erros no console.
- [ ] **Step 5: Rodar `npm run testar` e `npm run build`.** Esperado: 24 suítes sem "FALHOU" e build OK.

### Task 6: STATUS

**Files:**
- Modify: `STATUS.md`

- [ ] **Step 1: Registrar** a aba Gabinetes (campos novos, 8 nativos novos, leitor de RCFG só de px, o que ficou de fora: `.rcfgx`, Linsn, arquivo do RCFG não guardado) e que Processadores é o próximo, no mesmo molde.

## Autorrevisão

- Spec coberto: aba própria (T5), tensão, ano e lotes (T1), lista nativa (T2), "Usar este" (T2/T5), importar RCFG (T3/T5), `aconf` e aviso (T1/T4).
- Desvios do spec, para o usuário conferir: o RCFG preenche só os px (o scan aparece no relatório, não é guardado) e o arquivo RCFG não é anexado ao lote (40 KB de XML por lote estouraria o localStorage). `.rcfgx` fica fora (ZIP). Linsn fica fora (binário).
- Tipos: `limpaGab`, `usarNativo`, `lerRcfg` e `d.gabsAConfirmar` têm o mesmo nome em todas as tarefas.
