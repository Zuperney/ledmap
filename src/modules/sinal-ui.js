import { groups, gname } from "./core.js";
import { sinalState, setSinal, setMaxPortas, resumoScreens, usoProcessadores, limiteTxt, onSinal, autoState, setAuto, distribuirAuto, compararEstrategias, kmsg, twoStep, vjState, setVJ, genlockState, setGenlock } from "./cabeamento.js";
import { sugerirProcessador } from "./processadores.js";
import { preencherSelectProc, ligarSelectProc, abrirProcessadores, preencherSelectBackup, escolherBackup } from "./proc-ui.js";
import { abrirHub } from "./hub-ui.js";
import { tiles } from "./core.js";
import { capSugerida, limitePx, limpaSinal } from "./sinal.js";
import { nf } from "./core.js";

let escopo = "";
const $ = function (id) { return document.getElementById(id); };
const NOME_ESTRATEGIA = { continuo: "Contínuo", linha: "Linha", coluna: "Coluna", bloco: "Bloco" };

// Assistente de distribuição: tabela das quatro estratégias com a recomendada marcada. "Usar" só escolhe a estratégia;
// aplicar continua sendo o Distribuir (que pede confirmação).
function mostrarComparacao(r) {
    var box = $("ka-comp-res");
    box.textContent = "";
    box.hidden = false;
    if (!r.gabinetes) { box.appendChild(Object.assign(document.createElement("p"), { className: "hint", textContent: "Não há gabinetes livres nesse escopo (portas travadas ficam de fora)." })); return; }
    var cab = document.createElement("p"); cab.className = "hint";
    cab.textContent = r.gabinetes + " gabinetes · mínimo pela área: " + r.minimo + (r.minimo === 1 ? " porta" : " portas") + (r.oc ? " · overclock ligado" : "");
    box.appendChild(cab);
    // painel lateral é estreito: carga mínima e máxima numa coluna só, saltos só se alguma estratégia tiver, e o nome da
    // estratégia é o botão que a escolhe (a marcada é a que está em uso)
    var comSaltos = r.resultados.some(function (x) { return x.saltos > 0; });
    var tb = document.createElement("table"), hd = tb.createTHead().insertRow();
    [["Estratégia", "clique no nome para escolher"], ["Portas", "acima do limite entre parênteses"], ["Carga", "da porta mais vazia à mais cheia"], ["<50%", "portas com menos da metade da carga"]].concat(comSaltos ? [["Saltos", "cabos atravessando vão"]] : []).forEach(function (h) {
      var th = document.createElement("th"); th.textContent = h[0]; th.title = h[1]; hd.appendChild(th);
    });
    var corpo = tb.createTBody(), atual = autoState().estrategia;
    r.resultados.forEach(function (x) {
      var tr = corpo.insertRow(), rec = x.estrategia === r.recomendada, uso = x.estrategia === atual;
      if (rec) tr.className = "rec";
      var bt = document.createElement("button");
      bt.type = "button"; bt.className = "ka-nome";
      bt.textContent = (rec ? "★ " : "") + NOME_ESTRATEGIA[x.estrategia];
      bt.setAttribute("aria-pressed", String(uso));
      bt.title = uso ? "Estratégia em uso" : "Usar " + NOME_ESTRATEGIA[x.estrategia] + " (o Distribuir aplica)";
      bt.addEventListener("click", function () {
        if (uso) return;
        $("ka-estrategia").value = x.estrategia;
        $("ka-estrategia").dispatchEvent(new Event("change", { bubbles: true }));
        mostrarComparacao(r);
        kmsg("Estratégia " + NOME_ESTRATEGIA[x.estrategia] + " escolhida. Clique em Distribuir para aplicar.");
      });
      tr.insertCell().appendChild(bt);
      var carga = Math.round(x.cargaMin * 100) + "–" + Math.round(x.cargaMax * 100) + "%";
      [x.portas + (x.excede ? " (" + x.excede + ")" : ""), carga, String(x.abaixo50)].concat(comSaltos ? [String(x.saltos)] : []).forEach(function (v) { tr.insertCell().textContent = v; });
    });
    box.appendChild(tb);
    if (r.recomendada) {
      var p = document.createElement("p"); p.className = "hint";
      p.textContent = "Recomendada: " + NOME_ESTRATEGIA[r.recomendada] + " (" + r.motivo + "). Nada foi aplicado: escolha pelo nome e use Distribuir.";
      box.appendChild(p);
    }
  }

function cfgEscopo() { var st = sinalState(); return escopo ? (st.sinalScreens[escopo] || st.sinal) : st.sinal; }

