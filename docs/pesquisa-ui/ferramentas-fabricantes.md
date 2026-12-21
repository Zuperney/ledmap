# Ferramentas de fabricantes de LED: o que o Led Map pode aproveitar

Pesquisa feita em 21/12/2026 por busca e leitura de páginas públicas. Não baixei nada nem criei conta. Nenhuma ferramenta foi aberta ou testada. Tudo vem de manuais e páginas de texto, então o que descrevo da interface é inferido da documentação.

## 1. Brompton Technology (Tessera): a melhor referência para capacidade

**O que é.** O calculador "Tessera Processor Output Port Capacity" é uma página web da Brompton (versão 0.10.1 Beta, processador 3.5.2). Ela responde a uma pergunta: quantos painéis cabem por porta e quantos processadores e XDs eu preciso?

**Fluxo e entradas, nesta ordem.**
1. Processador: M2, SX40, S4, S8 ou T1.
2. Canvas: presets (4K UHD, 4K DCI, Full HD, retrato e paisagem) ou personalizado.
3. Bit depth de rede: 8, 10 ou 12 bpc.
4. Frame rate: de 24 a 250 Hz.
5. Opções: baixa latência, failover do processador e mapeamento interpolado.
6. Cabeamento: simples, com redundância ou com switches.
7. Painel: lista com centenas de modelos de vários fabricantes, ou entrada personalizada, e a quantidade de cada um.

**Saídas.**
- Passo do pixel (pitch) do canvas.
- Capacidade nominal da porta.
- Pixels efetivos.
- Quantidade de portas, processadores e XDs.
- Tabela de atribuição com nome, tamanho e utilização.
- Aviso quando o equipamento está abaixo de 50% da capacidade.

**Regras de capacidade que a página declara.**
- Máximo de 500 painéis por porta, limitado pelo Gigabit Ethernet.
- A quantidade de painéis cai quando sobem os pixels, o Hz ou os bits.
- Hz e bits valem para todas as portas ao mesmo tempo.
- A tabela vale só para painéis comuns, não para fixtures criativos nem painéis girados fora do eixo.
- Resultados são estimativas, para confirmar com o suporte da Brompton.
- Referência de ordem de grandeza: uma porta 1G do XD comporta cerca de 525 mil px a 8 bpc e 60 Hz (datasheet do XD). O SX40 anuncia cerca de 9 milhões de px no total. Um anúncio de locadora diz "qualquer bit depth", o que contradiz a Brompton. Não confirmei os números por porta da tabela, porque os valores não vieram no texto.

**Vocabulário.** bpc, canvas, fixture, XD, utilização, pixels efetivos, capacidade nominal, redundância de cabo, failover, modo 1:1.

**Pontos de confusão (inferência minha).**
- Hz e bits globais mudam a capacidade de todas as portas.
- "Nominal" e "efetivo" são termos diferentes.
- A lista de painéis é enorme.

**Aproveitar.**
- **Sinal (principal):** mostrar a capacidade como função de bits e Hz, com a utilização em % por porta. Avisar quando houver folga demais ou de menos. Dar um teto de painéis por porta além do teto de pixels.
- **Projeto:** ter uma "ordem de perguntas" clara: processador, canvas, bits, Hz, depois o painel.
- **Entrega:** a tabela de atribuição (porta, painéis, utilização) pode ir para o PDF.
- Palco e Energia: não há equivalente nessa página.

## 2. Megapixel VR (Helios)

- A interface é web, aberta pelo IP do processador. O manual v21.08 tem os painéis Mapping, Preview, Seams e Adjustments, mais um capítulo "Creating Maps".
- A configuração é automática. Os tiles são cabeados em um padrão repetido, por exemplo em colunas, e o processador os detecta e empilha sozinho. Os padrões de teste por tile ficam em Mapping, em "Tile configuration".
- Não confirmei o cálculo de capacidade por porta nem o layout exato do menu. Só vi manuais de 2021, e os menus podem ter mudado.
- **Aproveitar:** na etapa Sinal, uma opção "cabear em padrão repetido" que gera a ordem sozinha, e um padrão de teste por tile na Entrega.

## 3. ROE Visual

- Existe o "ROE Calculator" (site e app). Calcula pixels, resolução, potência e ballast, não portas de controlador. Não consegui abrir a página de explicação (erro 402) e vi só o resumo dos buscadores. Não achei um configurador de cabeamento da ROE.
- **Aproveitar:** na etapa Projeto, mostrar tamanho, resolução, peso e potência logo na escolha do painel.

## 4. NovaStar: VMP e V-Can

