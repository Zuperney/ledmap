# UX do Cabeamento: abas e cards (desenho aprovado em 20/12/2026)

**Por quê:** o painel da direita empilha tudo numa coluna; funções importantes ficam enterradas (Processadores e Hub dentro de "Sinal", 10 campos soltos na Distribuição, Travar/Juntar/Excluir no mesmo nível de Desfazer).

**Meta:** o usuário acha cada função pela tarefa. Só a organização muda.

**Não é meta:** mudar contas, dados salvos, o desenho no canvas, ids dos campos ou a barra de cima (Traçar, Ordem, Overclock, zoom).

**Abordagens:** (A) só reagrupar em abas internas com cards, reaproveitando o markup e os ids [escolhida: risco baixo, testes intactos]; (B) reescrever o painel em JS [descartada: risco alto, sem ganho].

**Desenho:** o painel tem três abas internas.
- Portas: lista; card da porta (Nome, Desfazer, Limpar rota, menu ⋯ com Travar, Juntar e Excluir); + Nova porta, Limpar tudo, Exportar.
- Sinal: cards "Sinal de vídeo" (escopo, bits, Hz, px por porta, alerta), "Processadores" (lista por Screen, abrir a aba Processadores, Hub do fluxo) e "Palco" (VJ, genlock, máximo de portas sem processador).
- Distribuir: card "Estratégia" com 4 cartões clicáveis (ligados ao select existente), card "Entrada do cabo" (canto, sentido, ordem), "Avançado" recolhido (salto) e Comparar/Distribuir fixos no pé.
