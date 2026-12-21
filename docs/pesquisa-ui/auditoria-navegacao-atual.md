# Auditoria da navegação atual do Led Map

Método: app em 1280x800 e 1024x768, primeiro com localStorage vazio, depois com um painel 8x4 m (Absen PL3.9 Pro, 128 gabinetes) já cabeado. Percorri as abas de 1 a 5, as janelas de Gabinetes e Processadores e o Ctrl+K. Nada do código foi alterado.

## Diagnóstico geral: por que a navegação é difícil

1. As 5 abas descrevem o fluxo, mas nada leva o usuário de uma para a próxima. Não há botão "Próximo passo", e os estados vazios dizem "adicione painéis no Palco" sem oferecer o botão.
2. O mesmo conceito vive em lugares diferentes: Exportar (4 lugares), biblioteca (3 lugares), Screen (3 lugares), medida do painel (2 lugares), + Painel (3 lugares).
3. Tarefas de configuração do projeto (bits/Hz, genlock, voltagem, brilho) ficam escondidas em abas laterais de cada etapa, e não em um lugar de "premissas".
4. Há menus dentro de menus: aba, modo, aba lateral e, às vezes, um segundo seletor (Montagem/Composição), em até 4 níveis.
5. A ação principal de cada etapa (Cabear, Exportar, Adicionar painel) tem destaque desigual.

## Aba a aba

### 1 Projeto
(a) Aqui preencho nome, cliente e local. O app não diz o que vem depois, e o app nem abre aqui: abre em Palco.
(b) Cerca de 15 controles. Os que competem são a biblioteca, Exportar/Importar projeto e Novo/Duplicar/Excluir.
(c) Não há ação principal. A página é só formulário e quatro números.
(e) A biblioteca de gabinetes e processadores está abaixo da dobra e se parece com uma configuração.
(g) Vazio: tudo em 0, sem orientação.
(h) Nada se perde.

### 2 Palco
(a) Desenho os painéis. O que vem depois não é indicado.
(b) Mais de 70 controles visíveis (com um painel selecionado). Competem: 9 ferramentas com letras, 6 ícones de vista sem texto (colunas da direita), a barra do 3D (Frente, 3/4, Topo, Foto) e a barra superior de passo/ímã/restaurar/?/Exportar.
(c) A ação principal é boa: o botão central "+ Adicionar o primeiro painel" no vazio. Com painéis, existem dois botões de novo painel quase iguais (P e N).
(d) Cliques: criar painel 3, mudar tamanho 2 (campos no cartão), trocar gabinete 3 (selecionar, Editar, lista), desfazer 1 (seta no topo, visível em todas as abas).
(e) O botão que liga os cabos de sinal no Palco (ícone de curva) só tem dica. Frente/3/4/Topo aparecem duas vezes, nos ícones e na barra do 3D.
(f) Exportar aqui tem 5 itens, que se repetem em Entrega.
(h) Seleção e zoom (200%) permaneceram ao voltar. Bom.
Em 1024: o texto de dica e a barra de estado ficam truncados ("Frente (chão · olhando do p…").

