# Aba Energia: mapa + painel (desenho curto, 20/12/2026)

Escolhido pelo usuário em 20/12/2026 (opção B de duas): mapa dos cabos de energia à esquerda e painel lateral, no mesmo molde do Cabeamento.

## Por quê
A aba atual é uma pilha de cartões de largura total: premissas e resultado misturados, alertas fracos, e os cabos não dizem onde estão na parede. O usuário a chamou de "bagunça e extremamente confusa".

## O que muda (só a apresentação; o cálculo em `eletrica.js`/`eletrica-calc.js` não muda)
- **Mapa** (`#svg-e`, com zoom/pan do `makeViewer`): cada gabinete colorido pela fase do seu cabo (RS/ST/TR, ou R/S/T), uma linha por cabo com a etiqueta "C1", "C2"…; cabo acima de 80% em âmbar, acima de 100% vermelho tracejado. Clicar num gabinete ou num cabo da lista seleciona o cabo e apaga os outros.
- **Barra de cima:** veredito ("Tudo certo" ou "N alertas") e o gerador mínimo, sempre visíveis.
- **Painel lateral**, 3 abas:
  - **Resumo:** alertas numerados (cabo acima de 80% e de 100%, fases desequilibradas, mais de 20% de diferença), pico, típico, gerador mínimo, gabinetes, barras de corrente por fase.
  - **Cabos:** lista por Screen; cada linha = fase, gabinetes, corrente / limite, barra. Clique seleciona no mapa.
  - **Premissas:** tipo de energia, brilho, conteúdo, margem, cada um com uma linha de explicação; exportar CSV.
- Mantém: consumo máximo para dimensionar, regra dos 80%, "o app não sugere disjuntor", ids dos campos (`e-vk`, `e-bri`, `e-con`, `e-mar`, `e-csv`).

## Fora do escopo
Mudar o cálculo; exportar PNG do mapa; sugerir disjuntor; ligar o cabo de energia às portas de sinal no desenho.
