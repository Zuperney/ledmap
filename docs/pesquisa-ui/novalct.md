# Pesquisa de UI: NovaLCT (NovaStar) e VMP

Base: manual NovaLCT Synchronous Control System V5.3.01 (lido, 125 p.), manual VMP V1.0.B2 (so o sumario), KBs da Daktronics. Nao instalei nem abri o software.

## Resumo
1. O NovaLCT e uma "caixa de ferramentas" por menus (User, Settings, Brightness, Plug-in...), nao um fluxo guiado. A ordem correta existe so no manual.
2. O fluxo nucleo e linear: Sending Card, Receiving Card (cabinet), Screen Connection, Brilho/calibracao. O Led Map ja espelha essa ordem em 2 Palco, 3 Sinal.
3. A conexao de cabinets e uma grade colunas x linhas, com linha de mapeamento por porta de saida: o mesmo modelo mental da aba Sinal.
4. Dor conhecida: Send to HW nao persiste, so Save grava na flash; arquivos errados deixam tela embaralhada.
5. O VMP (software de processador) e mais organizado: Input, Screen/Topologia, Correction, Color, Output, Presets, Maintenance.

## Mapa da navegacao (NovaLCT, confirmado no manual)
Menu superior: User (login "admin" libera funcoes avancadas, modo Demonstration sem hardware), Settings, Brightness, Plug-in (Test Tool, Calculator), Help. Icones na janela principal: Screen Configuration e Calibration (so apos login).
Screen Configuration abre assistente: porta de comunicacao, depois Load Configuration File (.scfg) ou Configure Screen. Abas: **Sending Card**, **Receiving Card**, **Screen Connection**.
Outras areas do manual: Screen Monitoring (iCare), Screen Management (multi-function card, multiple-screen, prestore), Screen Maintenance (firmware, deteccao de erro de LED, Hardware Info).
VMP (so sumario): UI Introduction, Device Management, Input Source, Screen Configuration (Topology, Test Pattern), Screen Correction, Color Processing, Output, Preset Management, Screen Maintenance.

## Fluxo tipico
1. Conectar PC ao sending card e logar.
2. Sending Card: fonte de entrada, resolucao, refresh, profundidade de bit (8 bit recomendado). Set, Refresh, Save.
3. Receiving Card: cabinet (regular/irregular, tamanho em pixels, modulos, data groups), Send to HW, Save to File (.rcfgx).
4. Screen Connection: quantidade de telas, colunas x linhas de receiving cards, porta de saida, capacidade de carga (loading capacity), conexao por arrasto, Blank para telas complexas, Send to HW, Save.
5. Brilho/calibracao: Brightness, coeficientes, Gamma.
6. Atalho: carregar .scfg pronto.

## Vocabulario esperado
Sending card, Receiving card, Cabinet, Module, Output port, Loading capacity, Screen Connection, Standard/Complex screen, Blank, Mapping, Data group, Send to HW, Save, Read from HW, Load/Save to File (.rcfgx, .scfg), Test Tool, Calibration coefficients, Redundancy. No VMP: Tile, Topology, Preset.

## Achados por aba
1. **Projeto**: sem equivalente de "projeto". O mais proximo e o arquivo de sistema (.scfg) mais .rcfgx. Aproveitar: Load/Save de arquivo e backup como acao visivel.
2. **Palco**: equivalente parcial em Screen Connection (grade de cabinets col x linha, Blank para formas complexas, Zoom que revela dados do cabinet so quando ampliado). Limite de 20 telas. Copiar: grade clicavel e "configurar tela padrao antes da complexa".
3. **Sinal**: Screen Connection por porta de saida. Ferramentas citadas: conexao rapida por padrao + arrasto, custom por clique, clique direito cancela, "Apply to Entire Column/Row/Current Port", "Hide Mapping Line", "Reset All", marcar cartao, desfazer passo, limpar porta. Aproveitar quase tudo; Enable Mapping mostra numero do cabinet no painel fisico.
4. **Energia**: nao ha equivalente no NovaLCT. Nao encontrei nada em VMP. Sem referencia.
5. **Entrega**: sem relatorio. Equivalentes: Save to File, Hardware Info, Screen Monitoring/iCare (nuvem). Aproveitar so a ideia de exportar arquivos de configuracao.

## Padroes a copiar
- Assistente de abertura (carregar arquivo OU configurar do zero).
- Ordem sending, cabinet, conexao, brilho.
- Botoes explicitos de "ler do hardware" e "salvar em arquivo".
- Mostrar detalhe do cabinet so com zoom.
- Atalhos em lote por linha, coluna, porta.
- Terminologia exata (tecnico reconhece de imediato).

## Padroes a evitar
- Menus planos sem ordem; a ordem so no manual.
- Send versus Save separados sem aviso: gera perda de config no power cycle.
- Login "admin" escondendo funcoes avancadas.
- Janelas que mudam conforme o hardware ("a pagina varia conforme o cartao").
- Mensagem "No Screen" sem causa clara (manual manda clicar Read from HW).
- Carregar arquivo errado sem validacao (tela embaralhada).

## Nao confirmado
Menus reais do software (nao abri), existencia de "Quick Topo" e "Display Control" (nao achei nos manuais lidos), conteudo do manual V5.5.0 (404) e do VMP alem do sumario, qualquer forum com queixas diretas de usabilidade (so KBs de fabricantes).

## Fontes
- https://www.rentex.com/wp-content/uploads/2018/02/NovaLCT-LED_Synchronous_Control_System_User_Manual_V5.3.01.pdf
- https://cdn.shopify.com/s/files/1/0099/2260/9218/files/VMP_Vision_Management_Platform_User_Manual-V1.0.B2.pdf
- https://daktronics.com/en-us/support/kb/DD3803589
- https://www.daktronics.com/en-us/support/kb/DD3805846
- https://www.manualslib.com/manual/1873931/Nec-Fa-Series.html?page=63
- https://community.ledlightsworld.com/t/partial-black-screen-after-novastar-configuration-parameters-seem-correct-what-should-i-check/166
