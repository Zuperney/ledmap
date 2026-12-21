# Pesquisa de UI: disguise Designer

Confiança: MÉDIA-BAIXA. As páginas do manual vieram truncadas (quase só menu de navegação). Estrutura de níveis, dashboard e ordem do menu estão confirmadas; telas internas e passo a passo de Feed NÃO foram confirmados. Nada abaixo descreve tela que eu não tenha visto citada.

## Resumo
1. Designer organiza o trabalho em 3 níveis: Timeline, Stage e Feed, mais um Dashboard fixo e um Visualiser 3D sempre à mão.
2. Stage = o que o público vê (telas virtuais, objetos, câmeras, projetores). Feed = como isso sai fisicamente (cabeças de saída, retângulos de feed).
3. Separação nítida entre "o que desenhar" (Stage) e "como sair" (Feed), ligadas por mapeamento.
4. Configuração fica em menus/seções separadas do trabalho diário (Stage Setup, Project Settings, Networking).
5. Para o Led Map: copiar a separação conceitual Palco vs Saída e o painel fixo de status; evitar a densidade de seções.

## Mapa da navegação (confirmado)
- Níveis: Timeline | Stage | Feed.
- Dashboard (painel fixo): Options, nome do projeto, Track, Stage, Feed, Transport, Devices, Brightness, Output mode, Fade down/up, Hold. Aba Notifications (erros: arquivo faltando, dispositivo com erro).
- Stage Visualiser: vista 3D do palco de qualquer ângulo, com o conteúdo da timeline tocando em tempo real; 3D Manipulators ligáveis; Proxy Maker; maximizar/minimizar timeline.
- Stage Setup (ordem do menu): Render Settings, Screens, Venues e Props, Objects, Cameras, Projectors, DMX Screens e Lights, Visualiser Renderer (Schematic, Lux, Heatmap).
- Feed Outputs: Feed Visualiser, Output Settings, configuração de placas VFC, cabeças (head).
- Content Mapping: tipos de mapeamento (Feed Mapping, Parallel mapping, UV map).
- Fora do fluxo: Project Settings, Networking (d3Net, portas).

## Fluxo típico (parcialmente inferido da ordem do menu)
Criar projeto -> Stage Setup (telas, venue, câmeras) -> mapear conteúdo nas telas -> Feed (retângulos por tela, atribuir a cabeças de saída) -> timeline/cues -> operar pelo Dashboard. Exportação/entrega ao estilo "relatório" NÃO encontrada; é um servidor de mídia, não planejador de entrega.

## Telas, mapeamento e saídas (confirmado)
- Tela virtual no Stage; um Feed Rectangle escolhe uma região da tela e a atribui a uma cabeça de saída. Várias retângulos por tela permitem dividir, reordenar, cortar para processadores.
- Retângulo adicionado por clique direito no canvas; reposicionar, cortar, espelhar, rotacionar a saída.
- Processadores LED capturam só retângulos estritos, então o UV map da tela precisa ser uma grade exata.
- Feed Scenes alternativas, importar/exportar feed scenes.

## Achados por aba do Led Map
1. Projeto: equivalente é Project Settings + Dashboard (nome, estado, dispositivos). Aproveitar: faixa fixa de status com alertas (Notifications).
2. Palco: Stage Visualiser. Aproveitar: vista única viva que reflete tudo; manipuladores 3D ligáveis; telas como objetos de lista.
3. Sinal: Feed level. Aproveitar: ver a divisão em retângulos por porta sobre a própria tela, e o nível separado do Palco. Não confirmei a UI de arrastar/editar.
4. Energia: sem equivalente confirmado no Designer (só DMX lights). Nada a copiar; o Visualiser Renderer (Heatmap) sugere sobreposições de análise na mesma vista.
5. Entrega: sem equivalente (nenhum relatório/PDF de planejamento encontrado). Output mode/Fade são de operação ao vivo; não aplicável.

## Padrões a copiar
- Dois níveis conceituais (desenhar vs sair) com a mesma vista visual como base.
- Painel fixo de status e aba de notificações.
- Visualizador sempre visível ao editar.
- Ordem do menu seguindo a ordem real do trabalho.
- Múltiplas cenas de saída alternativas.

## Padrões a evitar
- Documentação e menu muito profundos: Stage Setup tem 8 seções e dezenas de subpáginas; difícil de descobrir.
- Muitas listas de objetos e atalhos (hotkeys) que exigem treinamento.
- Misturar operação ao vivo (fade/hold) com planejamento na mesma barra.

## Não confirmado
Layout exato das telas, atalhos, comportamento do Feed Mapping passo a passo, como o dashboard é disposto na tela, e qualquer fluxo de exportação.

## Fontes
- https://help.disguise.one/designer/ui/designer-user-interface
- https://help.disguise.one/designer/stage-setup/stage-setup-overview
- https://download.disguise.one/designer/feed-outputs/feed-outputs-overview
- https://help.disguise.one/designer/getting-started/designer-elements
- https://help.disguise.one/designer/mapping/mapping-types/parallel-mapping
- https://help.disguise.one/workflows/3d-modelling/uv-mapping/uv-map-as-output
- https://developer.disguise.one/plugins/guides/feed
