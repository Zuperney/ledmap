# Pesquisa de UI: previz e documentação de palco

Data: 2026-12-21. Método: busca web e leitura de páginas públicas (sem baixar nada, sem conta). Nada foi aberto nos programas; tudo vem de manuais e sites.

## Escolhidos (5)
Capture, Vectorworks Spotlight (com Vision/Lightwright), Lightwright, LED Pixel Mapper (Event People) e LEDBRAIN. Os dois últimos são os únicos que fazem LED, energia e PDF de equipe; os três primeiros são a referência de documentação de palco. Depence², WYSIWYG, Syncronorm, Light-Rider, Lightkeys, Vision.app, Stage Plot Pro e Stage Tracker ficaram de fora: a busca não devolveu material utilizável (Depence² nada; Stage Plot Pro só changelog de 2010: PDF e lista de entradas de até 60 linhas).

## 1. Capture
- **Navegação:** menus (Arquivo, Editar, Ver, Ferramentas, Navegar, Janela) e abas: Design (projeto, vistas, camadas, grupos, cenas, relatórios, plots), Fixtures, Universes (patch, conectividade, ligação com mesa), Media, Snapshots, Library.
- **Fluxo:** desenhar em Design, fazer patch em Universes, gerar Reports e Plots, exportar. Desenho, patch e saída ficam em abas separadas.
- **Saída:** exporta dados de fixture em CSV, TSV, Lightwright e XML (grandMA2, Hog 4); plots e relatórios em PDF (confirmado só por resumo de busca).
- **Alertas:** só achei "Connectivity status" na aba Universes; sem detalhes.
- **Bom:** exportação com mapeamento de colunas e identificador único; saída por aba dedicada.
- **Armadilha:** Hog 4 ignora fixtures se o nome não bater exatamente; falha silenciosa. Aba Design com 15+ categorias é pesada.
- **Aproveitar:** Projeto/Palco: separar desenho de patch. Entrega: exportar tudo a partir de um lugar só. Sinal/Energia: sem equivalente confirmado.

## 2. Vectorworks Spotlight (+ Vision)
- **Fluxo:** plotar no CAD, Generate Paperwork (cabeçalho, evento, tamanho de página), escolher relatórios (schedules, magic sheets, lista de cores), saída vira planilha no Resource Manager. Ferramenta LED Wall (modos Freeform, Aspect, Builder etc., painel por estilo) documenta fluxo de sinal e usa ferramentas de cabo para energia; gera relatórios para equipe e locadora.
- **Previz:** envia direto ao Vision ou exporta .esc e MVR.
- **Alertas:** a página de paperwork não descreve checagens.
- **Bom:** cabeçalho/formato de relatório reutilizável; regerar quando o desenho muda.
- **Armadilha:** editar o relatório não altera o desenho; precisa regerar e o usuário esquece. Fluxo de energia/sinal do LED Wall não é explicado na documentação lida.
- **Aproveitar:** Entrega: dialogo único "o que gerar" com cabeçalho e formato salvo; aviso "desatualizado" quando o projeto mudou depois do PDF. Palco: modo "construtor" por colunas x linhas.

## 3. Lightwright
- Site confirma só: visões de dados, controle de energia/circuito/dimmer, checagem de erros, relatórios, paperwork, import/export. Wikipedia: banco de dados de iluminação com checagem de erro e atalhos de entrada. Troca bidirecional com Vectorworks (XML). Não consegui ler o manual; não confirmo layout das telas.
- **Aproveitar:** Energia: tabela (planilha) como fonte da verdade com checagem de erros embutida; sincronização nos dois sentidos é a ideia a copiar, não a implementar agora.
- **Armadilha (inferida, não confirmada):** curva de aprendizado de banco de dados.

