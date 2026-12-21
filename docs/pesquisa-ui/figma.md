# Pesquisa de UI: Figma (UI3 e Dev Mode)

## Resumo
1. O Figma deixa o canvas no centro; barra de ferramentas flutuante embaixo, navegação à esquerda, propriedades à direita.
2. Evita sobrecarga com painel de propriedades que agrupa controles por contexto (componente no topo, layout junto) e com "Minimize UI", que recolhe os painéis laterais.
3. Modos (Design / Dev Mode, alternados na barra ou com Shift+D) dão a cada tarefa uma visão própria no mesmo arquivo.
4. O Figma admite o custo da novidade: painéis flutuantes foram revertidos para fixos porque "velocidade é um recurso", e rótulos claros venceram o minimalismo.
5. Para o Led Map, o mais aproveitável é um painel direito contextual por etapa, um modo claro por etapa e recolher painéis para dar espaço ao palco.

## Mapa da navegação (confirmado)
- Barra de ferramentas inferior: ferramentas de desenho e o alternador do Dev Mode.
- Painel esquerdo: navegação em hierarquia linear (arquivo, páginas, camadas); a aba File junta Páginas e Camadas.
- Painel direito: propriedades da seleção, com cabeçalho de ações do objeto.
- Menu de ações (busca): reúne assets de bibliotecas, plugins e IA; mantém os atalhos do antigo quick actions.
- Minimize UI recolhe os dois painéis; o painel de propriedades reaparece quando há seleção.

## Achados por aba do Led Map (inferência minha, não prática do Figma)
1. **Projeto**: poucos campos visíveis e o resto recolhido. Ações globais (abrir, salvar, bibliotecas) ficam no menu principal, não competem com o trabalho.
2. **Palco**: ferramentas do palco em barra flutuante inferior; painel direito mostra só as propriedades do painel/tela selecionado. Nada selecionado: painel recolhido ou com o resumo do palco.
3. **Sinal**: os modos Screen/Cabeamento/Composição lembram o par Design/Dev: um alternador visível e atalho de teclado. As abas Portas/Sinal/Distribuir poderiam virar seções do painel direito que mudam conforme o modo e a seleção.
4. **Energia**: mesmo molde do Sinal (mapa no centro, painel contextual); alertas aparecem junto do item selecionado.
5. **Entrega**: tratar como uma "visão de saída" quase somente leitura, como o Dev Mode, com um único botão principal de exportar.
- Transversal: busca de ações (Ctrl+K ou similar) para ir a qualquer tela, janela ou comando. Isso cobre o "não sei onde ir", e as bibliotecas de Gabinetes e Processadores entrariam nela.

## Padrões a copiar
- Painel direito contextual, com agrupamento por tarefa.
- Minimize UI: um atalho para esconder painéis e ampliar o palco.
- Modos explícitos com atalho único.
- Busca de ações como saída para usuários avançados e perdidos.
- Rótulos completos em vez de ícones soltos.
- Introdução gradual, com opção de voltar ao jeito antigo.

## Padrões a evitar
- Painéis flutuantes sobre o canvas: o Figma recuou por perderem velocidade e área útil.
- Minimalismo que esconde o estado atual (ex.: ícone de blend mode sem mostrar o valor).
- Esconder em dropdown o que se usa sempre (a caixa de "clip content" voltou).
- Painel de propriedades difícil de varrer: usuários reclamaram de ordem sem lógica.
- Modos demais; o Figma tem só dois principais.

## O que NÃO consegui confirmar
- Atalho exato da busca de ações (Ctrl+/ não foi confirmado); a localização do menu principal; a lista exata de abas do painel esquerdo; qualquer dado de pesquisa de usabilidade com iniciantes. O help.figma.com deu 404 ao fetch direto da página Navigating UI3 (só o resumo da busca). O artigo sobre divulgação progressiva é interpretação das fontes, não termo usado pelo Figma. Não vi a interface ao vivo.

## Fontes
- https://www.figma.com/blog/our-approach-to-designing-ui3/
- https://www.figma.com/blog/making-the-move-to-ui3-a-guide-to-figmas-next-chapter/
- https://help.figma.com/hc/articles/23954856027159 (apenas via resultado de busca)
- https://help.figma.com/hc/en-us/articles/15023124644247-Guide-to-Dev-Mode-in-Figma
- https://www.fastcompany.com/91145720/figma-update-ui-more-powerful-than-ever
- https://forum.figma.com/t/ui3-feedback/77610/14
