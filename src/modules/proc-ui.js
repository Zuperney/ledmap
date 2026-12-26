// Processadores do projeto (Fase 3 do roadmap, F2): aba com a lista, o catálogo de modelos e a ficha, e a escolha do processador de cada
// Screen (painel Sinal do Cabeamento e aba Screen). O catálogo e as contas ficam em processadores.js. Na série H, os
// cartões de cada slot se montam na vista do Montador (serie-h.js e serie-h-ui.js).
import { groups, groupById, save, nf, tiles } from "./core.js";
import { colocarNaScreen } from "./screen-cartao.js";
import { twoStep, renderCabling, vjState, setBackup, usoProcessadores, resumoScreens } from "./cabeamento.js";
import { desenhoBackup } from "./backup.js";
import { TIPOS, ORIGENS, PAPEIS, tipoPorId, proximoIdEntrada, nomeEntrada, verificarEntradas, MAX_ENTRADAS } from "./entradas.js";
import { fluxoDasEntradas } from "./fluxo.js";
import { sinalState } from "./cabeamento.js";
import { palcosState, setProcessadores, proximoIdProcessador, onProcessadores } from "./palcos.js";
import { CATALOGO, modeloPorId, limpaProcessador, resolver } from "./processadores.js";
import { slotsIniciais, migrarSlots, derivar, textoMontagem } from "./serie-h.js";
import { abrirMontador, fecharMontador, soltarEscolha, mostrarAviso } from "./serie-h-ui.js";
import { pmsg } from "./exportar.js";
import { curTab, showTab, aoMudarAba } from "./abas.js";
import { estadoDoProcessador } from "./equip-paineis.js";
import { equipDoModelo } from "./equip-ui.js";

// slotsForm: os cartões da série H no formulário (gravados só no Salvar); modeloForm: o modelo de quando foram montados
var abrindo = false, atual = null, paraScreen = "", abaAnterior = "m", ents = [], prev = "", slotsForm = null, modeloForm = "", foraMsg = "";
function $(id) { return document.getElementById(id); }
// vistas da ficha: "lista" (nada aberto), "form" (a ficha) ou "rack" (o Montador, que ocupa a aba toda, sem a lista)
function vista(v) {
  if (v === true) v = "form"; else if (v === false) v = "lista";
  $("proc-vazio").hidden = v !== "lista"; $("proc-v-form").hidden = v !== "form"; $("proc-v-rack").hidden = v !== "rack";
  $("proc-wrap").classList.toggle("so-ficha", v === "rack");
  if (v !== "rack") fecharMontador();
}
function lista() { return palcosState().processadores; }
// Screens ligadas ao processador; as que só têm o backup nele aparecem como "backup de …"
function screensDe(id) {
  return groups.filter(function (g) { return g.processador === id || (g.backup === id && g.processador !== id); }).map(function (g) { var n = g.name.trim() || "Sem nome"; return g.processador === id ? n : "backup de " + n; });
}

// ---- escolha por Screen ----
export const NOVO = "__novo";

// opções de um <select> de processador: nenhum (limite manual), os do projeto e "+ Novo processador…"
export function preencherSelectProc(sel, valor) {
  sel.textContent = "";
  function op(v, t) { var o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); }
  op("", "Nenhum (máximo manual)");
  lista().forEach(function (p) { var r = resolver(p); op(p.id, r ? r.nome + (r.nome !== r.descricao ? " (" + r.modelo.modelo + ")" : "") : (p.nome || p.modelo) + " (modelo desconhecido)"); });
  op(NOVO, "+ Novo processador…");
  sel.value = valor && lista().some(function (p) { return p.id === valor; }) ? valor : "";
}

// select do backup de porta de uma Screen (backup.js): sem backup, loop no mesmo processador ou loop em outro
export function preencherSelectBackup(sel, valor, procDaScreen) {
  sel.textContent = "";
  function op(v, t) { var o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); }
  op("", "Sem backup de porta");
  op("mesmo", procDaScreen ? "Backup: loop no mesmo processador" : "Backup: loop nas portas livres");
  lista().forEach(function (p) { if (p.id === procDaScreen) return; var r = resolver(p); op(p.id, "Backup: loop no " + (r ? r.nome : p.nome || p.modelo)); });
  sel.value = valor && (valor === "mesmo" || lista().some(function (p) { return p.id === valor && p.id !== procDaScreen; })) ? valor : "";
}

