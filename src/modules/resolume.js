// Export para o Resolume Arena: a composição (.avc) no tamanho real, com o BG e uma layer por painel (tamanho e posição
// do painel, uma imagem no tamanho dele), e o preset de Advanced Output (.xml) que leva cada região da composição até o
// canvas do processador. Só texto, sem DOM: testado em testes/resolume.mjs.
// d = { nome, w, h (composição), paineis: [{ nome, x, y, w, h }] (px da composição, y para baixo; o último fica por cima),
//       telas: [{ nome, w, h (canvas do processador), fatias: [{ nome, ent: {x,y,w,h}, sai: {x,y,w,h} }] }] }
var COLUNAS = 9;
// as imagens de cada layer, uma por coluna: os painéis e o cabeamento
export var MAPAS = [{ nome: "Painéis", sufixo: "" }, { nome: "Cabos", sufixo: " - cabos" }];
var VERSAO = '<versionInfo name="Resolume Arena" majorVersion="7" minorVersion="29" microVersion="0" revision="33052"/>';

function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
export function nomeArquivo(t) { return String(t).replace(/[\\\/:*?"<>|&]+/g, "_").trim() || "ledmap"; }

// BG e depois os painéis, na ordem das layers (de baixo para cima)
function camadas(d) {
  return [{ nome: "BG", x: 0, y: 0, w: d.w, h: d.h }].concat(d.paineis).map(function (p, i) {
    return { nome: p.nome, x: p.x, y: p.y, w: p.w, h: p.h, arquivo: (i < 10 ? "0" : "") + i + " - " + nomeArquivo(p.nome) };
  });
}

function ids() { var n = Date.now() * 10; return function () { return String(++n); }; }

function faixa(nome, padrao, valor) {
  return '<ParamRange name="' + nome + '" T="DOUBLE" default="' + padrao + '" value="' + valor + '"><PhaseSourceStatic name="PhaseSourceStatic"/></ParamRange>';
}
function imagem(c, m) { return c.arquivo + MAPAS[m].sufixo + ".png"; }
function parNome(padrao, valor) { return '<Params name="Params"><Param name="Name" T="STRING" default="' + padrao + '" value="' + esc(valor) + '"/></Params>'; }
function mistura(tag, id) {
  return '<ChoosableMixer name="' + tag + '"><VideoMixerStateID uniqueId="' + id() + '"/><RenderPass name="Alpha" type="Alpha" uniqueTypeId="A006" uniqueId="' + id() + '" baseType="Mixer"/></ChoosableMixer>';
}
function transformar(id, x, y) {
  var p = (x ? faixa("Position X", 0, x) : "") + (y ? faixa("Position Y", 0, y) : "");
  return '<RenderPass name="RenderPassChain"><RenderPass storage="0" name="Transform" type="TransformEffect" uniqueTypeId="17122039101699797593" uniqueId="' + id() + '" baseType="Effect">' +
    (p ? '<Params name="Params">' + p + "</Params>" : "") + '<View name="View" bCanBeDisabled="0" bCanBeRemoved="0"/></RenderPass></RenderPass>';
}

export function xmlComposicao(d, pasta) {
  var id = ids(), l = camadas(d), barra = pasta.charAt(0) === "/" ? "/" : "\\";
  var base = pasta.replace(/[\\\/]+$/, "") + barra + "imagens" + barra;
  var layers = l.map(function (c, i) {
    return '<Layer name="Layer" uniqueId="' + id() + '" layerIndex="' + i + '">' + parNome("Layer #", c.nome) +
      '<ClipTransition name="ClipTransition"/><AudioTrack name="AudioTrack"><AudioEffectChain name="AudioEffectChain"/></AudioTrack>' +
      '<VideoTrack name="VideoTrack"><Params name="Params">' + faixa("Opacity", 0.5, 1) + faixa("Width", d.w, c.w) + faixa("Height", d.h, c.h) + "</Params>" +
      // o Resolume conta a posição do centro da composição, com y para baixo
      transformar(id, c.x + c.w / 2 - d.w / 2, c.y + c.h / 2 - d.h / 2) + mistura("Blend", id) + mistura("Transition", id) + "</VideoTrack></Layer>";
  }).join("\n");
  var colunas = "", clips = "";
  for (var k = 0; k < COLUNAS; k++) colunas += '<Column uniqueId="' + id() + '" columnIndex="' + k + '"' + (MAPAS[k] ? ">" + parNome("Column #", MAPAS[k].nome) + "</Column>" : "/>");
  l.forEach(function (c, i) {
    for (var k = 0; k < COLUNAS; k++) {
      var abre = '<Clip name="Clip" uniqueId="' + id() + '" layerIndex="' + i + '" columnIndex="' + k + '"';
      if (!MAPAS[k]) { clips += abre + "/>\n"; continue; }
      var f = esc(base + imagem(c, k));
      clips += abre + '><PreloadData><VideoFile value="' + f + '"/></PreloadData>' + parNome("", c.nome) +
        '<VideoTrack name="VideoTrack"><Params name="Params">' + faixa("Width", c.w, c.w) + faixa("Height", c.h, c.h) + "</Params>" + transformar(id, 0, 0) +
        '<PrimarySource><VideoSource name="VideoSource" width="' + c.w + '" height="' + c.h + '" type="VideoFormatReaderSource"><VideoFormatReaderSource fileName="' + f + '"/></VideoSource></PrimarySource></VideoTrack></Clip>\n';
    }
  });
  var deck = id();
  return '<?xml version="1.0" encoding="utf-8"?>\n<Composition name="Composition" uniqueId="' + id() + '" numDecks="1" currentDeckIndex="0" numLayers="' + l.length + '" numColumns="' + COLUNAS + '" compositionIsRelative="0">\n' +
    VERSAO + '\n<CompositionInfo name="' + esc(d.nome) + '" description="" width="' + d.w + '" height="' + d.h + '"><DeckInfo name="Mapa" id="' + deck + '" closed="0"/></CompositionInfo>\n' +
    parNome("", d.nome) + '\n<VideoTrack name="VideoTrack"><Params name="Params">' + faixa("Width", d.w, d.w) + faixa("Height", d.h, d.h) + "</Params>" + transformar(id, 0, 0) + "</VideoTrack>\n" +
    layers + '\n<Deck name="Deck" uniqueId="' + deck + '" closed="0" numLayers="' + l.length + '" numColumns="' + COLUNAS + '" deckIndex="0">' + colunas + "\n" + clips + "</Deck>\n</Composition>\n";
}

function quina(r) { return [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]].map(function (p) { return '<v x="' + p[0] + '" y="' + p[1] + '"/>'; }).join(""); }

function fatia(f, id) {
  var s = f.sai, grade = "";
  for (var j = 0; j < 4; j++) for (var i = 0; i < 4; i++) grade += '<v x="' + (s.x + s.w * i / 3) + '" y="' + (s.y + s.h * j / 3) + '"/>';
  return '<Slice uniqueId="' + id() + '"><Params name="Common"><Param name="Name" T="STRING" default="Layer" value="' + esc(f.nome) + '"/><Param name="Enabled" T="BOOL" default="1" value="1"/></Params>' +
    '<Params name="Input"><ParamChoice name="Input Source" default="0:1" value="0:1" storeChoices="0"/></Params>' +
    '<InputRect orientation="0">' + quina(f.ent) + '</InputRect><OutputRect orientation="0">' + quina(s) + "</OutputRect>" +
    '<Warper><Params name="Warper"><ParamChoice name="Point Mode" default="PM_LINEAR" value="PM_LINEAR" storeChoices="0"/></Params><BezierWarper controlWidth="4" controlHeight="4"><vertices>' + grade + "</vertices></BezierWarper>" +
    "<Homography><src>" + quina(s) + "</src><dst>" + quina(s) + "</dst></Homography></Warper></Slice>";
}

export function xmlAdvancedOutput(d) {
  var id = ids();
  var telas = d.telas.map(function (t, i) {
    return '<Screen name="' + esc(t.nome) + '" uniqueId="' + id() + '"><Params name="Params"><Param name="Name" T="STRING" default="" value="' + esc(t.nome) + '"/><Param name="Enabled" T="BOOL" default="1" value="1"/></Params>' +
      "<layers>" + t.fatias.map(function (f) { return fatia(f, id); }).join("\n") + "</layers>" +
      '<OutputDevice><OutputDeviceVirtual name="' + esc(t.nome) + '" deviceId="VirtualScreen ' + (i + 1) + '" idHash="' + id() + '" width="' + t.w + '" height="' + t.h + '"><Params name="Params">' +
      faixa("Width", t.w, t.w) + faixa("Height", t.h, t.h) + "</Params></OutputDeviceVirtual></OutputDevice></Screen>";
  }).join("\n");
  return '<?xml version="1.0" encoding="utf-8"?>\n<XmlState name="' + esc(d.nome) + '">\n' + VERSAO + '\n<ScreenSetup name="ScreenSetup"><Params name="ScreenSetupParams"/>\n<CurrentCompositionTextureSize width="' + d.w + '" height="' + d.h + '"/>\n<screens>\n' + telas + "\n</screens>\n</ScreenSetup>\n</XmlState>\n";
}

// arquivos do .zip. pasta = onde o zip será descompactado no computador do Resolume (a composição aponta as imagens por
// caminho completo); pngs = [coluna][layer]: para cada mapa de MAPAS, as imagens na ordem das layers (BG primeiro)
export function pacoteResolume(d, pasta, pngs) {
  var n = nomeArquivo(d.nome);
  var leia = ["Export do Led Map para o Resolume Arena", "",
    "1. Descompacte TUDO em: " + pasta + " (a composição procura as imagens ali).",
    "2. No Arena: Composition > Open > " + n + ".avc. Coluna 1: painéis com o nome. Coluna 2: cabeamento com os números.",
    "   Se as imagens aparecerem faltando, use Relocate e aponte para a pasta \"imagens\" e clique em Fix All, que traz todas de uma vez (o Windows pode não achar o caminho).",
    "3. Copie \"" + n + " - Advanced Output.xml\" para Documentos\\Resolume Arena\\Presets\\Advanced Output.",
    "4. No Arena: Output > Advanced > Preset > " + n + ". Depois escolha em cada Screen a saída (monitor) do processador.", "",
    "Composição: " + d.w + " x " + d.h + " px. " + d.paineis.length + " painéis.", ""].join("\r\n");
  return [{ nome: n + ".avc", dados: xmlComposicao(d, pasta) }, { nome: n + " - Advanced Output.xml", dados: xmlAdvancedOutput(d) }, { nome: "LEIA-ME.txt", dados: leia }]
    .concat([].concat.apply([], MAPAS.map(function (mapa, m) {
      return camadas(d).map(function (c, i) { return { nome: "imagens/" + imagem(c, m), dados: pngs[m][i] }; });
    })));
}
