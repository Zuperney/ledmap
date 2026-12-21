# Análise de UX do Cabeamento (20/12/2026)

Método: três análises independentes, cruzadas.
- **Uso real:** 7 tarefas no app, a 1280×800 e 1024×700, painel 4×3 m (48 gabinetes).
- **Revisão de código e acessibilidade:** heurísticas de Nielsen, WCAG 2.2 AA, risco de regressão.
- **Concorrentes:** só fontes públicas. Só o LED Pixel Mapper tem material de UI de cabeamento. NovaLCT/SmartLCT, Colorlight, Brompton e LEDBRAIN deram dados parciais. Linsn, Absen, ROE, disguise, Pixera e outros: nada encontrado.

Severidade: escala de Nielsen, 0 a 4. "Confirmado" = visto nas duas análises (uso e código) ou conferido por mim.

## 1. Problemas, por prioridade

### Crítico e alto

| # | Problema | Fonte | Sev. |
|---|---|---|---|
| 1 | **Porta estourada não aparece no canvas.** Com 10 bits e 120 Hz, a Porta 3 chegou a 300%; só o rodapé e um cartão com rolagem horizontal avisam. Nada fica vermelho no desenho e nada oferece recabear. O Pixel Mapper lista, antes de aplicar, as portas que estourariam, o excesso e quantos gabinetes tirar. | uso, concorrente | 4 |
| 2 | **Recabear automático apaga rotas feitas à mão sem confirmar.** O botão Cabear pede dois cliques; o clique num ícone com "Aplicar ao escolher" faz o mesmo sem perguntar. Só portas travadas sobrevivem, e a trava está escondida no menu ⋯. Ctrl+Z funciona (confirmado), mas nenhuma mensagem avisa. | código, uso | 3 |
| 3 | **Confirmação de 3,5 s sem contagem.** Cabear, Limpar tudo, Limpar rota e Excluir porta voltam sozinhos; o agente de uso perdeu um confirmar por isso. O texto "Confirmar: substitui as rotas" alarga o botão e desloca Traçar/Ordem/Overclock. O botão armado tem contraste ≈ 2,6:1 (mínimo 4,5:1). | código, uso | 3 |
| 4 | **Mensagens de sucesso em vermelho** (`.msg` usa `--bad`, confirmado em base.css:152). Não somem sozinhas e deslocam o painel ~28 px. | uso, conferido | 3 |
| 5 | **Textos mandam "clicar em Distribuir"**, botão que agora se chama Cabear (sinal-ui.js:39, :45, :54, confirmado). "Comparar estratégias" escolhe uma estratégia sem aplicar, ao contrário dos cartões. | código | 3 |
| 6 | **Ícones de tipo e de ordem parecem iguais** e o vocabulário conflita: "serpentina vertical", "sobe e desce" e "zigzag" para a mesma ideia. O toggle "Ordem" do topo usa a mesma palavra com outro sentido. | código, uso | 3 |
| 7 | **Descrição dos ícones só ao passar o mouse**; `aria-live` repete o texto a cada passada. Para teclado só resta o `aria-label` longo. | código | 3 |
| 8 | **Teclado:** grupos de ícones e abas internas sem navegação por setas (16 paradas de Tab só nos ícones). | código | 3 |
| 9 | **Cartões de porta em carrossel horizontal.** A Porta 2 aparece cortada, o texto quebra em 4 linhas, e achar uma porta estourada exige rolar de lado. Com 10+ portas piora. | uso, código | 3 |
| 10 | **Ligar um processador leva 3 telas** (Processadores → modo Screen → criar Screen → atribuir → voltar). "Screen" e "load-in" sem explicação. | uso | 3 |

### Médio

| # | Problema | Fonte |
|---|---|---|
| 11 | Cabear pede confirmação mesmo sem rota nenhuma para substituir. | uso |
| 12 | Rótulos "Porta N" gigantes cobrem o número dos gabinetes e são cortados na borda. | uso |
| 13 | Detalhe da porta selecionada fica abaixo da lista (com 30 portas, é preciso rolar para renomear ou travar). "Limpar tudo" fica ao lado de "+ Nova porta". | código, uso |
| 14 | Menu ⋯ sem `aria-haspopup`/`aria-expanded`/Escape; "Juntar com [select]" + "Juntar" são dois controles para uma ação; "Travar porta" mistura `aria-pressed` com texto que muda. | código |
| 15 | Bordas dos controles com ≈ 1,3:1 (mínimo 3:1); descrições de 9–10 px. | código |
| 16 | Início e fim do cabo só se distinguem pela cor e não há legenda. | código |
| 17 | Alvos menores que 24 px (Cabear/Traçar 52×23, zoom 22×19, abas internas, presets). | código, uso |
| 18 | Traçar e Ordem são toggles com cara de botão de ação; Overclock sem explicação. | uso, código |
| 19 | Aba Distribuir longa: as abas e o Exportar saem da tela ao rolar; Exportar quebra de linha. | uso |
| 20 | Salto e escopo não disparam o recabear, mas a legenda não diz quais campos disparam. Mudar bits/Hz não recabeia nem pergunta. | código, uso |
| 21 | Estado vazio sem instrução: nenhuma frase diz "clique nos gabinetes do desenho para ligar". | código |

