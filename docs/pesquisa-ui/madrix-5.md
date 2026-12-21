# Pesquisa de UI: MADRIX 5

## Resumo
1. O MADRIX 5 separa o "tocar" (janela principal: decks, previews, storages) da "configurar" (menu Preferences, janelas próprias).
2. O Patch Editor (F3) é uma janela separada: lista de fixtures à esquerda, mapa gráfico no centro, painel contextual à direita.
3. O mapa tem três visões da mesma coisa: Voxel Map (posição), DVI Map e DMX Map (universos de 512 canais).
4. Há proteções no editor: sem sobreposição, travar fixture, mensagens de erro embaixo, Undo de 500 passos, "Restaurar layout padrão".
5. Não confirmei: busca global, layouts de janela salvos, janelas acopláveis no app principal nem um "Device Manager" (não achei na documentação).

## Mapa da navegação
- Janela principal: menu, modos Programmer/Operator, previews (Deck A, Deck B, Output), crossfader, masters, storages (grade de places), cue list.
- Menu File: New/Open/Merge Patch, carregar/salvar Setup, configurações de dispositivos DMX/DVI.
- Menu Preferences: Patch Editor (F3), Options (inclui User Interface), saídas Art-Net e DMX512.
- Manual em 14 seções: Introdução, Primeiros Passos, GUI, Uso (Patching), Options, Output, Input, Efeitos, Automação, Extras, Hardware, Troubleshooting.
- Zoom da interface (Ctrl +/-/0), tela cheia e janela Touch Screen.

## Fluxo típico (fonte: página do Patch Editor)
1. Abrir o Patch Editor.
2. Limpar ou criar um patch novo.
3. Adicionar fixtures (Ins). Definir posição X/Y/Z, rotação, universo e canal DMX; editar vários de uma vez com campo Offset.
4. Definir a matriz (tamanho X/Y/Z, profundidade de cor). Existem atalhos "Match Voxel Map Area" e "Match Color Depth".
5. Fechar e salvar o Setup (o patch vai dentro). A saída (Art-Net/DMX) é configurada em Output.
- Endereçamento automático opcional: "Automatically Address New DMX Fixtures" dá o próximo endereço livre às cópias.

## Achados por aba do Led Map
1. **Projeto**: o MADRIX tem um arquivo Setup único que contém o patch, e o Patch é um arquivo à parte (um por vez). Vale deixar claro o que é "projeto" e o que é "biblioteca". Preferências locais ficam fora do arquivo (a página de User Interface diz que não vão no Setup). Boa regra para o Led Map separar preferências de usuário e dados do projeto.
2. **Palco**: o Patch Editor é o equivalente mais próximo. Aproveitar: seleção por marquee com Shift/Ctrl, Ctrl-arrastar para copiar, Alt para travar eixo, setas para empurrar, girar bloco, grupos de fixtures, travar item, snap à grade, opção "permitir sobreposição".
3. **Sinal**: o MADRIX usa uma lista à esquerda com o mapa DMX por universo (512 canais por universo, 16 por linha). Aproveitar: lista hierárquica (saída > itens) sincronizada com a visão gráfica, e o mesmo conjunto exibido em visões alternativas (posição vs endereço) em vez de abas diferentes. A numeração automática do próximo endereço livre corresponde ao Distribuir.
4. **Energia**: não achei equivalente (o MADRIX não planeja energia). Só vale o contador de totais no "Patch Properties" (fixtures e canais) como resumo fixo de totais.
5. **Entrega**: não achei equivalente de relatório/PDF nas páginas lidas. Não posso afirmar nada.

## Padrões a copiar
- Painel direito contextual: muda conforme a seleção e, sem seleção, mostra totais do projeto.
- Lista + gráfico + propriedades no mesmo editor, em três colunas redimensionáveis.
- Seções ocultáveis arrastando até a borda, com "Restaurar layout padrão" sempre à mão.
- Edição em lote com Offset.
- Mensagens de erro em caixa fixa no pé da área de trabalho.
- Atalho de teclado para abrir o editor (F3) e Undo profundo.
- Grade de storages configurável (1 a 8) para se adaptar ao uso.

## Padrões a evitar
- Configuração obrigatória espalhada: "montar o patch é requisito" e fica escondido no menu Preferences, longe de quem abre o app.
- Vários arquivos (Setup, Patch, Storage, Group Control) que o usuário precisa entender.
- Preferências fora do arquivo do projeto: ao trocar de PC o usuário perde o ajuste sem saber.
- Tela principal densa (decks A/B, crossfader, masters): boa para operador, ruim para quem só quer planejar.

## Limites desta pesquisa
Li só a documentação pública (5 páginas e o sumário). Não vi a interface em uso, nem vídeos. Não confirmei janelas acopláveis, layouts salvos do app principal, busca e um Device Manager. A página de GUI não os descreve.

## Fontes
- https://help.madrix.com/m5/html/madrix/hidd_preferences_patch.html
- https://help.madrix.com/m5/html/madrix/hidd_user_interface_link.html
- https://help.madrix.com/m5/html/madrix/hidd_optionspage_user.html
- https://help.madrix.com/m5/html/madrix/hmcontent.html
- https://help.madrix.com/m5/pdf/User_Manual_MADRIX_5.pdf (listado nos resultados, não lido)
