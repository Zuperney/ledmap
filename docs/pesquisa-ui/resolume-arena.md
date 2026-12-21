# Pesquisa de UI: Resolume Arena (Advanced Output)

## Resumo
1. O Arena separa o que e configuracao (Preferences, Advanced Output) do que e uso ao vivo (janela principal com composicao, camadas e clips).
2. O Advanced Output e uma janela propria, aberta por Output > Advanced, com lista de Screens a esquerda e dois "palcos": Input Selection e Output Transformation.
3. Cada Screen = uma saida fisica ou virtual; cada Screen tem Slices (recortes da composicao). O mapeamento de entrada (de onde le) e o de saida (onde cai) sao telas separadas.
4. A configuracao e salva como preset fora do projeto (.xml), reutilizavel entre composicoes e computadores; recomenda-se configurar uma vez e fechar a janela.
5. Pontos fortes: pre-configuracao sem o hardware (screen virtual), campos numericos com matematica ("/3"), Match Output Shape. Fraqueza: dois palcos espelhados exigem ir e voltar.

## Mapa da navegacao
- Janela principal: composicao, camadas, clips (uso diario).
- Preferences (janela separada, abas): General, Audio, Video, MIDI, OSC, DMX, Recording, Clip Rendering, Defaults, Feedback, Webserver, Registration. Nenhuma dessas abas e de mapeamento.
- Output > Advanced (janela separada, so Avenue/Arena):
  - Esquerda: lista de Screens (renomear por duplo clique, botao +, ativar/desativar, dobrar para esconder slices).
  - Preset no topo esquerdo (salvar/escolher setup, "Reveal in Explorer").
  - Aba/palco Input Selection: preview da composicao + slices; campos numericos a direita.
  - Aba/palco Output Transformation (so Arena): Transform, Edit Points (warp), Mask; cor por slice.
  - Por screen: device, opacidade, brilho, contraste, RGB, delay 0-100 ms.

## Fluxo tipico para uma tela LED
1. Output > Advanced; criar um Screen virtual com a resolucao que o processador espera.
2. Em Output Transformation, criar slices que reproduzem o layout de portas do processador (guia do fabricante).
3. Em Input Selection, selecionar todos os slices e usar Match Output Shape; arranjar espelhando o palco e escalar para preencher a composicao.
4. No local, atribuir o device real ao Screen (botao direito); ajustar cor/delay.
5. Fechar a janela e usar o preset.

## Achados por aba do Led Map
1. **Projeto**: o Arena guarda a configuracao de saida como preset independente da composicao. Aproveitar: separar "dados do evento" de "configuracao reutilizavel" (bibliotecas de gabinete/processador como presets compartilhaveis, com abrir pasta).
2. **Palco**: equivale ao Input Selection (desenhar slices sobre o canvas). Aproveitar: campos numericos com expressoes, snapping com Ctrl para desligar, setas = 1 px e Shift+seta = 10, multisselecao com caixa delimitadora, lista de screens lateral com dobrar/ativar.
3. **Sinal**: equivale ao Output Transformation + device por screen. Aproveitar: tratar "o que o processador espera" como uma visao propria, e o botao Match Output Shape (ligar a posicao no palco ao layout da porta com um clique). Um screen = uma saida; atribuir uma saida ja usada libera a anterior (regra simples, sem erro).
4. **Energia**: sem equivalente no Arena. O mais proximo e o ajuste de brilho por screen/slice; nada de potência ou circuitos.
5. **Entrega**: sem equivalente de relatorio. O que existe e o preset .xml exportavel e a opcao de copiar entre Mac/PC; aproveitar a ideia de exportar a configuracao como arquivo unico.

## Padroes a copiar
- Configuracao "uma vez e fecha" em janela propria; uso diario fora dela.
- Pre-configurar sem hardware (screen virtual) e trocar para o real depois.
- Match Output Shape: sincronizar duas visoes com uma acao.
- Campos numericos paralelos ao arrastar, com expressoes.
- Painel esquerdo de itens (screens) com renomear, ativar, dobrar.
- Presets exportaveis independentes do projeto.

## Padroes a evitar
- Duas visoes espelhadas (Input e Output) obrigam o usuario a alternar; o proprio manual precisa explicar a diferenca com a analogia da "fatia de pizza".
- Muitos recursos so em edicao paga (mascaras, polygon slices, Output Transformation): causa confusao sobre o que esta disponivel.
- Preferences com 12 abas sem agrupamento por tarefa.
- Virtual screens custam desempenho e criam encadeamentos dificeis de seguir (o manual diz "usar com cautela").

## O que NAO consegui confirmar
- Layout visual exato (nao vi screenshots nem video; so texto de paginas publicas, resumido por modelo de leitura).
- Atalhos do Output Transformation e o conteudo do artigo "Working with LED screens".
- Se ha ferramenta especifica de layout por porta de processador: o manual so cita que se reproduz o layout manualmente com slices.
- Detalhes da versao atual; parte do texto de Screens e da v6.

## Fontes
- https://resolume.com/support/en/advanced_output
- https://resolume.com/article/21
- https://resolume.com/article/50
- https://resolume.com/article/32
- https://resolume.com/support/en/screens
- https://resolume.com/support/en/output-transformation
- https://resolume.com/support/en/preferences
