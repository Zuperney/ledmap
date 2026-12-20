// Leitor mínimo de RCFG (XML da NovaStar, .rcfg): só os pixels do gabinete, o scan e o brilho gravado.
// O resto (gamma, calibração, registradores) não interessa ao Led Map e nada do arquivo é guardado. Sem DOM.
function campo(t, nome) {
  var m = new RegExp("<" + nome + ">\\s*([^<]*?)\\s*</" + nome + ">").exec(t);
  return m ? m[1] : null;
}

export function lerRcfg(texto) {
  var t = typeof texto === "string" ? texto : "";
  if (t.slice(0, 2) === "PK") return { erro: "Este arquivo é um .rcfgx (ZIP). Para importar, descompacte-o e use o .rcfg de dentro." };
  if (t.indexOf("<ScanBoardProperty") < 0) return { erro: "O arquivo não é um RCFG da NovaStar." };
  var rx = Number(campo(t, "Width")), ry = Number(campo(t, "Height"));
  if (!(rx >= 1 && rx <= 4096 && ry >= 1 && ry <= 4096)) return { erro: "O RCFG não traz largura e altura do gabinete (Width e Height)." };
  var sc = /^Scan_(\d+)$/.exec(campo(t, "ScanType") || "");
  var br = Number(campo(t, "Brightness"));
  return { erro: "", rx: Math.round(rx), ry: Math.round(ry), scan: sc ? "1/" + sc[1] : "", brilho: isFinite(br) && campo(t, "Brightness") !== null ? br : 255 };
}
