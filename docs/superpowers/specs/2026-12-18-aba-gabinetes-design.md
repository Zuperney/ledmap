# Aba Gabinetes: biblioteca própria com lotes

Aprovado pelo usuário em 18/12/2026.

## Intenção
Hoje a biblioteca de gabinetes fica escondida dentro de outra tela e tem só 16 itens de fábrica.
O usuário quer uma aba própria, com uma lista nativa maior da qual escolhe o que tem, e que
guarde só o que a interface precisa para calcular.

## Metas
- Aba própria "Gabinetes" com lista e ficha.
- Campos novos: tensão (V), ano e lotes.
- Lista nativa ampliada com os pitches do acervo do usuário (P2.9 a P16).
- "Usar este" copia um nativo para "Meus gabinetes".
- Importar RCFG preenche px e scan; o resto o usuário completa.

## Não-metas
- Perfis elétricos, chips, gamma, calibração: nada disso é lido nem guardado.
- Aba e biblioteca de Processadores: vêm depois, no mesmo molde.
- Mudança nas regras de cálculo.
- Lê-se só RCFG/RCFGX (NovaStar). Arquivos .RCG/.CON (Linsn) são binários e ficam fora.

## Abordagens
- A (escolhida): lotes como lista dentro do gabinete, `lotes: [{nome, ano, obs}]`, com arquivo RCFG
  opcional anexado ao lote. Simples, quem não usa lote não vê nada extra.
- B: lote como entidade separada. Mais flexível, mas cria uma segunda lista para manter.

## Dados
Já existem em `src/modules/gabinetes.js`: rx, ry (px), mw, mh (m), peso, pw, pb, fp, conector, amp.
O pitch é derivado (`pitchMm`).
Novos: `tensao` (V, padrão 220, valor único), `ano`, `lotes`.
O formato de arquivo (`gab-arquivo.js`, VERSAO_ARQ) precisa aceitar os campos novos sem quebrar
arquivos antigos.

## Lista nativa
Os 16 atuais mais os do catálogo do Drive. Nos novos, mm = px × pitch (84 px × 5,9 mm ≈ 500 mm).
Potência, tensão e FP ficam em branco, marcados "a confirmar". Nada de números inventados.

## Layout
Lista à esquerda (marca, nome, pitch, px, mm, ano; busca e filtro por pitch).
Ficha à direita (tensão, potência, potência no preto, FP, mm, px, peso, conector, lotes).
Dois grupos: "Nativos" e "Meus gabinetes".

## Decisões do assistente (corrigíveis)
- Ano guardado no gabinete e em cada lote.
- Gabinete com campos "a confirmar" pode ser usado, mas o cálculo elétrico avisa.
