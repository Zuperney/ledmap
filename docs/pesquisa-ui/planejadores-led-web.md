# Planejadores e calculadoras de LED wall (web/desktop)

Excluídos por já pesquisados: LEDBRAIN, disguise, Resolume, NovaLCT, MADRIX, Figma.
Método: WebSearch + leitura de páginas públicas (sem login, sem download, sem formulários). Dezembro/2026.

## Tabela

| Nome | Link | Modelo | Entrega | Relevância |
|---|---|---|---|---|
| LED Pixel Mapper (Event People) | https://event-people-inc.github.io/LED-Pixel-Mapper-Public/ | Desktop Win/Mac; grátis limitado, Pro ~CAD 11 único | Canvas, portas, energia, redundância, PDF/CSV, desenho técnico, Resolume | Altíssima |
| Pixel Peeker | https://github.com/stoatworks-labs/pixel-peeker | Web (alpha), grátis, MIT, self-host Docker | Layout, portas, energia, checagens, PDF, CSV, JSON, XML Resolume | Altíssima |
| Dynamo LED Configurator | https://dynamo-led-displays.co.uk/led-screen-configurator/ | Web, grátis, sem cadastro | Mockup sobre foto, processador NovaStar, BOM, energia, PDF (segundo a página de marketing) | Alta |
| Esdlumen Calculator | https://www.esdled.com/led-wall-calculator.html | Web, grátis (leva a pedido de orçamento) | Dimensão, resolução, energia, circuitos, grupos de porta, peso | Média |
| Jupiter Zavus Calculator | https://jupiter.com/zavus-calculator/ | Web, grátis, só linha própria | Resolução, peso, energia, calor, circuitos, opções com preço | Média |
| 4Wall LED Wall Calculator | https://www.4wall.com/led-wall-calculator | Web, grátis (locadora); export Excel | Dimensão, resolução, peso, energia, processador mínimo | Média (não consegui abrir: HTTP 403) |
| Planar/Leyard Calculator | https://www.planar.com/news/2026/planar-debuts-next-generation-led-video-wall-calculator/ | Web, grátis, só produtos da marca | Fluxo guiado, comparação; PDF nas versões antigas | Média |
| LEDWallCalc | https://apps.apple.com/tw/app/ledwallcalc/id1277293393?l=en | iPad, pago (~NT$90) | Grade de pixels, dimensões, energia, PDF de uma página | Média-baixa |
| Wilson Pro LED Wall Calculator | https://apps.apple.com/us/app/-/id6755317717 | iPad, grátis | Pixels, energia, aspecto, processador | Baixa |
| nouPix | https://github.com/nouled-studio/nouPix | Web+Win/Mac, open source | Pixel mapping e Art-Net, não calcula parede | Baixa |
| ENTTEC ELM | https://www.enttec.com/product/dmx-lighting-control-software/pixel-mapping-software/ | Desktop, grátis até 2 universos | Mapeamento de fitas e fixtures | Baixa |
| Daktronics, Peerless-AV, Maxhub, Samsung, Digital Projection | links nas buscas | Web de fabricante | Não verificado (conteúdo vazio ou JS) | Baixa |

## Os 4 mais próximos

### 1. LED Pixel Mapper
Fonte: manual https://event-people-inc.github.io/LED-Pixel-Mapper-Public/manual.html (li o texto, não vi telas).
- Navegação: página inicial com 4 passos numerados (Projeto, Canvas, Painéis, Processadores) e cartão-resumo. Canvas com modos Selecionar, Roteamento e Circuitos. Abas de canvas na base, uma cor por parede. Abas separadas: Roteamento, Circuito, Redundância, Exportar.
- Fluxo: resolução e bit depth, tiles da biblioteca, processadores, ligação porta a porta (clicar tiles; Tab avança porta), circuitos e distros com amperagem, exportar tudo em ZIP.
- Faz melhor: barras de capacidade por porta, bloqueio antes de estourar, auto-roteador com 8 padrões serpentina, carga ao vivo por circuito, 13 exportações salvando as configurações de cada tipo.
- Aproveitar: Projeto (passos numerados com resumo); Palco (abas por parede com cor); Sinal (barra de capacidade e auto-rota com presets); Energia (barras de carga e totais por distro); Entrega (exportar tudo de uma vez, lembrando opções).
- Armadilhas: muitos modos e abas para um iniciante; recursos básicos atrás de Pro; placeholders admitidos (caixa expansora); páginas com informação inconsistente sobre o que é grátis.