function preencherAuto() {
    var sel = $("ka-escopo"), v = sel.value || "*";
    sel.textContent = "";
    [["*", "Todos os painéis"]].concat(groups.map(function (g) { return [g.id, "Screen: " + gname(g)]; })).concat([["_", "Painéis sem Screen"]], tiles.map(function (t) { return ["t:" + t.id, "Só o painel " + t.id + " · " + t.name]; })).forEach(function (a) {
      var o = document.createElement("option"); o.value = a[0]; o.textContent = a[1]; sel.appendChild(o);
    });
    sel.value = Array.prototype.some.call(sel.options, function (o) { return o.value === v; }) ? v : "*";
    $("ka-canto").value = autoState().corner;
    $("ka-sentido").value = autoState().routing;
    $("ka-estrategia").value = autoState().estrategia;
    $("ka-ordem").value = autoState().ordem;
    if (document.activeElement !== $("ka-salto")) $("ka-salto").value = autoState().salto;
  }

function preencherEscopo() {
    var sel = $("ks-escopo"), v = escopo;
    sel.textContent = "";
    var o = document.createElement("option"); o.value = ""; o.textContent = "Padrão do projeto"; sel.appendChild(o);
    groups.forEach(function (g) { var x = document.createElement("option"); x.value = g.id; x.textContent = gname(g); sel.appendChild(x); });
    if (v && !groups.some(function (g) { return g.id === v; })) v = "";
    escopo = v; sel.value = v;
  }

export function atualizarSinal() {
    preencherEscopo();
    preencherAuto();
    var st = sinalState(), c = cfgEscopo(), tem = !!(escopo && st.sinalScreens[escopo]);
    if (document.activeElement !== $("ks-bits")) $("ks-bits").value = c.bits;
    if (document.activeElement !== $("ks-hz")) $("ks-hz").value = c.hz;
    if (document.activeElement !== $("ks-cap")) $("ks-cap").value = c.cap || "";
    if (document.activeElement !== $("ks-margem")) $("ks-margem").value = c.margem;
    $("ks-cap").placeholder = "auto: " + nf(capSugerida(c.bits));
    $("ks-padrao").hidden = !tem;
    var aviso = c.cap > 0 || c.bits === 8 || c.bits === 10 ? "" : " Para " + c.bits + " bits o valor é uma estimativa proporcional; confira no datasheet do processador e, se precisar, preencha o campo manualmente.";
    var folga = c.margem < 100 ? " Acima de " + nf(Math.floor(limitePx(c) * c.margem / 100)) + " px (" + c.margem + "%) a porta fica em Alerta: sem folga para trocar um gabinete ou subir a taxa de quadros." : " Margem em 100%: sem alerta, só o limite.";
    $("ks-info").textContent = (escopo && !tem ? "Esta Screen usa o padrão do projeto. " : "") + "Capacidade: " + nf(limitePx(c)) + " px por porta a " + c.hz + " Hz, " + c.bits + " bits." + folga + aviso;
    $("ks-max").value = st.maxPortas;
    $("ks-vj").checked = vjState();
    $("ks-genlock").checked = genlockState();
    $("ks-res").textContent = limiteTxt() + " px/porta";
    // uma linha por Screen: portas pelo limite dela (o do processador ou o máximo manual), a escolha do processador e,
    // sem processador, a sugestão do catálogo (pelo maior entre o mínimo de área e as portas em uso)
    var box = $("ks-lista"), uso = {};
    box.textContent = "";
    usoProcessadores().forEach(function (u) { uso[u.id] = u; });
    resumoScreens(groups).forEach(function (x) {
      var u = x.processador ? uso[x.processador] : null, ruim = u ? u.problemas.length > 0 : x.min > x.max || x.usadas + x.bkPortas > x.max;
      var d = document.createElement("div");
      d.className = "srow" + (ruim ? " bad" : "");
      var a = document.createElement("span"); a.textContent = x.nome + " · " + nf(x.px) + " px";
      var b = document.createElement("b"); b.textContent = x.usadas + (x.bkPortas ? " + " + x.bkPortas + " de backup" : "") + " em uso · mín. " + x.min + " de " + x.max + " · " + x.livres + (x.livres === 1 ? " livre" : " livres") + (ruim ? " ⚠" : "");
      b.title = "Portas livres ficam de reserva (backup de porta, gabinete extra, troca de última hora)." + (x.proc ? " Limite do " + x.proc.nome + (x.proc.reserva ? ", sem as " + x.proc.reserva + " de reserva" : "") + "." : " Limite: o máximo manual.");
      d.appendChild(a); d.appendChild(b);
      if (x.id) {
        var linha = document.createElement("div"); linha.className = "sproc";
        var sel = document.createElement("select"); sel.setAttribute("aria-label", "Processador da Screen " + x.nome);
        var sug = x.processador ? null : sugerirProcessador({ portas: Math.max(x.min, x.usadas), w: x.w, h: x.h });
        preencherSelectProc(sel, x.processador);
        ligarSelectProc(sel, x.id, function () { return sug; });
        linha.appendChild(sel);
        if (sug) {
          var bs = document.createElement("button"); bs.type = "button"; bs.className = "lnk";
          bs.textContent = "Sugestão: " + sug.descricao;
          bs.title = "O menor do catálogo para " + Math.max(x.min, x.usadas) + " portas e o retângulo de " + x.w + " × " + x.h + " px. Clique para criar e ligar à Screen.";
          bs.addEventListener("click", function () { abrirProcessadores({ paraScreen: x.id, sugestao: sug }); });
          linha.appendChild(bs);
        }
        d.appendChild(linha);
        // backup de porta (backup.js): o modo e quantos gabinetes uma falha apaga
        var lb = document.createElement("div"); lb.className = "sproc";
        var sb = document.createElement("select"); sb.setAttribute("aria-label", "Backup de porta da Screen " + x.nome);
        preencherSelectBackup(sb, x.backup, x.processador);
        sb.addEventListener("change", function () { escolherBackup(x.id, sb.value); });
        lb.appendChild(sb); d.appendChild(lb);
        if (x.usadas || x.backup) { var pb = document.createElement("p"); pb.className = "sbk"; pb.textContent = x.backupTxt; d.appendChild(pb); }
        if (u && u.problemas.length) { var pr = document.createElement("p"); pr.className = "sprob"; pr.textContent = u.problemas.map(function (p) { return p.texto; }).join(" "); d.appendChild(pr); }
      }
      box.appendChild(d);
    });
  }