export function escolherBackup(gid, modo) {
  var g = groupById(gid);
  if (!g) return;
  setBackup(g, modo);
  save();
  renderCabling();
  avisarScreens();
}

export function escolherProcessador(gid, pid) {
  var g = groupById(gid);
  if (!g) return;
  if (pid) g.processador = pid; else delete g.processador;
  save();
  renderCabling();
  avisarScreens();
}

// select de processador de uma Screen (gid: o id, ou uma função que devolve o id da hora): escolher grava; "+ Novo"
// abre a janela já com a sugestão, se houver
export function ligarSelectProc(sel, gid, sugestao) {
  var gidDe = typeof gid === "function" ? gid : function () { return gid; };
  sel.addEventListener("change", function () {
    var id = gidDe(), g = groupById(id);
    if (!g) return;
    if (sel.value === NOVO) { preencherSelectProc(sel, g.processador); abrirProcessadores({ paraScreen: id, sugestao: sugestao && sugestao() }); return; }
    escolherProcessador(id, sel.value);
  });
}

let ouvintesScreens = [];
export function onScreensProc(fn) { ouvintesScreens.push(fn); }
function avisarScreens() { ouvintesScreens.forEach(function (fn) { fn(); }); }

// ---- janela ----
function desenharLista() {
  var box = $("proc-lista");
  box.textContent = "";
  $("proc-g-proj").textContent = "Neste projeto (" + lista().length + ")";
  desenharBackup();
  lista().forEach(function (p) {
    var r = resolver(p), b = document.createElement("button");
    b.type = "button"; b.className = "grow" + (atual && atual.id === p.id ? " sel" : "");
    var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = r ? r.nome : (p.nome || p.modelo);
    var sb = document.createElement("span"); sb.className = "sb";
    var usa = screensDe(p.id);
    sb.textContent = r ? (r.nome !== r.descricao ? r.descricao + " · " : "") + r.portas + " portas" + (r.reserva ? " (" + r.reserva + " de reserva)" : "") + " · " + nf(r.capacidade) + " px" + (r.entradas.length ? " · " + r.entradas.length + (r.entradas.length === 1 ? " entrada" : " entradas") : "") + (usa.length ? " · " + usa.join(", ") : " · sem Screen neste palco")
      : "Modelo fora do catálogo desta versão: as Screens dele usam o máximo manual.";
    nm.appendChild(sb); b.appendChild(nm);
    b.addEventListener("click", function () { editar(p); });
    var li = document.createElement("div"); li.className = "gv-linha"; li.appendChild(b);
    box.appendChild(li);
  });
  if (!box.children.length) { var e = document.createElement("p"); e.className = "empty"; e.textContent = "Nenhum processador ainda. Sem processador, cada Screen usa o máximo manual de portas do painel Sinal."; box.appendChild(e); }
}

