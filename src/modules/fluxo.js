// Verificar o fluxo de sinal (Fase 4 do roadmap). Puro: sem DOM e sem armazenamento, testado em testes/fluxo.mjs.
//
// Quatro conferências, com os números das fichas da NovaStar (processadores.js, portasEntrada dos VX):
// - resolução × entrada: o sinal da fonte (w × h @ hz) cabe no conector (largura e altura máximas, banda = o maior
//   w × h × hz dos exemplos da ficha, taxas aceitas quando a ficha lista). As entradas do mesmo tipo são distribuídas
//   pelos conectores, do sinal mais pesado para o conector de mais banda (HDMI 2.0 antes de HDMI 1.3);
// - adaptador: a saída da fonte e a entrada do processador; HDMI e DVI passam com adaptador passivo, DisplayPort para
//   HDMI ou DVI só se a saída for DP++, o resto pede conversor ativo;
// - Hz da fonte × tela: taxa diferente faz o processador repetir ou perder quadros;
// - genlock: mais de um processador no palco sem sync comum deixa as telas fora de fase entre si (todos os VX e a
//   série H têm GENLOCK IN).
import { tipoPorId, nomeEntrada } from "./entradas.js";

function fmtHz(hz) { return String(hz).replace(".", ","); }
export function sinalTxt(e) { return e.w + "×" + e.h + (e.hz ? "@" + fmtHz(e.hz) + " Hz" : ""); }

// banda do conector em px/s (o maior exemplo da ficha); null sem número na ficha
export function bandaConector(c) {
  if (!c || !c.exemplos || !c.exemplos.length) return null;
  return c.exemplos.reduce(function (a, x) { return Math.max(a, x[0] * x[1] * x[2]); }, 0);
}

function limiteTxt(c) {
  return c.nome + " (até " + c.w + "×" + c.h + "@" + c.hz + " Hz" + (c.maxW > c.w || c.maxH > c.h ? "; largura até " + c.maxW + ", altura até " + c.maxH : "") + ")";
}

// o sinal da entrada cabe no conector? Sem resolução na entrada ou sem número na ficha, cabe (não há o que conferir).
export function cabeNoConector(c, e) {
  var banda = bandaConector(c);
  if (!banda || !e.w || !e.h) return { cabe: true, motivo: "" };
  var hz = e.hz || 60;
  if (e.w > c.maxW) return { cabe: false, motivo: "largura de " + e.w + " px passa de " + c.maxW };
  if (e.h > c.maxH) return { cabe: false, motivo: "altura de " + e.h + " px passa de " + c.maxH };
  if (e.w * e.h * hz > banda) return { cabe: false, motivo: "banda acima do conector" };
  if (e.hz && c.taxas && !c.taxas.some(function (t) { return Math.abs(t - e.hz) < 0.01; })) return { cabe: false, motivo: fmtHz(e.hz) + " Hz não está nas taxas aceitas" };
  return { cabe: true, motivo: "" };
}

// adaptador entre a saída da fonte e a entrada do processador
export function compatSaida(saida, tipo, ativo) {
  if (!saida || saida === tipo) return { nivel: null, texto: "", nota: "" };
  var de = tipoPorId(saida).nome, para = tipoPorId(tipo).nome;
  if (ativo) return { nivel: null, texto: "", nota: de + " → " + para + " com conversor ativo" };
  var par = [saida, tipo].sort().join("-");
  if (par === "dvi-hdmi") return { nivel: null, texto: "", nota: "adaptador passivo " + de + " → " + para + " (o DVI não leva áudio)" };
  if (saida === "dp" && (tipo === "hdmi" || tipo === "dvi")) return { nivel: "alerta", texto: de + " para " + para + " com adaptador passivo só funciona se a saída for DP++ (dual-mode); senão, use conversor ativo.", nota: "adaptador passivo, se a saída for DP++" };
  return { nivel: "erro", texto: de + " para " + para + " precisa de conversor ativo (marque na entrada quando houver).", nota: "" };
}