## 4. LED Pixel Mapper (Event People) - o mais próximo do Led Map
- **Navegação:** 5 passos numerados: Projeto, Canvas, Painéis, Processadores, depois Roteamento de dados (2), Energia (3), Redundância (4), Exportar (5). Vários canvases em abas; Duplicar copia roteamento e energia.
- **Alertas (muito bom):** barra de capacidade por porta, bloqueia no limite; limite do dispositivo inteiro fica âmbar e depois vermelho; mudar bit/fps lista as portas que estouram com Cancelar; trocar processador mostra prévia do que perde e botão "Substituir mesmo assim"; barras verde/âmbar/vermelho em distros; erro bloqueia o assistente, aviso não; confirmar exclusões e desfazer quase tudo.
- **Saída:** mapas de pixel, fluxo de dados, fluxo de energia (fundo escuro/claro/esquemático, vista frente/verso), desenho técnico SVG, CSV de produção, PDF, cartões de teste, preset do Resolume, arquivo de projeto.
- **Armadilha:** em distro trifásico mostra a pior fase, não o total, e parece baixo.
- **Aproveitar:** Sinal e Energia: barra de capacidade ao vivo, bloqueio no limite, prévia antes de trocar hardware. Entrega: vista frente/verso nos mapas, seleção do que exportar, ZIP.

## 5. LEDBRAIN
- **Navegação:** 5 etapas (Tela, Cabeamento, Controlador, HUB, Cena), seção de dispositivos e um assistente que faz perguntas e checagens.
- **Entrada:** gabinete da biblioteca ou valores (resolução, mm, kg, W máx.); posição por colunas e linhas.
- **Saída:** PDF para instalador com pré-visualização e folhas selecionáveis, PNG do cabeamento, NovaLCT (.scr), Resolume, MVR, telas para Vectorworks, Capture e grandMA3; importa modelo do local (MVR, glb, obj); link para compartilhar.
- **Alertas:** só aviso legal (conferir no NovaLCT; conflito de versão ao abrir em outro aparelho: abrir, salvar cópia ou adiar). Não confirmei checagens de cálculo.
- **Aproveitar:** Projeto: salvar como cópia em conflito. Entrega: folhas selecionáveis com pré-visualização antes do PDF. Palco: importar modelo do local.
- **Armadilha:** o conjunto é amarrado à NovaStar; interface em russo.

## Mapa por etapa do Led Map
| Etapa | Melhor referência |
|---|---|
| Projeto | LED Pixel Mapper (passos numerados, bit/fps no início); LEDBRAIN (cópia em conflito) |
| Palco | Vectorworks (construtor colunas x linhas), LEDBRAIN (importar modelo) |
| Sinal | LED Pixel Mapper (capacidade, bloqueio, prévia de troca) |
| Energia | LED Pixel Mapper (barras de carga); Lightwright (tabela com checagem) |
| Entrega | LEDBRAIN (folhas selecionáveis), Vectorworks (formato salvo, regerar), LED Pixel Mapper (frente/verso, ZIP) |

## Não confirmado
Depence², WYSIWYG, Syncronorm, Light-Rider, Lightkeys, Vision.app, Stage Tracker, ESP Vision: sem material. Stage Plot Pro: só dados antigos. Lightwright: só página inicial. Capture: PDF de relatórios vem de resumo de busca, não da página (a página de Arquivo disse que não cobre isso). Telas reais não foram vistas; tudo é descrição textual.

## Fontes
- https://www.capture.se/Manual/en-UK/2026/NavigateMenu.html
- https://www.capture.se/Manual/en-UK/2026/FileMenu.html
- https://app-help.vectorworks.net/2024/eng/VW2024_Guide/LightingDesign2/Generating paperwork.htm
- https://app-help.vectorworks.net/2026/eng/VW2026_Guide/EventDesign1/Creating_LED_walls.htm
- https://app-help.vectorworks.net/2019/eng/VW2019_Guide/Setup/Automated_Import_and_Export_to_Lightwright.htm
- https://www.lightwright.com/
- https://en.wikipedia.org/wiki/Lightwright
- https://event-people-inc.github.io/LED-Pixel-Mapper-Public/manual.html
- https://ledbrain.pro/
- https://mac.softpedia.com/progChangelog/StagePlotPro-Changelog-63574.html