// backup de porta de cada Screen, escolhido aqui (é o mesmo dado do painel do Endereçamento), com o desenho da ligação
function desenharBackup() {
  var box = $("proc-backup"), telas = resumoScreens(groups).filter(function (x) { return x.id; });
  box.textContent = "";
  $("proc-g-bk").hidden = !telas.length || !lista().length;
  if ($("proc-g-bk").hidden) return;
  var nome = function (p) { var r = resolver(p); return r ? r.nome : p.nome || p.modelo; };
  telas.forEach(function (x) {
    var d = document.createElement("div"); d.className = "bk-card";
    var t = document.createElement("strong"); t.textContent = x.nome; d.appendChild(t);
    var outros = lista().filter(function (p) { return p.id !== x.processador; });
    var modo = x.backup, emOutro = !!modo && modo !== "mesmo";
    var ops = document.createElement("div"); ops.className = "bk-ops";
    function op(rot, ligado, valor, desligado) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = rot; b.disabled = !!desligado;
      b.setAttribute("aria-pressed", String(ligado));
      b.addEventListener("click", function () { escolherBackup(x.id, valor); desenharLista(); });
      ops.appendChild(b);
    }
    // "em outro" começa pelo processador sem Screen própria (o que costuma estar ali de reserva)
    var livre = outros.filter(function (p) { return !groups.some(function (g) { return g.processador === p.id; }); })[0] || outros[0];
    op("Sem backup", !modo, "");
    op("No mesmo", modo === "mesmo", "mesmo");
    op("Em outro", emOutro, emOutro ? modo : livre ? livre.id : "", !livre);
    d.appendChild(ops);
    if (emOutro && outros.length > 1) {
      var sel = document.createElement("select"); sel.setAttribute("aria-label", "Processador de backup da Screen " + x.nome);
      outros.forEach(function (p) { var o = document.createElement("option"); o.value = p.id; o.textContent = nome(p); sel.appendChild(o); });
      sel.value = modo;
      sel.addEventListener("change", function () { escolherBackup(x.id, sel.value); desenharLista(); });
      d.appendChild(sel);
    }
    var bk = emOutro ? lista().filter(function (p) { return p.id === modo; })[0] : null;
    var fig = document.createElement("div");
    fig.innerHTML = desenhoBackup(modo, x.proc ? x.proc.nome : "Processador", bk ? nome(bk) : "");
    d.appendChild(fig);
    var p = document.createElement("p"); p.textContent = x.backupTxt + (livre ? "" : " Para ligar o backup em outro, adicione um segundo processador."); d.appendChild(p);
    box.appendChild(d);
  });
}

// catálogo de modelos (só leitura): "Usar" adiciona um processador com aquele modelo
function desenharModelos() {
  var box = $("proc-modelos");
  box.textContent = "";
  $("proc-g-mod").textContent = "Modelos (" + CATALOGO.length + ")";
  CATALOGO.forEach(function (m) {
    var li = document.createElement("div"); li.className = "gv-linha";
    var b = document.createElement("div"); b.className = "grow";
    var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = m.fabricante + " " + m.modelo;
    var sb = document.createElement("span"); sb.className = "sb";
    sb.textContent = m.grupo === "vx" ? "Tudo-em-um · " + m.portas + " portas · " + nf(m.capacidade) + " px · máx. " + m.maxW + " × " + m.maxH + " px"
      : "Série H, modular · até " + m.cartoesMax + " cartões de saída";
    nm.appendChild(sb); b.appendChild(nm); li.appendChild(b);
    var u = document.createElement("button"); u.type = "button"; u.className = "btn"; u.textContent = "Usar";
    u.title = "Adiciona este modelo ao projeto";
    u.addEventListener("click", function () { usarModelo(m.id); });
    li.appendChild(u);
    box.appendChild(li);
  });
}

// "Usar" já grava o processador (antes só abria a ficha, e sair sem Salvar perdia a escolha); a ficha abre para ajuste.
// Vindo de uma Screen ("+ Novo processador…"), grava, liga à Screen e volta.
function usarModelo(id) {
  var antes = lista().map(function (x) { return x.id; });
  editar(null, { modelo: id, cartao: null, cartoes: 1 });
  salvar();
  var novo = lista().filter(function (x) { return antes.indexOf(x.id) < 0; })[0];
  if (novo && curTab === "o") editar(novo);
}

function preencherModelos() {
  var sel = $("pr-modelo");
  sel.textContent = "";
  [["vx", "Tudo-em-um (VX)"], ["h", "Série H (modular, por cartão)"]].forEach(function (gr) {
    var og = document.createElement("optgroup"); og.label = gr[1];
    CATALOGO.filter(function (m) { return m.grupo === gr[0]; }).forEach(function (m) {
      var o = document.createElement("option"); o.value = m.id; o.textContent = m.fabricante + " " + m.modelo + (m.grupo === "vx" ? " · " + m.portas + " portas" : " · até " + m.cartoesMax + " cartões de saída");
      og.appendChild(o);
    });
    sel.appendChild(og);
  });
}