// Fluxo das entradas de um processador resolvido. opcoes = { hzTelas: [Hz das telas que ele alimenta] }.
// Devolve { porEntrada: { id: { conector, adaptador } }, problemas: [{ nivel, texto }] }.
export function fluxoDasEntradas(r, opcoes) {
  var porEntrada = {}, probs = [], ents = (r && r.entradas) || [];
  ents.forEach(function (e) { porEntrada[e.id] = { conector: "", adaptador: "" }; });
  // distribuição pelos conectores (só VX, onde a ficha dá os conectores)
  if (r && r.portasEntrada) {
    var tipos = {};
    ents.forEach(function (e) { (tipos[e.tipo] = tipos[e.tipo] || []).push(e); });
    Object.keys(tipos).forEach(function (t) {
      var vagas = [];
      r.portasEntrada.filter(function (c) { return c.tipo === t; }).forEach(function (c) { for (var i = 0; i < c.qtd; i++) vagas.push({ c: c, livre: true }); });
      vagas.sort(function (a, b) { return (bandaConector(b.c) || 0) - (bandaConector(a.c) || 0); });
      var peso = function (e) { return e.w && e.h ? e.w * e.h * (e.hz || 60) : 0; };
      tipos[t].slice().sort(function (a, b) { return peso(b) - peso(a); }).forEach(function (e) {
        var v = vagas.filter(function (x) { return x.livre && cabeNoConector(x.c, e).cabe; })[0];
        if (v) { v.livre = false; porEntrada[e.id].conector = v.c.nome; return; }
        if (!vagas.some(function (x) { return x.livre; })) return; // mais entradas que conectores: a contagem (entradas.js) já aponta
        var nome = nomeEntrada(e);
        if (vagas.some(function (x) { return cabeNoConector(x.c, e).cabe; })) {
          probs.push({ nivel: "erro", texto: nome + " (" + sinalTxt(e) + "): as entradas " + tipoPorId(t).nome + " que levam esse sinal já estão ocupadas; sobrou " + vagas.filter(function (x) { return x.livre; }).map(function (x) { return limiteTxt(x.c); })[0] + "." });
        } else {
          var melhor = vagas[0].c;
          probs.push({ nivel: "erro", texto: nome + " (" + sinalTxt(e) + ") não cabe em nenhuma entrada " + tipoPorId(t).nome + " do " + r.modelo.modelo + ": " + cabeNoConector(melhor, e).motivo + " na " + limiteTxt(melhor) + "." });
        }
      });
    });
  }
  ents.forEach(function (e) {
    var nome = nomeEntrada(e), a = compatSaida(e.saida, e.tipo, e.ativo);
    porEntrada[e.id].adaptador = a.nota;
    if (a.nivel) probs.push({ nivel: a.nivel, texto: nome + ": " + a.texto });
    if (!e.hz) return;
    var hzT = ((opcoes && opcoes.hzTelas) || []).filter(function (h, i, l) { return l.indexOf(h) === i; });
    hzT.forEach(function (ht) {
      var d = Math.abs(e.hz - ht);
      if (d < 0.005) return;
      probs.push({ nivel: "alerta", texto: d < 0.1
        ? nome + " a " + fmtHz(e.hz) + " Hz e a tela a " + fmtHz(ht) + " Hz: um quadro repetido ou perdido a cada " + Math.round(1 / d) + " s. Use a mesma taxa na fonte ou genlock."
        : nome + " a " + fmtHz(e.hz) + " Hz e a tela a " + fmtHz(ht) + " Hz: o processador converte a taxa e repete ou perde quadros (movimento trepidando). Use a mesma taxa na fonte." });
    });
  });
  return { porEntrada: porEntrada, problemas: probs };
}

// genlock do palco: n = processadores em uso, ligado = sync comum marcado
export function verificarGenlock(n, ligado) {
  if (n < 2 || ligado) return [];
  return [{ nivel: "alerta", texto: n + " processadores no palco sem genlock: as telas trocam de quadro em momentos diferentes e saem de fase entre si. Ligue o mesmo sinal de sync na entrada GENLOCK de todos." }];
}