### Baixo

- Numeração das portas fica com buracos (1, 3, 4) depois de travar e recabear, e o campo Nome mostra vazio enquanto o cartão mostra "Porta 1" (uso).
- Exportações se chamam sempre `cabeamento.png`/`.csv`, sem projeto nem palco (uso).
- A 1024×700 o canvas fica cortado até clicar em Enquadrar; "px por porta (60 Hz)" é truncado (uso, código).
- Foco visível sem o estilo do resto do app em `.ktab`, `.kest`, `.ktp` (código).
- Dívida técnica: `aplicarSeVivo` decide pelo texto "Vazia" no DOM; selects escondidos como fonte de valor; o painel refaz selects e a lista de Screens a cada desenho; textos longos fixos no HTML (código).

## 2. O que funciona bem

- Cabear respeita portas travadas e explica ("1 porta travada ficou como estava").
- "Aplicar ao escolher" atualiza na hora, e Ctrl+Z desfaz (toast "Desfeito").
- Cartões e ícones têm `role="radio"`, `aria-checked` e rótulos; o conjunto de 8 topologias é o mesmo do Pixel Mapper, o que indica caminho alinhado ao mercado.
- O limite de px por porta é calculado e explicado; o painel Sinal mostra a capacidade por bits e Hz.
- Exportar CSV/PNG funciona; o app é usável a 1024×700.

## 3. Padrões de mercado que valem adotar

Fonte: Pixel Mapper, https://event-people-inc.github.io/LED-Pixel-Mapper-Public/manual.html (fato lido na fonte); Brompton, https://dl.bromptontech.com/tessera/docs/processor_capacity/?filter=all.

1. Prévia de impacto antes de aplicar mudança de bits, fps ou processador, com Cancelar.
2. Barra de carga por porta e total por processador, em âmbar e depois vermelho; roteamento bloqueado no limite, com mensagem que nomeia o limite.
3. Início, fim e direção visíveis no canvas, mais "Inverter cadeia".
4. Mover a cadeia inteira para outra porta; remover gabinete da cadeia por clique.
5. Ctrl+Z que desfaz ações compostas num passo só.
6. Seleção de várias portas para recolorir, travar e juntar.
7. Mapa de fluxo em estilos escuro/claro/esquemático, com marca de Vista Frontal/Traseira, backup em vermelho e PDF de redundância.
8. Contagem de carga "só gabinetes físicos" versus "retângulo envolvente" (o VX Pro tem essa opção).

Não copiar: clicar gabinete a gabinete como método principal (NovaLCT), mensagens vagas ("confira o cabeamento"), cor por processador misturada com cor por porta.

## 4. Plano de correção sugerido

**Onda 1: baixo esforço, alto impacto**
- Corrigir os 3 textos "Distribuir" (#5).
- Mensagens de sucesso neutras e que somem; erro em vermelho; reservar a linha para não deslocar o layout (#4).
- Confirmação: sem confirmar quando não há rota; texto curto "Confirmar?", largura fixa, 6 s, contraste correto (#3, #11).
- Auto-recabear: mensagem com "Ctrl+Z desfaz" e botão Desfazer; não recabear sobre rotas manuais sem aviso (#2).
- Rótulos de grupo "1. Dentro do cabo" e "2. Ordem das portas", um vocabulário só ("serpentina"), e renomear o toggle de topo para "Nº dos gabinetes" (#6).

**Onda 2: acessibilidade e densidade**
- Descrição dos ícones também no foco; tirar `aria-live`; setas e `tabindex` rotativo nos grupos e nas abas (#7, #8).
- Bordas ≥ 3:1, alvos ≥ 24 px, legenda de início/fim, foco visível (#15–#17).
- Detalhe da porta fixo no topo; lista vertical de portas em vez de carrossel; "Limpar tudo" para fora da linha principal (#9, #13).

**Onda 3: valor novo, esforço médio**
- Porta estourada em vermelho no canvas, com selo de porcentagem e "Recabear para caber" (#1).
- Prévia de impacto ao mudar bits/Hz/processador.
- Atalho "Ligar processador" dentro do Sinal (#10).
- Mover cadeia para outra porta; inverter cadeia; barra de carga por processador.

## 5. Limites desta análise

- O Pixel Mapper é uma ferramenta de terceiros; não verifiquei maturidade nem base de usuários. A comparação com NovaLCT, Colorlight e LEDBRAIN é parcial (manuais em PDF não foram lidos).
- O walkthrough não executou Limpar rota, Juntar e Excluir porta, nem "Cabear sem gabinetes".
- Contrastes foram calculados por leitura de tokens, não medidos em tela.
- Nenhum teste automatizado cobre a UI do Cabeamento; as correções precisam de checagem manual de teclado e de Ctrl+Z.