// ---- cartões da série H (Montador) ----
// Ao trocar de modelo no formulário: de um H para outro, os cartões passam para o novo chassi (o que não couber é
// avisado); de um VX para um H, o chassi começa com um cartão de saída LED.
function slotsParaModelo(m) {
  foraMsg = "";
  if (!m || m.grupo !== "h") { slotsForm = null; modeloForm = m ? m.id : ""; return; }
  if (modeloForm === m.id && slotsForm) return;
  if (slotsForm) {
    var mg = migrarSlots(m, slotsForm);
    slotsForm = mg.slots;
    if (mg.fora.length) foraMsg = "Não couberam no " + m.modelo + ": " + mg.fora.map(function (c) { return c.n; }).join(", ") + ".";
  } else slotsForm = slotsIniciais(m, null, 1);
  modeloForm = m.id;
}

function abrirRack() {
  var m = modeloPorId($("pr-modelo").value);
  if (!m || m.grupo !== "h") return;
  $("pr-rack-tit").textContent = "Cartões do " + m.modelo;
  vista("rack");
  abrirMontador($("pr-rack"), m, slotsForm, function (s) { slotsForm = s; foraMsg = ""; });
}
function rackPronto() {
  var m = modeloPorId($("pr-modelo").value);
  if (m && !derivar(m, slotsForm).cartoes) { mostrarAviso("Coloque pelo menos um cartão de saída LED: é dele que saem as portas do processador."); return; }
  vista("form"); ficha();
  $("pr-montar").focus();
}

function lerForm() {
  return limpaProcessador({ id: atual ? atual.id : proximoIdProcessador(), nome: $("pr-nome").value, modelo: $("pr-modelo").value, slots: slotsForm, reserva: $("pr-reserva").value, entradas: ents, preview: prev });
}

