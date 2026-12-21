# Pesquisa de UI: nouPix e pré-visualização web de parede LED

Fontes (páginas públicas, só leitura, via resumo automático da página; nada baixado, sem conta, não executei os apps):
- https://github.com/nouled-studio/nouPix (README, v1.7.0)
- https://vjun.io/wuyestage/previewing-custom-vj-loops-on-a-3d-p391-concert-led-video-wall-beam-rig-in-the-browser-4oaf

## 1. nouPix (mapeamento de pixel LED, open source, AGPL-3.0)

**Estrutura de navegação.** Não é por abas lineares. É uma tela com painéis simultâneos: lista de fixtures, Stage (palco), painel Content, Inspector, painel Scenes, X-Fader, Patch e janela Control. Cue list e Timeline abrem em janela própria ou como tiles no painel Scenes. Menu "Project", Settings (Tempo), tema escuro/claro. O README não descreve a posição exata dos painéis.

**Fluxo típico (inferido da lista de recursos).** Desenhar ou importar fixtures (tira, matriz, anel, oval, curva, ponto; SVG ou .mad beta) -> endereçar (Art-Net, sACN, DDP; por universo, por pixels por saída, ou endereço por fixture; endereçamento automático e descoberta) -> aplicar conteúdo em zonas com camadas e blend -> salvar looks como cenas (com miniatura), playlists, cues ou timeline -> operar ao vivo (MIDI, OSC, DMX, HTTP, página Remote no celular).

**Organização.** Zonas contêm camadas; cenas são guardadas por zona e podem ter fade e X-Fader entre duas zonas; paletas nomeadas ligadas aos efeitos; 71 efeitos, shaders ISF, vídeo, NDI. Ferramentas de diagnóstico: Channel monitor e padrões de teste.

**Exporta.** O foco é saída ao vivo de dados (Art-Net/sACN/DDP), não documentos. Não confirmei se há exportação de relatório, PDF ou lista de patch.

**Faz melhor que o Led Map.** Palco como área central sempre visível, com Inspector contextual; endereçamento automático com monitor de canais e padrões de teste; cenas com miniatura e crossfade; paletas; remote no celular.

**Aproveitável por etapa no Led Map.**
- Projeto: cenas/variantes com miniatura (versões do projeto) e paletas de cor de marcação.
- Palco: Inspector fixo ao lado do desenho, em vez de modais; lista de itens sincronizada com a seleção; importar SVG.
- Sinal: auto-endereçamento com opção de "um endereço por item", monitor de canais, padrão de teste (pode ser visual: colorir portas/rotas).
- Energia: sem equivalente (nouPix não trata de potência).
- Entrega: sem equivalente de PDF; só a ideia de modo ao vivo/remoto, fora do escopo.

## 2. Pré-visualização 3D no navegador (WUYESTAGE)

**O que é.** Simulador gratuito, sem login, Three.js/WebGL, para checar equilíbrio entre parede LED e feixes de moving heads antes de abrir pré-vis desktop.

**Navegação.** Cena 3D central com barra lateral de controles e cálculos. Não há abas descritas.

**Fluxo.** Carregar loop/imagem (MP4 local, processado no cliente, não sobe para servidor) -> escolher layout (5 presets, ex.: 6x4m + Wings) e tamanho de gabinete (500x1000 ou 500x500) -> grade de gabinetes opcional -> brilho vs. haze -> feixes (22 posições, modo áudio) -> conferir a matemática na lateral.

**Faz melhor.** Resposta imediata: trocar preset e ver o resultado 3D com o conteúdo real; a lateral mostra ao vivo gabinetes, área, resolução, peso, kW, cases e canais DMX; arquivos ficam locais.

**Aproveitável no Led Map.**
- Projeto: presets de layout prontos de um clique.
- Palco: pré-visualizar um vídeo/imagem real na tela, grade de gabinetes como toggle; visão 3D/em perspectiva como opção.
- Sinal: sem equivalente (declara não gerar Art-Net/processador).
- Energia: painel lateral de totais sempre visível (kW, peso) atualizado ao editar.
- Entrega: sem exportação confirmada; o número de cases pode virar linha do relatório.

## 3. Armadilhas
- nouPix mistura criação e operação ao vivo; muitos painéis simultâneos seriam pesados num fluxo de planejamento em etapas.
- Painéis flutuantes (janelas separadas) podem se perder; no Led Map manter etapas lineares com atalhos.
- Pré-vis web simplifica (presets fixos, sem edição livre, cálculos sem metodologia explicada): não copiar fórmulas sem validar.
- Licença AGPL do nouPix: apenas inspiração de UX, não copiar código.

## 4. Não consegui confirmar
- Aparência real das telas: li só texto resumido, sem capturas; layout de painéis do nouPix é inferido.
- Formato de projeto, limites e se nouPix exporta relatórios (docs/control.md e o PDF de primeiros passos não foram lidos).
- No artigo: câmeras, exportação, controles de reprodução, persistência e fórmulas do painel.
