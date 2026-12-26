import { editM, setEditM, encerrarRecorte } from "./rig-edicao.js";
import { atualizarTaxa } from "./canvas-ui.js";
import { viewM, renderCabM } from "./rig-cabos.js";
import { viewC } from "./visor.js";
import { viewK, renderCabling } from "./cabeamento.js";
import { atualizarResumoProjeto } from "./projeto-ui.js";
import { renderEletrica, viewE } from "./eletrica.js";
import { renderComp } from "./composicao.js";
import { renderCaderno } from "./caderno.js";
import { palcosState } from "./palcos.js";

const TABS = ["p", "m", "c", "k", "n", "h", "e", "r", "g", "o"];
// Endereçamento: uma aba com três modos (Screen = mapa de pixels, Cabeamento, Composição); cada modo é uma das vistas
// de antes, escolhido pela barra de modos no topo dela. A aba abre no último modo usado.
// Passos do Sinal, na ordem do trabalho: processador ("o"), endereçamento ("k"), Screens ("c") e o mapa de pixels
// ("n": as imagens de Entrada e Saída).
const MODOS = ["o", "k", "c", "n"]; 
export const PASSOS = MODOS, NOME_MODO = { o: "Processador", k: "Endereçamento", c: "Screens", n: "Mapa de pixels" };
var modoEnd = "c";
let HINT, curTab;

var ouvintes = [];
export function aoMudarAba(f) { ouvintes.push(f); }
// o meio e o comprimento dos cabos se preenchem na tabela "Cadeia de sinal", dentro de Documentos › Personalizar
export function irCadeia() {
  showTab("r");
  setTimeout(function () {
    var b = document.getElementById("r-m-ed");
    if (b) b.click();
    setTimeout(function () { var f = document.querySelector('#view-r [data-folha="cadeia"]'); if (f) f.scrollIntoView({ block: "start" }); }, 250);
  }, 100);
}

