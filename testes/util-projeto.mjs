// Utilitários das bancadas: lê um projeto JSON (v2) e monta as células que o cabeamento automático recebe.
// Só para painéis sem giro, sem recortes e sem blocos (o caso dos exemplos): x, y = montagem em metros
// (y de cima para baixo, como o quadro do painel no app); ax, ay = canvas do processador em px.
import { readFileSync } from "node:fs";
import { paraV3, palcoPlano } from "../src/modules/modelo.js";

export function lerProjeto(caminho) {
  return JSON.parse(readFileSync(new URL(caminho, import.meta.url), "utf8"));
}

// projeto v3: as bancadas trabalham no palco ativo, no formato plano (o do v2)
function plano(o) { return Number(o.versao) >= 3 ? palcoPlano(paraV3(o)) : o; }

export function celulasDoProjeto(o) {
  o = plano(o);
  const gabs = {};
  (o.gabinetes || []).forEach(g => { gabs[g.id] = g; });
  const out = [];
  for (const e of o.extras) {
    const g = gabs[e.gabinete];
    if (!g) throw new Error("gabinete " + e.gabinete + " sem definição no projeto");
    const cols = Math.round(e.largura / g.mw), rows = Math.round(e.altura / g.mh);
    const tela = (o.telas || []).find(t => t.id === e.id) || {};
    const t = { id: e.id, grp: tela.screen || "", nome: e.nome };
    const y0 = -(e.my + e.altura);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      out.push({
        key: e.id + ":" + c + ":" + r, t,
        x: +(e.mx + c * g.mw).toFixed(4), y: +(y0 + r * g.mh).toFixed(4), z: 0, w: g.mw, h: g.mh,
        ax: e.cx + c * g.rx, ay: e.cy + r * g.ry, aw: g.rx, ah: g.ry
      });
    }
  }
  return out;
}

// caixas dos painéis como o cabeamento monta para os aglomerados: montagem (m) e, em k, o canvas (px)
export function telasDoProjeto(o) {
  o = plano(o);
  const gabs = {};
  (o.gabinetes || []).forEach(g => { gabs[g.id] = g; });
  return o.extras.map(e => {
    const g = gabs[e.gabinete];
    return { id: e.id, x: e.mx, y: -(e.my + e.altura), z: 0, w: e.largura, h: e.altura,
      k: { x: e.cx, y: e.cy, w: Math.round(e.largura / g.mw) * g.rx, h: Math.round(e.altura / g.mh) * g.ry } };
  });
}

// o que a distribuição automática recebe, como no app: células, grupos (mesma Screen e mesmo gabinete) e telas
export function gruposDoProjeto(o) {
  o = plano(o);
  const cells = celulasDoProjeto(o), telas = telasDoProjeto(o), gabDe = {};
  o.extras.forEach(e => { gabDe[e.id] = e.gabinete; });
  const grupos = new Map();
  cells.forEach(c => { const k = c.t.grp + "|" + gabDe[c.t.id]; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(c); });
  return { cells, grupos: [...grupos.values()], telas };
}

export function pixelsTotais(cells) { return cells.reduce((a, c) => a + c.aw * c.ah, 0); }

// bancada mínima: conta falhas e encerra com código 1 se alguma der errado
export function bancada(nome) {
  let falhas = 0;
  return {
    igual(a, b, msg) {
      if (JSON.stringify(a) !== JSON.stringify(b)) { falhas++; console.log("FALHOU:", msg, "→", JSON.stringify(a), "esperado", JSON.stringify(b)); }
    },
    ok(cond, msg) { if (!cond) { falhas++; console.log("FALHOU:", msg); } },
    fim() {
      if (falhas) { console.log(nome + ": " + falhas + " falha(s)."); process.exit(1); }
      console.log(nome + ": tudo certo.");
    }
  };
}
