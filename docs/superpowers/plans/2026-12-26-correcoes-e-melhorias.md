# Led Map: correções e melhorias (26/12/2026)

Origem: retorno de uso do app. As causas abaixo foram lidas no código; nenhuma foi ainda reproduzida no app aberto.

## Antes de começar

- Guardar em commit o trabalho pendente de 24/12.
- Receber a cópia do projeto real (usada para reproduzir B2 e B3). Não vai para o repositório, que é público.

## Fase A: correções

### B1. Ctrl+Z no Palco leva para Sinal › Screens (feito em 26/12, branch fix/desfazer-numeracao)
- **Causa:** `applyProject` (`src/modules/projeto.js`) recarrega com a aba fixa `"c"` quando o desfazer muda painéis ou canvas.
- **Correção:** recarregar na aba aberta no momento.
- **Pronto quando:** desfazer e refazer no Palco continuam no Palco; importar projeto segue como hoje.

### B2. Numeração dos cabos pula dentro do mesmo painel (p8, p12) (feito em 26/12, mesma branch)
- **Causa:** `planoAuto` (`src/modules/cabeamento.js`) numera as portas da Screen inteira pela posição no mapa de pixels; portas de painéis diferentes se intercalam.
- **Correção:** numerar painel por painel (grupo conta como um painel), e dentro dele na ordem escolhida.
- **Pronto quando:** cada painel tem números seguidos (p16, p17, p18). Porta que atravessa dois painéis conta no primeiro. Portas travadas não mudam. Teste em `testes/`.

### B3. Imagem de um painel aparece em cima de outro (3D e mapa de Entrada)
- **Causa:** a imagem de Entrada é uma projeção de frente (X e altura) num canvas só. Painéis em profundidades diferentes que se cruzam pintam os mesmos pixels, e o 3D recorta a textura desse canvas (`texturaPainel`, `vista3d.js`).
- **Correção 3D:** desenhar a textura de cada painel separada.
- **Mapa de Entrada:** painéis girados vão para uma faixa ao lado (`mxMont`, `core.js`), por isso há tela fora da posição de montagem. Conferir com o projeto real antes de mudar.
- **Feito em 26/12** (branch `fix/desfazer-numeracao`): textura própria por painel no 3D; na Entrada o painel virado para o público fica na posição do palco (o da frente desenhado por cima) e dá para arrastar cada painel ou grupo para outro lugar, com botão para voltar ao palco.

### B4. Série H aceita cartões que não cabem juntos
- **Ficha H9 V1.16.0, painel traseiro:** 20 slots verticais em uma fila (I-1 a I-10, depois O-11, I-12, O-13, I-14, O-15, I-16, O-17, I-18, O-19, I-20) e MVR. A ficha diz que o cartão de envio RJ45 ocupa dois slots.
- **Os 15 cartões de entrada estão certos**, mas só sem cartões de saída de 2 slots. Com 5 cartões de envio RJ45 cabem 10 de entrada.
- **Causa:** o app trata entrada (I-1 a I-15) e saída (O-1 a O-5) como slots independentes (`serie-h.js`).
- **Correção:** slots reais do H9, com a saída de 2 slots bloqueando o vizinho, como já é no H2. Conferir H15 e H20 nas fichas deles.
- **Pronto quando:** `testes/serie-h.mjs` cobre o caso; projeto antigo abre e avisa o cartão que não coube.

### B5. Importar projeto troca o gabinete por outro de mesmo id
- **Visto em 26/12:** ao importar, o gabinete "3.9 50X100" (id 5) virou o 50×50 de fábrica.
- **Feito em 26/12:** a correção do commit `cc28e6a` (branch `claude/awesome-moser-08b8f1`) foi aplicada na branch `fix/desfazer-numeracao`, com o teste `testes/gab-conflito.mjs`.
- **Feito em 26/12 (B4 e M1, só H9):** painel traseiro da ficha com os 20 slots em pé e MVR; a RJ45 toma o slot de entrada à direita; projetos com os slots antigos são convertidos. Depois, H15 (ficha V1.6.0) e H20 (V1.3.0) ganharam as filas do painel traseiro e a mesma regra. Os Enhanced, com slots I/O, não são modelados.

## Fase B: melhorias

### M1. Chassi da série H com cartões em pé
Desenhar os cartões na vertical, lado a lado, como no aparelho. Depende do B4.

### M2. Cores que separam painéis e gabinetes
Hoje o grupo usa uma cor só, e 50×100 e 50×50 ficam iguais. Cada painel do grupo ganha a sua variação, com o xadrez invertido entre vizinhos; tamanhos de gabinete diferentes ficam distinguíveis.
- **Feito em 26/12:** cada painel tem a própria cor (também dentro do grupo) e o xadrez se inverte de um painel do grupo para o seguinte (`src/modules/cores.js`, `testes/cores.mjs`).

### M3. Backup decidido na aba Processador
Escolher no processador: sem backup, loop nele mesmo ou em outro processador, com um desenho curto de como ligar. A escolha continua gravada por Screen.
- **Feito em 26/12:** bloco "Backup das portas" na aba Processador, com as três opções por Screen e o desenho da ligação (`desenhoBackup`, `backup.js`).

## Ordem

B1 → B2 → B5 → B3 → B4 → M1 → M2 → M3

Depois disso voltam as saídas que faltam do roadmap anterior (.scr do NovaLCT e XML do Resolume, que esperam arquivo de exemplo).