export function showTab(which) {
    var anterior = curTab;
    curTab = which;
    if (which !== "m" && editM) setEditM(false);
    if (which !== "m") encerrarRecorte();
    TABS.forEach(function (w) {
      document.getElementById("view-" + w).hidden = w !== which;
      document.getElementById("tab-" + w).setAttribute("aria-selected", String(w === which));
    });
    var noEnd = MODOS.indexOf(which) >= 0;
    if (noEnd) { modoEnd = which; try { localStorage.setItem("ledmap-modo-end", which); } catch (e) {} }
    document.getElementById("tab-x").setAttribute("aria-selected", String(noEnd));
    if (which === "g") document.getElementById("tab-p").setAttribute("aria-selected", "true"); // a Biblioteca mora no Projeto
    document.querySelectorAll(".modos button").forEach(function (b) { var m = b.getAttribute("data-modo"); b.setAttribute("aria-pressed", String(m === which)); });
    document.body.setAttribute("data-aba", which);
    try { localStorage.setItem("ledmap-aba", which); } catch (e) {}
    var tb = document.getElementById(noEnd ? "tab-x" : "tab-" + which);
    if (tb && tb.scrollIntoView) { try { tb.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {} }
    if (which === "p") { atualizarResumoProjeto(); renderEletrica(); } // renderEletrica preenche os campos de energia que agora moram em Projeto
    if (which !== "m") viewM.setLock(false);
    if (which !== "c") viewC.setLock(false);
    if (which !== "k") viewK.setLock(false);
    if (which !== "e") viewE.setLock(false);
    document.getElementById("hint").textContent = HINT[which] || "";
    if (which === "m") { viewM.apply(); renderCabM(); if (!enquadrouM) { enquadrouM = true; setTimeout(function () { viewM.enquadrar(); }, 220); } } // na 1ª vez enquadra o desenho (antes abria em zoom gigante)
    if (which === "c") { viewC.apply(); enquadrar1("c", viewC); atualizarTaxa(); }
    if (which === "e") { renderEletrica(); viewE.apply(); enquadrar1("e", viewE); }
    if (which === "r") renderCaderno(false);
    if (which === "n") { renderComp(); requestAnimationFrame(function () { requestAnimationFrame(renderComp); }); } // de novo depois que a área tem a altura final
    if (which === "k") { renderCabling(); viewK.apply(); enquadrar1("k", viewK); }
    if (which === "o" || which === "c" || which === "n") renderCabling(); // os ✓ dos passos e o processador valem nas três telas
    ouvintes.forEach(function (f) { try { f(which, anterior); } catch (e) {} });
  }

var enquadrouM = false, enquadrou = {};
// na primeira vez que a aba aparece, o desenho inteiro cabe na tela (abria em 100%, cortado embaixo)
function enquadrar1(w, v) {
  if (enquadrou[w]) return;
  enquadrou[w] = true;
  requestAnimationFrame(function () { requestAnimationFrame(function () { v.enquadrar(); }); });
}
export function init() {
  HINT = {
    h: "O Hub é o fluxo de sinal do palco: fontes, mesa, distribuidores, processadores, conversores e telas. Arraste para mover; Ligar liga dois nós; o conversor de fibra posto aqui entra na lista de materiais.",
    k: "O endereçamento usa as posições do Canvas e não as altera. Comece por Cabear automático. Clique num painel (ou no nome dele, no pé do desenho) para pôr em foco: só ele muda; sem foco, todos mudam. Nos ícones de Onde entra o próximo cabo, os números 1 a 4 mostram onde começam os quatro primeiros cabos (o 4, em laranja, abre a fileira seguinte). Para fazer à mão, ligue o lápis (Traçar), escolha uma porta e toque ou arraste sobre os gabinetes, na ordem em que o cabo passa. Tocar no último gabinete da rota desfaz; tocar em um gabinete anterior corta a rota ali; tocar em um gabinete de outra porta seleciona essa porta. A carga de uma porta é a área do retângulo que envolve os gabinetes dela. O limite de pixels por porta depende dos bits e dos Hz, configurados no botão de sinal, no canto direito da barra (por Screen ou para o projeto todo). O overclock arredonda para cima o número de gabinetes por porta. Com a traçagem ligada, use dois dedos para mover e dar zoom.",
    m: "O Palco é onde você monta o palco do evento, em metros. A origem 0,0 fica no centro do palco, no chão: X vermelho (direita +), Y verde (altura) e Z azul (recuo, + para trás). Vistas na barra de cima: Frente, Atrás, Esquerda, Direita e Topo (teclas 1 a 5), 3D (tecla 0: abre na vista atual; no 3D o cubo do canto leva a câmera, os ícones das vistas (e as teclas 1 a 5) voltam para o 2D; o gizmo segue a ferramenta: Selecionar move pelas setas, Girar gira pelos anéis, L troca os eixos) e Quadros (2 ou 4 lado a lado, cada um com a vista que você escolher, inclusive 3D): todos editam: clique no quadro (ou use a roda) e o desenho vai para ele, com a borda colorida; os botões de vista valem nesse quadro. A roda aproxima e o botão do meio arrasta a vista. Cabos, no alto, mostra o fluxo do sinal (daisy chain) de cada porta. Ferramentas: Selecionar (V) arrasta, e a cruz no selecionado anda só na horizontal ou só na vertical (o centro, livre), Navegar (H) move a vista, Girar (R) mostra o anel em volta do pin (com Selecionar, gira pelo puxador acima do painel), Painel (P) desenha arrastando, o + logo abaixo (N) abre a janela de novo painel (também no 3D), Medir (M) mede, Recortar (C). Posição X, Y e Z é a do pin (Z é a profundidade: 0 na frente do palco, positivo para o fundo), o ponto do painel escolhido na grade 3 × 3 (padrão: meio da borda de baixo): girar acontece em volta dele e a medida cresce a partir dele. Grupo é um painel só, com pin e giro próprios. Camadas: ocultar, travar e ordem. Nos campos, a rodinha muda o valor e o clique longo abre a régua de escalas.",
    g: "A biblioteca de gabinetes vale para todos os projetos deste aparelho. Os nativos vêm com o app (tamanho em mm = pixels × pitch, a confirmar): toque em Usar para copiar para os seus e complete potência, FP e tensão. Cada gabinete pode ter vários lotes, com nome e ano. Importar RCFG lê só a largura e a altura em pixels.",
    o: "Passo 1 do Sinal: o processador define as Screens e o limite de cada porta. Em Modelos, toque em Usar: os painéis ainda sem processador passam a ser dele, numa Screen nova. Para dividir os painéis entre processadores, adicione outro e mova os painéis em Screens. Depois, Endereçamento.",
    c: "A aba Screen é o canvas de conteúdo, em pixels do processador. Toque num painel (ou numa linha da lista) para abrir o cartão: nome, posição X/Y em px, tamanho em metros, Screen (dá para criar uma nova ali), Editar, Duplicar, Selecionar vários e Excluir. Com vários selecionados, dá para colocar todos numa Screen de uma vez. Para arrastar, ligue Mover; desligado, arrastar só navega. Com Mover ligado, arrastar no vazio desenha um laço que seleciona vários, e arrastar um deles leva todos. Escolha uma screen nos chips para trabalhar só nela. Contorno vermelho tracejado indica painéis sobrepostos; painel fora do canvas ganha aviso e o botão Trazer para dentro. Clique direito no computador abre as ações; Enquadrar mostra tudo."
  };
  curTab = "m";
  TABS.forEach(function (w) {
      document.getElementById("tab-" + w).addEventListener("click", function () { showTab(w); });
    });
  try { var mm = localStorage.getItem("ledmap-modo-end"); if (MODOS.indexOf(mm) >= 0) modoEnd = mm; } catch (e) {}
  // sem processador no projeto, o Sinal começa por ele; depois abre no último passo usado
  document.getElementById("tab-x").addEventListener("click", function () { showTab(palcosState().processadores.length ? modoEnd : "o"); });
  var gt = document.getElementById("gab-top");
  if (gt) gt.addEventListener("click", function () { showTab("g"); });
  // a barra de modos no topo de cada modo
  MODOS.forEach(function (w) {
    var topo = document.querySelector("#view-" + w + " .of-topo");
    if (!topo) return;
    var seg = document.createElement("div"); seg.className = "seg modos"; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Passos do Sinal");
    PASSOS.forEach(function (m, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = (i + 1) + " · " + NOME_MODO[m]; b.setAttribute("data-modo", m);
      b.addEventListener("click", function () { showTab(m); });
      seg.appendChild(b);
    });
    topo.insertBefore(seg, topo.firstChild);
  });
}

export { curTab };