// ---- entradas de vídeo (F6): editadas aqui, gravadas com o processador ao salvar ----
function opcoesSel(sel, lista, valor) {
  sel.textContent = "";
  lista.forEach(function (o) { var e = document.createElement("option"); e.value = o.id; e.textContent = o.nome; sel.appendChild(e); });
  sel.value = valor;
}
function desenharEntradas() {
  var box = $("pr-entradas");
  box.textContent = "";
  ents.forEach(function (e) {
    var row = document.createElement("div"); row.className = "pr-erow";
    var rot = document.createElement("input");
    rot.type = "text"; rot.maxLength = 40; rot.autocomplete = "off"; rot.value = e.rotulo; rot.placeholder = nomeEntrada(Object.assign({}, e, { rotulo: "" }));
    rot.setAttribute("aria-label", "Nome da entrada");
    rot.addEventListener("input", function () { e.rotulo = rot.value; preencherPreview(); });
    var tipo = document.createElement("select"), orig = document.createElement("select"), pap = document.createElement("select");
    tipo.setAttribute("aria-label", "Tipo da entrada"); orig.setAttribute("aria-label", "Origem do sinal"); pap.setAttribute("aria-label", "Papel da entrada");
    opcoesSel(tipo, TIPOS, e.tipo); opcoesSel(orig, ORIGENS, e.origem); opcoesSel(pap, PAPEIS, e.papel);
    tipo.addEventListener("change", function () { e.tipo = tipo.value; ficha(); });
    orig.addEventListener("change", function () { e.origem = orig.value; });
    pap.addEventListener("change", function () { e.papel = pap.value; rot.placeholder = nomeEntrada(Object.assign({}, e, { rotulo: "" })); preencherPreview(); ficha(); });
    var del = document.createElement("button");
    del.type = "button"; del.className = "btn pr-edel"; del.textContent = "×"; del.title = "Tirar esta entrada";
    del.addEventListener("click", function () { ents = ents.filter(function (x) { return x !== e; }); if (prev === e.id) prev = ""; desenharEntradas(); ficha(); });
    // sinal da fonte e saída dela (verificar fluxo): resolução × entrada, Hz × tela e adaptador
    function num(campo, ph, rot2, passo) {
      var i = document.createElement("input");
      i.type = "number"; i.min = "1"; i.step = passo || "1"; i.inputMode = "decimal"; i.placeholder = ph; i.className = "pr-num";
      i.value = e[campo] == null ? "" : String(e[campo]);
      i.setAttribute("aria-label", rot2);
      i.addEventListener("change", function () { e[campo] = i.value === "" ? null : Number(i.value); ficha(); });
      return i;
    }
    var sw = num("w", "largura", "Largura do sinal da fonte em px"), sh = num("h", "altura", "Altura do sinal da fonte em px"), shz = num("hz", "Hz", "Taxa de quadros da fonte em Hz", "0.01");
    var sai = document.createElement("select");
    sai.setAttribute("aria-label", "Saída da fonte");
    opcoesSel(sai, [{ id: "", nome: "Fonte sai no mesmo conector" }].concat(TIPOS.map(function (t) { return { id: t.id, nome: "Fonte sai em " + t.nome }; })), e.saida || "");
    sai.addEventListener("change", function () { e.saida = sai.value; ficha(); });
    var saiBox = document.createElement("div"); saiBox.className = "pr-sai"; saiBox.appendChild(sai);
    var at = document.createElement("label"); at.className = "chk pr-ativo";
    var atc = document.createElement("input"); atc.type = "checkbox"; atc.checked = !!e.ativo;
    atc.addEventListener("change", function () { e.ativo = atc.checked; ficha(); });
    at.appendChild(atc); at.appendChild(document.createTextNode("conversor ativo"));
    var info = document.createElement("small"); info.className = "pr-con"; info.setAttribute("data-ent", e.id);
    row.appendChild(rot); row.appendChild(del); row.appendChild(tipo); row.appendChild(orig); row.appendChild(pap);
    row.appendChild(sw); row.appendChild(sh); row.appendChild(shz); row.appendChild(saiBox); row.appendChild(at); row.appendChild(info);
    box.appendChild(row);
  });
  if (!ents.length) { var p = document.createElement("p"); p.className = "empty"; p.textContent = "Nenhuma entrada. Liste o que chega no processador (programa, load-in, câmeras) e de onde vem."; box.appendChild(p); }
  $("pr-ent-add").disabled = ents.length >= MAX_ENTRADAS;
  preencherPreview();
}
function preencherPreview() {
  var sel = $("pr-preview");
  opcoesSel(sel, [{ id: "", nome: "Nenhuma" }].concat(ents.map(function (e) { return { id: e.id, nome: nomeEntrada(e) + " · " + tipoPorId(e.tipo).nome }; })), ents.some(function (e) { return e.id === prev; }) ? prev : "");
  sel.disabled = !ents.length;
}
function novaEntrada(campos) {
  var e = Object.assign({ id: proximoIdEntrada(ents), tipo: "hdmi", rotulo: "", origem: "sala", papel: "" }, campos);
  ents.push(e);
  return e;
}

