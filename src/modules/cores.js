// Cor por painel (Entrada, Saída e 3D). Cada painel tem a sua, agrupado ou não.
var PALETA = ["#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#42d4f4", "#f032e6", "#bfef45", "#ffe119", "#469990", "#9a6324", "#800000", "#000075", "#808000", "#fabed4", "#dcbeff"];

// cores = escolhidas à mão: "p:id" do painel; "a:grupo" é de projetos em que o grupo tinha uma cor só
export function corPainel(t, cores) {
  var n = parseInt(String(t.id).replace(/^\D+/, ""), 10) || 0;
  return cores["p:" + t.id] || (t.pn && cores["a:" + t.pn]) || PALETA[(n - 1 + PALETA.length) % PALETA.length];
}

// casa do xadrez em tom escuro? iGrupo = posição do painel no grupo (-1 fora de grupo): os ímpares começam invertidos
export function casaEscura(r, c, iGrupo) { return (r + c + (iGrupo > 0 ? iGrupo : 0)) % 2 === 1; }

// uma cor por gabinete: arco-íris na diagonal do painel (vermelho no canto de cima à esquerda, violeta no oposto)
export function arcoIris(c, r, cols, rows) {
  return "hsl(" + Math.round((c + r) / Math.max(1, cols + rows - 2) * 300) + ", 85%, 50%)";
}