function aplicar() {
    var c = limpaSinal({ bits: $("ks-bits").value, hz: $("ks-hz").value, cap: $("ks-cap").value, margem: $("ks-margem").value });
    setSinal(escopo, c);
  }

export function init() {
  $("ks-escopo").addEventListener("change", function (e) { escopo = e.target.value; atualizarSinal(); });
  ["ks-bits", "ks-hz", "ks-cap", "ks-margem"].forEach(function (id) { $(id).addEventListener("change", aplicar); });
  Array.prototype.forEach.call(document.querySelectorAll(".presets button"), function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        var i = $(b.parentNode.getAttribute("data-for"));
        i.value = b.textContent;
        i.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
  $("ks-max").addEventListener("change", function (e) { setMaxPortas(e.target.value); });
  $("ks-procs").addEventListener("click", function () { abrirProcessadores(); });
  $("ks-hub").addEventListener("click", function () { abrirHub(); });
  $("ks-genlock").addEventListener("change", function (e) { setGenlock(e.target.checked); });
  $("ks-vj").addEventListener("change", function (e) { setVJ(e.target.checked); kmsg(e.target.checked ? "Palco com VJ: cada processador precisa de programa, load-in e preview (Processadores e entradas…)." : ""); });
  $("ks-padrao").addEventListener("click", function () { setSinal(escopo, null); });
  ["ka-canto", "ka-sentido", "ka-estrategia", "ka-ordem", "ka-salto"].forEach(function (id) { $(id).addEventListener("change", function () { setAuto({ corner: $("ka-canto").value, routing: $("ka-sentido").value, estrategia: $("ka-estrategia").value, ordem: $("ka-ordem").value, salto: $("ka-salto").value }); }); });
  // a comparação vale para o escopo e a configuração de quando foi feita: mudou, some (a estratégia não conta, a comparação cobre as quatro)
  ["ka-escopo", "ka-canto", "ka-sentido", "ka-ordem", "ka-salto"].forEach(function (id) { $(id).addEventListener("change", function () { $("ka-comp-res").hidden = true; }); });
  $("ka-comp").addEventListener("click", function () { mostrarComparacao(compararEstrategias($("ka-escopo").value)); });
  twoStep($("ka-go"), "Distribuir", "Confirmar: substitui as rotas", function () {
      var r = distribuirAuto($("ka-escopo").value);
      var extra = (r.travadas ? " " + r.travadas + (r.travadas === 1 ? " porta travada ficou" : " portas travadas ficaram") + " como estava." : "") +
        (r.pequenas ? " " + r.pequenas + (r.pequenas === 1 ? " porta ficou" : " portas ficaram") + " com poucos gabinetes (a forma obriga ou vale ajustar à mão)." : "") +
        (r.saltos ? " " + r.saltos + (r.saltos === 1 ? " salto de vão." : " saltos de vão.") : "");
      kmsg(r.aviso && !r.portas ? r.aviso : r.portas + " portas criadas para " + r.gabinetes + " gabinetes." + extra + (r.aviso ? " " + r.aviso : ""));
    });
  onSinal(atualizarSinal);
  atualizarSinal();
}