function ficha() {
  var m = modeloPorId($("pr-modelo").value);
  $("pr-h").hidden = !m || m.grupo !== "h";
  var p = lerForm(), r = resolver(p), box = $("pr-ficha");
  box.textContent = "";
  desenharMontagem(m, r);
  if (!r) { desenharEquip(m, null); return; }
  function linha(t) { var d = document.createElement("div"); d.textContent = t; box.appendChild(d); }
  linha(r.descricao + ": " + r.portas + " portas" + (r.reserva ? " (" + r.uteis + " para uso, " + r.reserva + " de reserva)" : "") + " · " + nf(r.capacidade) + " px" + (r.maxW ? " · máx. " + r.maxW + " × " + r.maxH + " px" : ""));
  if (r.cartao) linha("Cartão: " + r.cartao.nome + ", " + nf(r.cartao.capacidade) + " px e máx. " + r.cartao.maxW + " × " + r.cartao.maxH + " px por cartão. " + r.cartao.fibra);
  else linha("Fibra: " + m.fibra);
  if (!r.montagem) linha("Entradas: " + m.entradas.join(", ") + ".");
  var porTipo = r.conectores ? TIPOS.filter(function (t) { return r.conectores[t.id]; }).map(function (t) { return r.conectores[t.id] + " " + t.nome; }).join(", ") : "";
  $("pr-ent-info").textContent = (r.montagem ? (porTipo ? "Pelos cartões de entrada: " + porTipo + "." : "Nenhum cartão de entrada no chassi: monte os cartões para ter onde ligar as fontes.")
    : r.conectores ? "Pela ficha: " + porTipo + "."
    : "Série H: as entradas dependem dos cartões de entrada instalados (" + m.entradas[0] + ").") + " A origem diz de onde o sinal sai; cada origem vira um ponto da cadeia de sinal no Caderno.";
  // taxas das telas que usam este processador no palco aberto (Hz da fonte × tela)
  var st = sinalState(), hzT = atual ? groups.filter(function (g) { return g.processador === atual.id; }).map(function (g) { return (st.sinalScreens[g.id] || st.sinal).hz; }) : [st.sinal.hz];
  var fx = fluxoDasEntradas(r, { hzTelas: hzT }), pe = verificarEntradas(r, { vj: vjState() }).concat(fx.problemas);
  $("pr-ent-err").textContent = pe.map(function (x) { return x.texto; }).join(" ");
  desenharEquip(m, r, fx, pe);
  Array.prototype.forEach.call(document.querySelectorAll("#pr-entradas .pr-con"), function (el) {
    var x = fx.porEntrada[el.getAttribute("data-ent")];
    el.textContent = x ? [x.conector && "Conector: " + x.conector, x.adaptador].filter(Boolean).join(" · ") : "";
  });
  linha("Redundância: " + (r.cartao ? r.cartao.redundancia + " " : "") + m.redundancia);
  if (r.pxPorta) linha("Px por porta pela ficha: " + nf(r.pxPorta[8]) + " (8 bits), " + nf(r.pxPorta[10]) + " (10 bits). O cabeamento usa o menor entre esse valor e o do painel Sinal.");
  linha("Fonte: " + m.fonte + ".");
  var usa = atual ? screensDe(atual.id) : [];
  if (usa.length) linha("Usado por: " + usa.join(", ") + ".");
  $("pr-err").textContent = p.reserva >= r.portas ? "A reserva precisa ser menor que as " + r.portas + " portas." : "";
}

// painel traseiro do modelo (equip-ui.js), com as portas acesas pelo uso das Screens do palco aberto (o processador já
// gravado) e as entradas acesas no conector que o fluxo escolheu; o ponto do cabeçalho fica vermelho com erro
function desenharEquip(m, r, fx, pe) {
  var box = $("pr-equip");
  box.textContent = "";
  if (!m) return;
  var uso = r && atual ? usoProcessadores().filter(function (u) { return u.id === atual.id; })[0] : null;
  var erro = function (x) { return x.nivel === "erro"; }, alerta = (pe || []).some(erro) || !!(uso && uso.problemas.some(erro));
  var fr = equipDoModelo(m, slotsForm, r ? estadoDoProcessador(r, uso, fx) : null, alerta);
  if (fr) box.appendChild(fr);
}

// resumo da montagem no formulário (série H): os cartões por slot e os avisos
function desenharMontagem(m, r) {
  var box = $("pr-hres");
  box.textContent = "";
  if (!m || m.grupo !== "h") return;
  var d = derivar(m, slotsForm), t = document.createElement("div");
  t.className = "pr-hcart";
  t.textContent = d.itens.length ? textoMontagem(m, slotsForm) : "Nenhum cartão no chassi.";
  box.appendChild(t);
  var info = document.createElement("div");
  info.className = "pr-hinfo";
  info.textContent = d.entradasUsadas + " de " + d.entradasMax + " slots de entrada · " + d.saidasUsadas + " de " + d.saidasMax + " de saída · cartões: " + String(d.consumo).replace(".", ",") + " W" + (d.pot ? " (o " + m.modelo + " fornece " + d.pot + " W)" : "");
  box.appendChild(info);
  d.avisos.concat(foraMsg ? [foraMsg] : []).forEach(function (a) { var w = document.createElement("div"); w.className = "pr-hav"; w.textContent = a; box.appendChild(w); });
}

