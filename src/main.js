import "./styles/reset.css";
import "./styles/themes.css";
import "./styles/base.css";
import "./styles/compact.css";
import "./styles/shell.css";
import "./styles/polimento.css";
import { iniciarTemas } from "./themes.js";
// dentro do Electron a janela não tem moldura (ver electron/main.cjs): a barra de cima vira a barra de título
if (/Electron/.test(navigator.userAgent)) document.documentElement.classList.add("app-janela");
import { init as init_core } from "./modules/core.js";
import { init as init_rig } from "./modules/rig.js";
import { init as init_canvas } from "./modules/canvas.js";
import { init as init_tabela } from "./modules/tabela.js";
import { init as init_screens } from "./modules/screens.js";
import { init as init_canvas_edicao } from "./modules/canvas-edicao.js";
import { init as init_visor } from "./modules/visor.js";
import { init as init_cabeamento } from "./modules/cabeamento.js";
import { init as init_sinal_ui } from "./modules/sinal-ui.js";
import { init as init_rig_cabos } from "./modules/rig-cabos.js";
import { init as init_exportar } from "./modules/exportar.js";
import { init as init_projeto } from "./modules/projeto.js";
import { init as init_abas } from "./modules/abas.js";
import { init as init_rig_edicao } from "./modules/rig-edicao.js";
import { init as init_telas } from "./modules/telas.js";
import { init as init_historico } from "./modules/historico.js";
import { init as init_projeto_ui } from "./modules/projeto-ui.js";
import { init as init_gaveta } from "./modules/gaveta.js";
import { init as init_ui } from "./modules/ui.js";
import { init as init_config } from "./modules/config.js";
import { init as init_passo } from "./modules/passo.js";
import { init as init_eletrica } from "./modules/eletrica.js";
import { init as init_seletor } from "./modules/seletor.js";
import { init as init_composicao } from "./modules/composicao.js";
import { init as init_gab_ui } from "./modules/gab-ui.js";
import { init as init_proc_ui } from "./modules/proc-ui.js";
import { init as init_hub_ui } from "./modules/hub-ui.js";
import { init as init_palcos_ui } from "./modules/palcos-ui.js";
import { init as init_rig_cartao } from "./modules/rig-cartao.js";
import { init as init_menu_contexto } from "./modules/menu-contexto.js";
import { init as init_screen_cartao } from "./modules/screen-cartao.js";
import { init as init_vistas } from "./modules/vistas.js";
import { init as init_campos } from "./modules/campos.js";
import { init as init_palco } from "./modules/palco.js";
import { init as init_duplicar } from "./modules/duplicar.js";
import { init as init_desenhar } from "./modules/desenhar.js";
import { init as init_multivista } from "./modules/multivista.js";
import { init as init_blocos_ui } from "./modules/blocos-ui.js";
import { init as init_caderno } from "./modules/caderno.js";
import { init as init_canvas_ui } from "./modules/canvas-ui.js";
import { init as init_arquivo } from "./modules/arquivo.js";

init_core();
init_rig();
init_canvas();
init_tabela();
init_screens();
init_canvas_edicao();
init_canvas_ui();
init_arquivo();
init_visor();
init_cabeamento();
init_rig_cabos();
init_sinal_ui();
init_exportar();
init_projeto();
init_abas();
init_rig_edicao();
init_telas();
init_historico();
init_projeto_ui();
init_gaveta();
init_eletrica();
init_composicao();
init_gab_ui();
init_proc_ui();
init_hub_ui();
init_rig_cartao();
init_menu_contexto();
init_screen_cartao();
init_duplicar();
init_desenhar();
init_vistas();
init_campos();
init_palco();
init_ui();
init_config();
init_passo();
init_palcos_ui(); // depois do ui: o menu já tem o abrir e fechar, e o projeto pendente já foi aplicado

iniciarTemas();

// só no build publicado: no servidor de desenvolvimento o cache do service worker serve código velho
if (import.meta.env.PROD && "serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
  window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
}
init_seletor();
init_multivista(); // depois das vistas: o botão entra no fim da barra lateral
init_blocos_ui();
init_caderno();