### 3 Sinal (3 modos x 3 abas laterais)
(a) Cada modo faz uma coisa diferente: Screen é o mapa de pixels e a atribuição de screens, Cabeamento é a distribuição de portas, Composição é entrada/saída para o processador. Nenhum diz isso.
(b) Screen: cerca de 20 controles. Cabeamento: cerca de 15 mais a lateral, que rola 1025 px e tem 3 abas (Portas, Sinal, Distribuir). Composição: 2 seletores mais o seletor interno Montagem/Composição.
(c) Cabear fica no topo à esquerda, mas as opções que ele usa (estratégia, tipo, ordem) estão na aba lateral Distribuir, do outro lado da tela. A aba "Distribuir" não diz "cabeamento". O resultado ("4 portas criadas para 128 gabinetes") aparece numa linha cinza pequena.
(d) Cliques: ligar cabeamento 2 (Sinal, Cabeamento); cabear automático 1 depois do modo; trocar processador 4 (modo, aba Sinal, "Ligar processador…", escolher); desfazer 1.
(e) Processador, bits/Hz, genlock e "palco com programação de VJ" ficam no fundo da aba Sinal. A lateral tem três botões parecidos: "Ligar processador…", "Processadores e entradas…" e "Hub do fluxo…".
(f) "Composição" é o nome de um modo e também de um seletor dentro dele. Montagem=entrada e Composição=saída, com texto diferente do resto do app. O texto de Screen manda "atribuir na coluna Screen da tabela", e a tabela está recolhida em "Painéis".
(g) Vazio: "Nenhuma screen ainda" sem que o app mostre que sem screen não há processador.
(h) Em Cabeamento a aba lateral volta em branco (nenhuma aba selecionada) até que se clique numa delas. O modo escolhido é lembrado (voltei direto à Composição), mas quem retorna não sabe onde está. O botão do modo ativo tem texto escuro sobre azul escuro quando é o último clicado.

### 4 Energia
(a) Aqui só leio: o cálculo é automático, o que é ótimo. Falta dizer que é automático.
(b) Cerca de 10 controles. 3 abas laterais (Resumo, Cabos, Premissas).
(c) Não há ação, só leitura e o selo "Tudo certo".
(d) Ver consumo: 0 cliques (faixa no topo) e 1 para o detalhe (Resumo).
(e) A tensão (220 V trifásico) e o brilho estão em Premissas, que é onde se muda a premissa mais importante.
(f) "Exportar cabos de energia (CSV)" aparece aqui e em Entrega.
(g) Vazio: "Adicione painéis para calcular a energia" sem botão. Na primeira visita o painel lateral veio em branco, sem aba selecionada.

### 5 Entrega
(a) Reviso o relatório e exporto. É o fim, e o app não confirma a conclusão.
(b) Poucos controles no modo Relatório (Relatório/Editar, Exportar), mas a página é longa. No modo "Editar e montar PDF" são 83 controles em 4100 px, e Equipe, Cenários e Programação ficam no fim da rolagem.
(c) Exportar é o botão principal, no canto direito, com os grupos Documento/Listas/Imagens/Outros. É o melhor menu do app.
(d) PDF: 2 cliques (Exportar, Caderno em PDF), que abre a impressão do navegador. CSV: 2 cliques.
(e) A "Checagem pré-show" só aparece aqui, no fim. Os problemas só são vistos quando já se acabou.
(g) Vazio: "Adicione painéis no Palco…" sem link.
(h) Nada se perde, mas "Editar e montar PDF" não lembra o modo.

### Janelas de biblioteca (Gabinetes e Processadores)
Não são janelas: abrem como tela cheia sob o realce de Projeto, mesmo quando o clique veio da engrenagem em Entrega. Não há botão Voltar, e Esc não fecha. "Fechar ficha" só fecha o formulário. A lista de Gabinetes se chama "Meus gabinetes (16)" mas o texto fala de "nativos". Processadores tem uma lista com 3 linhas visíveis e muito espaço vazio abaixo. A barra "Painéis" aparece sem sentido nessas telas.

### Ctrl+K
Funciona e é rápido, com 21 comandos, mas só é anunciado dentro da engrenagem. Faltam: novo painel, trocar gabinete/processador, abas Sinal/Distribuir, Premissas de energia, CSV de portas. A caixa de busca é estreita e o texto de ajuda é cortado.

## Tabela de problemas

