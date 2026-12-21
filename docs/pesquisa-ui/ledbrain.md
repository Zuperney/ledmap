# Pesquisa de UI: LEDBRAIN (ledbrain.pro)

## Resumo
- Planejador web gratuito para paredes de LED em controladores NovaStar; sem cadastro obrigatório, projetos compartilhados por link (/p/id).
- Navegação por barra de 5 etapas lineares: Tela, Cabeamento (Разводка), Controlador, HUB, Palco (3D); a mesma ordem de um instalador.
- Barra superior leve: menu Arquivo, Aprendizado, Salvar, Exportar, tema, idioma, login só para nuvem.
- Entregáveis (PDF da equipe, .scr NovaLCT, preset Resolume, MVR, PNG) saem de um único menu Exportar, não de uma etapa.
- Honestidade: só vi a página inicial e textos públicos (llms.txt, /api); o app em si fica atrás de JS/login e não pude ver telas.

## Mapa da navegação (confirmado em texto público)
- Barra superior: logo, idioma RU/EN, tema claro/escuro, Entrar, assistente "Nova".
- Barra de etapas: 1 Tela, 2 Cabeamento, 3 Controlador, 4 HUB, 5 Palco.
- Menu Arquivo: novo, meus projetos, importar modelo do local (MVR, .glb, .obj), link de visualização e link de edição.
- Painel "Adicionar dispositivo"; Salvar; Exportar (dropdown).
- Biblioteca de gabinetes aparece como diálogo "Adicionar gabinetes" (escolher da biblioteca ou definir próprio), não em configurações.

## Fluxo típico
1. Define gabinetes: grade colunas x linhas, posição relativa (direita/esquerda/abaixo de outra tela).
2. Calcula portas, carga por porta, controlador menor que atende, fps e profundidade de bits.
3. Energia: kW, linhas de 16 A, fases.
4. Diagrama de fluxo de sinal.
5. Coloca telas no palco 3D com cartas de teste (inclusive telas curvas).
6. Exporta PDF, .scr, Resolume, MVR (Vectorworks, Capture, grandMA3).

## Achados por aba do Led Map
1. Projeto: LEDBRAIN começa direto pela tela, sem formulário de projeto; arquivo/importar/compartilhar vive num menu Arquivo. Aproveitar: link de visualização vs edição; importar modelo do local (MVR/glb). Fazer melhor: criar projeto em 1 passo e mostrar o estado do fluxo (checklist).
2. Palco: o palco 3D é a ÚLTIMA etapa deles (depois de calcular); a grade/posição relativa ("à direita de") entra na etapa Tela. Aproveitar: posicionar relativo a outra tela; cartas de teste no palco. Fazer melhor: manter o desenho como etapa 2 (mais natural para palco) e permitir ver o resultado de sinal/energia sobreposto.
3. Sinal: separa Cabeamento, Controlador e HUB em etapas distintas; carga por porta e controlador mínimo calculados automaticamente. Aproveitar: resposta imediata de "cabe/não cabe" com fps e bits visíveis. Evitar: 3 etapas para o que o usuário vê como um assunto.
4. Energia: tratada como cálculo (kW, 16 A, fases), não confirmei se tem mapa visual. Led Map já tem mapa; manter e mostrar totais sempre visíveis.
5. Entrega: menu Exportar com pré-visualização e seleção de folhas do PDF; envio do PDF por bot Telegram. Aproveitar: escolher páginas do PDF; vários formatos num único lugar.

## Padrões a copiar
- Barra de etapas na ordem do trabalho real, sempre visível.
- Exportar como menu global, acessível de qualquer etapa.
- Seleção de folhas do PDF com prévia.
- Aviso explícito de que cálculos são de referência.
- Mostrar fps e bit depth usados no cálculo.
- Links de visualização e de edição separados.
- Conflito entre dispositivos: abrir versão, salvar cópia ou decidir depois.

## Padrões a evitar
- Etapas demais para sinal (Cabeamento, Controlador, HUB separados) e palco só no fim.
- Rótulos de etapa pouco claros (HUB); não achei descrição pública do que cada uma faz.
- Mobile limitado a estimativas; planejador completo exige laptop.
- Assistente/IA como atalho de navegação não substitui estrutura clara.

## Não confirmado
Layout real das telas, atalhos, painéis laterais, comportamento do 3D, conteúdo exato do PDF e da etapa HUB (atrás de login/JS). Recomendo abrir ledbrain.pro manualmente para capturas.

## Fontes
- https://ledbrain.pro/
- https://ledbrain.pro/llms.txt
- https://ledbrain.pro/api
- https://ledbrain.pro/sitemap.xml