function editar(p, sugestao) {
  atual = p || null;
  var base = p || sugestao || { modelo: "vx2000pro" };
  $("proc-tit").textContent = p ? "Processador" : "Novo processador";
  $("pr-modelo").value = modeloPorId(base.modelo) ? base.modelo : "vx2000pro";
  var m = modeloPorId($("pr-modelo").value);
  // série H: os cartões do processador, ou o chassi com os cartões de saída da sugestão (ou dos números antigos)
  slotsForm = null; modeloForm = ""; foraMsg = "";
  if (m.grupo === "h") { slotsForm = base.slots ? Object.assign({}, base.slots) : slotsIniciais(m, base.cartao, base.cartoes); modeloForm = m.id; }
  $("pr-nome").value = p ? p.nome : "";
  $("pr-reserva").value = p ? p.reserva : 0;
  ents = (p && p.entradas || []).map(function (e) { return Object.assign({}, e); });
  prev = p && p.preview || "";
  desenharEntradas();
  $("pr-del").hidden = !p;
  vista(true); ficha();
}

function salvar() {
  var p = lerForm(), r = resolver(p);
  if (!r) { $("pr-err").textContent = "Escolha um modelo."; return; }
  if (r.modelo.grupo === "h" && !p.slots) { $("pr-err").textContent = "Coloque pelo menos um cartão de saída LED (Montar os cartões…)."; return; }
  if (p.reserva >= r.portas) { ficha(); return; }
  var l = lista().filter(function (x) { return x.id !== p.id; }), i = atual ? lista().findIndex(function (x) { return x.id === p.id; }) : -1;
  if (i >= 0) l.splice(i, 0, p); else l.push(p);
  if (!setProcessadores(l)) { $("pr-err").textContent = "Não consegui gravar neste navegador."; return; }
  if (paraScreen) { escolherProcessador(paraScreen, p.id); pmsg(r.nome + " ligado à Screen."); sair(); return; }
  pmsg(r.nome + (atual ? " atualizado." : " adicionado." + ligarSoltos(p.id)));
  atual = null; vista(false); desenharLista();
}

// processador novo define as Screens: os painéis soltos viram uma Screen dele; sem soltos, pega as Screens sem processador
function ligarSoltos(pid) {
  var soltos = tiles.filter(function (t) { return !t.grp; }).map(function (t) { return t.id; });
  if (soltos.length) {
    escolherProcessador(colocarNaScreen(soltos, "__nova"), pid);
    return " " + soltos.length + (soltos.length === 1 ? " painel ligado" : " painéis ligados") + " a ele. Siga para o Endereçamento.";
  }
  var livres = groups.filter(function (g) { return !g.processador && tiles.some(function (t) { return t.grp === g.id; }); });
  livres.forEach(function (g) { escolherProcessador(g.id, pid); });
  return livres.length ? " Ligado às Screens que estavam sem processador." : tiles.length ? " Mova para a Screen dele os painéis que ele vai alimentar." : " Monte os painéis no Palco para ligar a ele.";
}

function excluir() {
  if (!atual) return;
  var id = atual.id, nome = (resolver(atual) || atual).nome;
  setProcessadores(lista().filter(function (x) { return x.id !== id; }));
  var soltas = 0;
  var semBk = 0;
  groups.forEach(function (g) {
    if (g.processador === id) { delete g.processador; soltas++; }
    if (g.backup === id) { delete g.backup; semBk++; } // o backup nele some junto
  });
  if (soltas || semBk) { save(); renderCabling(); avisarScreens(); }
  pmsg(nome + " excluído." + (soltas ? " " + soltas + (soltas === 1 ? " Screen voltou" : " Screens voltaram") + " ao máximo manual." : "") + (semBk ? " " + semBk + (semBk === 1 ? " Screen ficou" : " Screens ficaram") + " sem backup de porta." : ""));
  atual = null; vista(false); desenharLista();
}

