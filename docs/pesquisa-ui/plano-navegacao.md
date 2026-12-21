# Plano de navegação do Led Map (Fase 2)

Base: sete relatórios em `docs/pesquisa-ui/` (seis softwares + auditoria do app). Nenhum agente viu os softwares ao vivo; os padrões abaixo vêm de manuais e artigos públicos e valem como direção, não como cópia.

## Diagnóstico em uma frase
As 5 abas estão na ordem certa. O que dificulta é que nada leva de uma para a próxima, o mesmo conceito mora em vários lugares, as premissas ficam escondidas dentro das etapas e a aba Sinal tem até 4 níveis de menu.

## O que a pesquisa de software confirma
| Padrão | Quem faz | Uso no Led Map |
|---|---|---|
| Etapas na ordem do trabalho + Exportar global | LEDBRAIN | barra de etapas com "Próximo"; Exportar só em Entrega e no Ctrl+K |
| Desenhar separado de sair | disguise (Stage/Feed), Resolume (Screens/Slices) | Palco = desenhar; Sinal = ligar às saídas |
| Painel direito que muda com a seleção e mostra totais quando nada está selecionado | MADRIX, Figma | painel lateral contextual em Palco, Sinal e Energia |
| Configurar uma vez e fechar; pré-configurar sem hardware | Resolume | premissas num bloco único em Projeto |
| Aplicar à linha/coluna/porta, Blank, Reset | NovaLCT | já existe em parte no Cabeamento; expor como ações da seleção |
| Busca de ações | Figma | Ctrl+K divulgado no cabeçalho e completo |
| Evitar: configuração obrigatória escondida em Preferences; 12 abas sem agrupar; duas visões espelhadas | MADRIX, Resolume | premissas visíveis; poucas abas por etapa |

## Estrutura proposta (5 etapas, mesma ordem)
1. **Projeto**: dados + **Premissas** (fps, bits, genlock, VJ, tensão, brilho) + biblioteca como cartão "Gabinetes e processadores".
2. **Palco**: desenhar painéis, gabinete, Screen no cartão do painel, vista 3D.
3. **Sinal**: duas partes visíveis, **Screens** (mapa de pixels, processador por Screen, entrada/saída) e **Cabeamento** (Cabear + portas). Composição vira uma vista dentro de Screens.
4. **Energia**: leitura automática, tensão visível na faixa, circuitos; sem premissas escondidas.
5. **Entrega**: **Checagem primeiro**, depois folhas do PDF, depois Exportar.

Em todas as abas: rodapé "Próximo: …" e uma barra de estado única ("2 alertas · pico 27,8 kVA · 4 portas") que abre a Checagem.

## Ondas de trabalho (cada uma com protótipo e seu sim antes do código)
**Onda 1: ligar as etapas (barato, alto efeito)**
- Rodapé "Próximo passo" e botões nos estados vazios (Energia, Entrega, Sinal).
- Selo de alertas global (a Checagem deixa de ser só do fim).
- Painéis laterais abrem com a 1ª aba selecionada (Sinal e Energia).
- Bibliotecas viram janela com "← Voltar" e Esc fechando.
- Contraste do botão de modo ativo; Ctrl+K divulgado.

**Onda 2: premissas e duplicatas**
- Bloco Premissas em Projeto; Sinal e Energia só mostram resultado.
- Tensão na faixa de Energia; Screen no cartão do painel.
- Um só "novo painel"; Exportar só em Entrega + Ctrl+K; biblioteca só em Projeto + Ctrl+K.

**Onda 3: Sinal em duas partes**
- Dividir Sinal em Screens e Cabeamento; Cabear dentro de "Cabear automático".
- Renomear Montagem/Composição para Entrada/Saída.
- Palco: um seletor de vista com texto no lugar de 6 ícones + barra 3D duplicada.

**Onda 4: Entrega**
- Índice fixo ou abas internas no modo "Editar e montar PDF" (83 controles em 4100 px).
- PDF: explicar a impressão do navegador ou gerar arquivo direto.

## Itens a verificar antes de prototipar
- "Esc não fecha as bibliotecas": é afirmação da auditoria; confirmar no código.
- Se o app deve abrir em Projeto no 1º acesso e na última aba depois.
- Se Energia fica como aba própria (minha recomendação: manter, enxuta) ou vira faixa em Sinal.

## Fora de escopo agora
.scr e XML do Resolume (faltam arquivos de amostra), mobile, o Synesthesia.