### 2. Pixel Peeker
Fonte: README no GitHub (não achei URL do app hospedado; não o abri, então só sei o que está descrito).
- Fluxo: escolher gabinete (150 modelos), encaixar com snap e setas, adicionar controlador, fiar automático (serpentina/coluna até limite) ou à mão, ver energia por circuito, exportar. Há também uma visão "Line calc" sem layout completo.
- Faz melhor: lista de checagens explícitas (sobreposição, tile sem patch, porta acima da capacidade, taxa de quadros impossível, cadeia que "pula" a parede); cada porta mostra carga, folga e fps máximo; modelo de bit depth documentado; roda local sem conta.
- Aproveitar: Sinal (folga e fps máximo por porta; checagens como lista de alertas); Energia (cabinets por circuito com e sem derate de 80%); Entrega (CSV de cabinets e JSON versionado); calculadora rápida separada do projeto.
- Armadilhas: alpha, autor avisa que não foi usado em parede real; exportação Resolume não testada.

### 3. Dynamo LED Configurator
Fonte: https://dynamo-led-displays.co.uk/led-screen-configurator/ (403 no fetch direto; só vi as descrições da busca, de marketing). Não vi a tela real.
- Fluxo descrito: dimensões e pitch, upload de foto do local com a parede em escala, recomendação de processador NovaStar com medidor de folga e opção de trocar, PDF com BOM, energia e diagrama de cabos.
- Aproveitar: Projeto (recomendação com explicação de por quê); Palco (foto do local com escala); Entrega (PDF com lista de materiais).
- Armadilhas: ferramenta de captação de leads da locadora; não verifiquei lógica de recomendação.

### 4. Esdlumen + Jupiter (calculadoras de fabricante)
Fontes: https://www.esdled.com/led-wall-calculator.html e https://jupiter.com/zavus-calculator/ (li o texto da página, não vi imagem).
- Fluxo: escolher produto, colunas e linhas, resumo atualiza ao vivo. Jupiter tem painel de pré-visualização com abas Especificações, Resolução, Energia, Calor, Opções, mais alternância Gabinetes/Conteúdo e unidades (gabinetes, metros, pés).
- Faz melhor: resumo ao vivo com poucos campos; unidades alternáveis; resultado em abas temáticas.
- Aproveitar: Projeto (entrada mínima com resumo vivo; seletor de unidade); Energia (calor e BTU).
- Armadilhas: Jupiter exibia valores incoerentes (campos 8x6, prévia 12x10, 100 cabinets); nenhum desenha parede nem exporta; fim do fluxo é formulário de venda.

## O que não consegui ver
- Nenhuma tela renderizada: só texto via fetch. 4Wall, Dynamo e Daktronics retornaram 403 ou vazio.
- Pixel Peeker: não achei URL do app hospedado.
- Esdlumen: campos exatos não apareceram no texto.
- vjun.io listou só FieldLux e nouPix, nenhum calculador de parede.
- Preços e funções de Pro são do site do próprio fabricante e podem estar desatualizados.

## Síntese
Os dois mais próximos do Led Map (Pixel Mapper e Pixel Peeker) já cobrem Palco, Sinal e Energia; o diferencial a copiar é a lista de checagens com folga por porta, a legibilidade da energia por circuito e exportação em lote. As calculadoras de fabricante ensinam a entrada mínima com resumo ao vivo.