// opcoes = { paraScreen: id da Screen que recebe o novo processador, sugestao: { modelo, cartao, cartoes } }
// abre a aba; com paraScreen (vindo do "+ Novo processador…" de uma Screen) já abre a ficha, e ao salvar ou voltar
// retorna à aba de onde veio
export function abrirProcessadores(opcoes) {
  opcoes = opcoes || {};
  paraScreen = opcoes.paraScreen || "";
  if (curTab !== "o") abaAnterior = curTab;
  desenharLista(); desenharModelos();
  abrindo = true; showTab("o"); abrindo = false;
  if (paraScreen) editar(null, opcoes.sugestao);
  else { atual = null; vista(false); }
}
function limparForm() { fecharMontador(); atual = null; paraScreen = ""; slotsForm = null; modeloForm = ""; vista(false); }
// volta à aba de onde veio (processador criado para uma Screen)
function sair() { limparForm(); desenharLista(); showTab(abaAnterior); }

export function init() {
  preencherModelos();
  desenharModelos();
  desenharLista();
  // chegando pelo passo 1 (barra do Sinal, rodapé ou ao abrir o app): lista limpa e em dia
  aoMudarAba(function (w, anterior) {
    if (w !== "o" || anterior === "o" || abrindo) return;
    paraScreen = ""; atual = null; vista(false); desenharLista(); desenharModelos();
  });
  $("pr-modelo").addEventListener("change", function () { slotsParaModelo(modeloPorId($("pr-modelo").value)); ficha(); });
  ["pr-reserva", "pr-nome"].forEach(function (id) { $(id).addEventListener("input", ficha); $(id).addEventListener("change", ficha); });
  $("pr-montar").addEventListener("click", abrirRack);
  $("pr-rack-ok").addEventListener("click", rackPronto);
  twoStep($("pr-rack-limpar"), "Limpar", "Tirar todos os cartões", function () {
    var m = modeloPorId($("pr-modelo").value);
    slotsForm = {};
    abrirMontador($("pr-rack"), m, slotsForm, function (s) { slotsForm = s; foraMsg = ""; });
  });
  $("proc-novo").addEventListener("click", function () { editar(null); });
  // atalhos de qualquer aba: o botão do topo (ao lado dos gabinetes) e o item do menu ⋮
  ["proc-top", "proc-open"].forEach(function (id) { var b = $(id); if (b) b.addEventListener("click", function () { abrirProcessadores(); }); });
  $("pr-ent-add").addEventListener("click", function () { novaEntrada({}); desenharEntradas(); ficha(); var l = $("pr-entradas").querySelectorAll("input"); if (l.length) l[l.length - 1].focus(); });
  $("pr-ent-vj").addEventListener("click", function () {
    if (!ents.some(function (e) { return e.papel === "programa"; })) novaEntrada({ rotulo: "Programa", papel: "programa" });
    var li = ents.filter(function (e) { return e.papel === "loadin"; })[0] || novaEntrada({ rotulo: "Load-in", papel: "loadin" });
    if (!prev) prev = li.id;
    desenharEntradas(); ficha();
  });
  $("pr-preview").addEventListener("change", function () { prev = $("pr-preview").value; ficha(); });
  $("tab-o").addEventListener("click", function () { paraScreen = ""; desenharLista(); desenharModelos(); });
  $("pr-voltar").addEventListener("click", function () { if (paraScreen) { sair(); return; } atual = null; vista(false); desenharLista(); });
  $("pr-ok").addEventListener("click", salvar);
  twoStep($("pr-del"), "Excluir", "Confirmar exclusão", excluir);
  // no Montador, Esc solta o cartão escolhido e, sem escolha, volta ao formulário
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || $("view-o").hidden || $("proc-v-rack").hidden) return;
    e.stopImmediatePropagation();
    if (!soltarEscolha()) rackPronto();
  }, true);
  onProcessadores(function () { if (!$("view-o").hidden && $("proc-v-form").hidden && $("proc-v-rack").hidden) desenharLista(); });
}

