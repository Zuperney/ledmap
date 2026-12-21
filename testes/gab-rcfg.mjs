// Leitor de RCFG (node testes/gab-rcfg.mjs): só px, scan e brilho; nada do arquivo é guardado.
import { lerRcfg } from "../src/modules/gab-rcfg.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Leitor de RCFG");
const xml = (br, extra) => '<?xml version="1.0"?><ScanBoardProperty><Brightness>' + br + '</Brightness><StandardLedModuleProp><ModulePixelCols>42</ModulePixelCols></StandardLedModuleProp>' + (extra == null ? '<ScanType>Scan_7</ScanType><Width>84</Width><Height>84</Height>' : extra) + '</ScanBoardProperty>';

b.igual(lerRcfg(xml(255)), { erro: "", rx: 84, ry: 84, scan: "1/7", brilho: 255 }, "RCFG mínimo: 84×84, scan 1/7, brilho 255");
b.igual(lerRcfg(xml(51)).brilho, 51, "brilho gravado baixo é devolvido");
b.ok(lerRcfg("abc").erro.length > 0, "texto qualquer: erro");
b.ok(lerRcfg("PK\u0003\u0004zip").erro.indexOf("descompacte") >= 0, "ZIP (.rcfgx): pede para descompactar");
b.ok(lerRcfg(xml(255, "<ScanType>Scan_7</ScanType>")).erro.length > 0, "sem Width e Height: erro");
b.ok(lerRcfg(xml(255, "<Width>0</Width><Height>84</Height>")).erro.length > 0, "largura zero: erro");

b.fim();
