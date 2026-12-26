// Vários palcos (Fase 3 do roadmap, F1): o seletor de palco na barra de cima. Trocar, criar, duplicar, renomear, excluir
// e trazer o palco de outro arquivo. Toda troca é montar o projeto v3 com outro palco ativo e aplicar (applyProject):
// se os painéis ou o canvas mudam, o app grava e recarrega, como no Importar.
import { buildProject, applyProject } from "./projeto.js";
import { palcosState, renomearAtivo, onPalcos } from "./palcos.js";
import { comPalcoAtivo, novoPalco, duplicarPalco, excluirPalco, anexarProjeto } from "./modelo.js";
import { tiles, CW, CH } from "./core.js";
import { GABINETES } from "./gabinetes.js";
import { kflush, twoStep } from "./cabeamento.js";
import { KEY_REOPEN } from "./telas.js";
import { curTab } from "./abas.js";
import { fitM } from "./rig.js";
import { clearMulti } from "./canvas-edicao.js";
import { pmsg } from "./exportar.js";

function $(id) { return document.getElementById(id); }
function atual() { kflush(); return buildProject(); }
function fecharMenu() { $("pal-m").hidden = true; }

// aplica o projeto com o palco escolhido. Se o app recarregar, volta na mesma aba e mostra a mensagem depois.
function aplicar(o3, msg) {
  var r;
  try { r = applyProject(o3); }
  catch (e) { pmsg(e.message); return; }
  if (/recarregando/.test(String(r))) {
    try { localStorage.setItem(KEY_REOPEN, curTab || "m"); localStorage.setItem("ledmap-msg", msg); } catch (e) {}
    pmsg(r);
    return;
  }
  fitM(); clearMulti();
  pmsg(msg);
}

function nomeDe(o3, id) { var p = o3.palcos.filter(function (x) { return x.id === id; })[0]; return p ? p.nome : ""; }

export function atualizar() {
  var st = palcosState(), o3 = null;
  try { o3 = buildProject(); } catch (e) {}
  var palcos = o3 ? o3.palcos : [{ id: st.ativo.id, nome: st.ativo.nome }];
  $("pal-b").textContent = st.ativo.nome + " ▾";
  $("pal-b").title = palcos.length > 1 ? "Palco aberto (" + palcos.length + " no projeto). Trocar, criar, duplicar ou excluir" : "Palcos do projeto: criar outro, duplicar ou trazer de um arquivo";
  var box = $("pal-lista");
  box.textContent = "";
  palcos.forEach(function (p) {
    var ativo = p.id === st.ativo.id, b = document.createElement("button");
    b.type = "button"; b.className = "mi pal-i";
    b.setAttribute("aria-pressed", String(ativo));
    var n = ativo ? tiles.length : (Array.isArray(p.extras) ? p.extras.length : 0), cv = ativo ? { w: CW, h: CH } : (p.canvas || {});
    var nm = document.createElement("span"); nm.textContent = p.nome;
    var sb = document.createElement("small"); sb.textContent = n + (n === 1 ? " painel" : " painéis") + " · " + cv.w + " × " + cv.h;
    b.appendChild(nm); b.appendChild(sb);
    b.addEventListener("click", function () {
      if (ativo) return;
      fecharMenu();
      aplicar(comPalcoAtivo(atual(), p.id), "Palco " + p.nome + " aberto.");
    });
    box.appendChild(b);
  });
  if (document.activeElement !== $("pal-nome")) $("pal-nome").value = st.ativo.nome;
  $("pal-del").hidden = palcos.length < 2;
}

function renomear() {
  var v = $("pal-nome").value.trim();
  if (!v) { $("pal-nome").value = palcosState().ativo.nome; return; }
  if (v === palcosState().ativo.nome) return;
  if (renomearAtivo(v)) pmsg("Palco renomeado para " + v + ".");
}

function trazer(arquivo) {
  if (!arquivo) return;
  if (arquivo.size > 5 * 1024 * 1024) { pmsg("Arquivo grande demais para ser um projeto."); return; }
  arquivo.text().then(function (txt) {
    var o;
    try { o = JSON.parse(txt); } catch (e) { pmsg("O arquivo não é um JSON válido."); return; }
    var r;
    try { r = anexarProjeto(atual(), o, (o.projeto && o.projeto.nome) || arquivo.name.replace(/\.json$/i, ""), GABINETES); }
    catch (e) { pmsg(e.message); return; }
    aplicar(r.projeto, r.novos.length === 1 ? "Palco " + nomeDe(r.projeto, r.novos[0]) + " trazido de " + arquivo.name + "." : r.novos.length + " palcos trazidos de " + arquivo.name + ".");
  });
}

export function init() {
  $("pal-nome").addEventListener("change", renomear);
  $("pal-nome").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); renomear(); $("pal-nome").blur(); } });
  $("pal-novo").addEventListener("click", function () {
    var o3 = atual(), r = novoPalco(o3, "Palco " + (o3.palcos.length + 1));
    fecharMenu();
    aplicar(r, "Palco " + nomeDe(r, r.palcoAtivo) + " criado, vazio. Use + Painel para montar.");
  });
  $("pal-dup").addEventListener("click", function () {
    var o3 = atual(), r = duplicarPalco(o3, o3.palcoAtivo);
    fecharMenu();
    aplicar(r, "Cópia criada: " + nomeDe(r, r.palcoAtivo) + ".");
  });
  $("pal-trazer").addEventListener("click", function () { $("pal-file").value = ""; $("pal-file").click(); });
  $("pal-file").addEventListener("change", function () { trazer($("pal-file").files[0]); });
  twoStep($("pal-del"), "Excluir este palco", "Confirmar: apaga o palco", function () {
    var o3 = atual(), nome = nomeDe(o3, o3.palcoAtivo), r;
    try { r = excluirPalco(o3, o3.palcoAtivo); } catch (e) { pmsg(e.message); return; }
    fecharMenu();
    aplicar(r, "Palco " + nome + " excluído. Aberto: " + nomeDe(r, r.palcoAtivo) + ".");
  });
  // a lista mostra painéis e canvas de cada palco: refaz ao abrir o menu
  $("pal-b").addEventListener("click", function () { if (!$("pal-m").hidden) atualizar(); });
  onPalcos(atualizar);
  atualizar();
}