- O VMP aparece nos manuais como plataforma de gestão com área de topologia. A topologia mostra o layout da tela e pré-visualiza a entrada em tempo real.
- O V-Can é citado nos manuais de VX1000 e VX6s para configuração de tela, backup de portas Ethernet, camadas e presets.
- A configuração rápida (Quick Config) pede linhas e colunas de gabinetes. Só funciona para retângulos regulares com carga igual por gabinete.
- **Não consegui ler o manual do VMP** (PDF comprimido). Não achei nada sobre "Quick Topo". Os passos e a organização das portas ficam sem confirmação.
- O conector LEDBRAIN (ledbrain.pro) é um concorrente direto, mas só vi a descrição da ferramenta: ele calcula portas, controlador, potência e peso, com curvas, e trata o Stage como etapa separada. Vale abrir o site para comparar o fluxo.
- **Aproveitar:** o preview da entrada dentro do mapa de topologia, e um modo rápido "linhas x colunas" com aviso quando a tela não é regular.

## 5. Colorlight (LEDSetting e LEDVISION)

- No manual, o fluxo é: escolher a porta Ethernet, desenhar o layout dos gabinetes para bater com o cabeamento físico daquela porta e salvar o mapeamento nos receivers. Há a distinção entre software de configuração (LEDSetting) e de reprodução (LEDVISION).
- **Aproveitar:** a unidade de trabalho é a porta: selecione a porta, depois desenhe o caminho. Separar "configurar" de "operar" também organiza as abas.

## 6. Linsn (LedSet, LED Studio)

- O manual diz que o PC precisa estar ligado ao sending card por USB para gerar os arquivos .RCG e .CON. O manual do LED Studio só apareceu como sumário.
- **Aproveitar:** na Entrega, exportar um arquivo de configuração. Não confirmei os detalhes da topologia.

## 7. Pixelhue, Barco, Absen, Unilumin

- **Pixelhue (P20, P80):** são switchers. A pesquisa achou só datasheets e manuais de revendedores. O P20 tem configuração multi-tela e "pixel virtual", que facilita converter o tamanho real da tela em pixels. Não confirmei a interface web.
- **Barco:** tem um configurador de videowall online (inclusive LED direto), voltado a ambientes e visualização, sem portas.
- **Absen e Unilumin:** não achei ferramenta oficial de portas. Só calculadoras de terceiros (4wall, Esdlumen), que mostram pixels, potência, peso e quantidade de portas.
- **Hikvision LED Tool:** não era da lista, mas descreve configuração visual com conexões desenhadas.
- Pouco material para tirar conclusões além do que está acima.

## Resumo por etapa do Led Map

| Etapa | O que aproveitar |
|---|---|
| Projeto | Ordem de perguntas da Brompton. Specs do painel (resolução, potência, peso) na escolha, como no ROE Calculator. |
| Palco | Sem equivalente nos fabricantes. LEDBRAIN é o único que trata o Stage. |
| Sinal | Capacidade por porta em função de bits e Hz, utilização em %, teto de painéis por porta, cabeamento em padrão repetido, preview no mapa. |
| Energia | Só as calculadoras de potência e circuitos dos revendedores e da ROE. |
| Entrega | Tabela porta, painéis e utilização, padrões de teste, exportação de arquivo de configuração. |

## O que não consegui confirmar
- Tabela de pixels por porta da Brompton (os valores não vieram no texto).
- Manual do VMP, Quick Topo, V-Can, Helios atual, LED Studio e a interface web do Pixelhue.
- Nenhuma interface foi vista em tela. Tudo é inferido de documentação.

## Fontes
- https://dl.bromptontech.com/tessera/docs/processor_capacity/?filter=all
- https://www.rentex.com/wp-content/uploads/2026/02/Brompton-XD-Data-Sheet-Apr2023.pdf
- https://www.rentex.com/wp-content/uploads/2019/09/Brompton-Tessera-SX40-Quick-Start-Guide.pdf
- https://manuals.online/megapixel/media-converter/helios/user-manual/14vf9
- https://globaltrendpro.com/wp-content/uploads/2022/11/HELIOS-LED-Processing.pdf
- https://cdn.shopify.com/s/files/1/0099/2260/9218/files/VMP_Vision_Management_Platform_User_Manual-V1.0.B2.pdf (não lido)
- https://www.manualslib.com/manual/1531344/Novastar-Vx4.html?page=9
- https://www.manualslib.com/manual/1548587/Novastar-Vx6s.html?page=14
- https://support.colorlightinside.com/uploads/LEDSettingUserManualV2.2_1770876815.pdf
- https://www.eagerled.com/wp-content/uploads/2024/05/LedSet-User-manual-V2.7.6.pdf
- https://www.roevisual.com/zh-cn/calculator
- https://www.manualslib.com/manual/3451879/Pixelhue-P20.html
- https://www.barco.com/en/inspiration/news-insights/2020-07-01-videowall-configurator
- https://europe.4wall.com/led-wall
- https://www.esdled.com/led-wall-calculator.html