| Aba | Problema | Gravidade | Correção |
|---|---|---|---|
| Geral | Sem botão "Próximo passo"; nada liga as etapas | Atrapalha | Rodapé fixo "Próximo: Palco → Sinal…" |
| Geral | App abre em Palco, não em Projeto | Detalhe | Abrir na última aba usada, com Projeto no 1º acesso |
| Geral | Exportar em 4 abas | Atrapalha | Manter só em Entrega e um atalho no Ctrl+K |
| Geral | Biblioteca em 3 lugares | Atrapalha | Deixar só Projeto e Ctrl+K |
| Projeto | Sem ação nem orientação | Atrapalha | Botão "Começar: adicionar painel" |
| Projeto/Bibl. | Sem Voltar; Esc não fecha | Bloqueia | Botão "← Voltar" que lembra a aba de origem |
| Projeto/Bibl. | Lista de processadores com 3 linhas | Detalhe | Usar a altura toda da tela |
| Palco | 70+ controles e ícones de vista sem texto | Atrapalha | Agrupar vistas num único seletor com texto |
| Palco | Dois "novo painel" (P e N) | Detalhe | Unir em um botão |
| Palco | Frente/Topo repetidos no 3D | Detalhe | Remover a barra duplicada |
| Sinal | Cabear longe de Distribuir | Atrapalha | Mover Cabear para dentro de Distribuir |
| Sinal | "Distribuir" não diz cabeamento | Atrapalha | Renomear "Cabear automático" |
| Sinal | Aba lateral em branco ao entrar | Atrapalha | Selecionar a 1ª aba por padrão |
| Sinal | Modo ativo com texto ilegível | Detalhe | Corrigir contraste do estado ativo |
| Sinal | Montagem/Composição dentro de Composição | Atrapalha | Renomear Entrada / Saída |
| Sinal | Processador, genlock e bits/Hz enterrados | Atrapalha | Mover para um bloco "Premissas" |
| Sinal | Screen exige tabela recolhida | Atrapalha | Mostrar o campo Screen no cartão |
| Energia | Painel lateral em branco na 1ª visita | Atrapalha | Abrir Resumo por padrão |
| Energia | Tensão escondida em Premissas | Atrapalha | Mostrar a tensão na faixa superior |
| Energia | Estado vazio sem botão | Detalhe | Botão "Ir ao Palco" |
| Entrega | Checagem só no fim | Atrapalha | Selo de alertas no cabeçalho de todas as abas |
| Entrega | Editores no fim de 4100 px | Atrapalha | Índice fixo ou abas internas |
| Entrega | PDF abre a impressão do navegador | Detalhe | Explicar no menu ou gerar arquivo direto |
| Ctrl+K | Pouco divulgado e incompleto | Detalhe | Dica "Ctrl+K" no cabeçalho e mais comandos |

## Fluxo ideal em 5 etapas

```
1 PROJETO   nome, cliente + premissas (tensão, fps, bits, genlock, VJ)
   |
2 PALCO     painéis e gabinete; 3D; Screens
   |
3 SINAL     processador por Screen -> Cabear -> conferir (Portas)
   |
4 ENERGIA   leitura automática + circuitos (sem premissas escondidas)
   |
5 ENTREGA   Checagem -> escolher folhas -> Exportar (PDF, CSV, PNG, MVR)
```
Barra de estado única, em todas as abas: "2 alertas · pico 27,8 kVA · 4 portas".

## A divisão em 5 abas faz sentido?

Sim, a ordem está certa. Os problemas estão dentro das abas, não na divisão.

- **Sinal é grande demais.** Ele tem 3 modos mais 3 abas laterais mais 2 seletores. Eu o dividiria em duas etapas visíveis: "Screens" (mapa de pixels e processador) e "Cabeamento" (portas). Composição vira uma vista dentro de Screens.
- **Projeto deve absorver as premissas** hoje espalhadas em Sinal e Energia (bits/Hz, voltagem, genlock). Assim cada aba seguinte só mostra resultado.
- **Energia pode virar painel dentro de Entrega** ou uma faixa de leitura em Sinal, pois não tem ação. Mantenha a aba, mas com poucas coisas.
- **Entrega** deve incluir a Checagem como primeira linha e repetir um selo de alertas nas outras abas.
