/* ===== CONFIGURAÇÃO DO NEGÓCIO E MEDIÇÃO — [LTT TRANSFER] =====
   Placeholders prontos: preencher cada valor quando a conta/ID existir.
   Enquanto estiver vazio (""), NENHUMA chamada externa é feita para aquele
   serviço e o site funciona normalmente. IDs são próprios deste projeto —
   nunca reutilizar IDs de outros projetos. */
const CONFIG = {
  brand: "LTT Transfer Executivo",
  /* WhatsApp: link curto oficial (ex.: "https://wa.link/xxxxxxx").
     Se preenchido, tem prioridade e a mensagem+TAG vai em ?text=.
     Atenção: o encurtador precisa preservar o parâmetro text. */
  whatsappShortLink: "https://wa.me/555193040323", // link curto wa.me (Eduardo, 2026-12-11)
  whatsappNumber: "555193040323",  // fallback wa.me (DDI+DDD+número, sem o 9 extra)
  ga4Id: "G-M4MZ0XWV3G", // GA4 próprio (Eduardo, 2026-12-11) — Google Tag direta no site
  gtmId: "GTM-TS3CQJHG", // GTM próprio (Eduardo, 2026-12-11) — dataLayer/eventos, sem GA4 no contêiner
  sentryLoaderKey: "7dc5b340c9c15152aa5f4371386b0c7c", // chave pública do Loader Script (Eduardo, 2026-12-11)
};

/* ===== Medição e erros: carrega cada serviço só com o valor real no CONFIG ===== */
window.dataLayer = window.dataLayer || [];
(function loadIntegrations(){
  const addScript = (src, attrs) => {
    const j=document.createElement("script"); j.async=true; j.src=src;
    if (attrs) Object.entries(attrs).forEach(([k,v]) => j.setAttribute(k,v));
    document.head.appendChild(j); return j;
  };
  /* Causa raiz 2026-12-11: o contêiner GTM publicado não contém a tag
     GA4 G-M4MZ0XWV3G, então suprimir o gtag direto zerava a coleta.
     Correção mínima: GTM segue para dataLayer/eventos e a Google Tag
     GA4 carrega direto no site, uma única vez. NÃO adicionar outra
     Google Tag GA4 com o mesmo ID dentro do GTM enquanto isto estiver
     ativo; se um dia a tag migrar para o GTM, remover este bloco direto. */
  if (CONFIG.gtmId && !window.__lttGtmLoaded) {
    window.__lttGtmLoaded = true;
    window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});
    addScript("https://www.googletagmanager.com/gtm.js?id="+encodeURIComponent(CONFIG.gtmId));
  }
  if (CONFIG.ga4Id && !window.__lttGa4Configured) {
    window.__lttGa4Configured = true;
    window.__lttDirectGa4 = true;
    window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
    gtag("js",new Date());
    gtag("config",CONFIG.ga4Id);
    addScript("https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(CONFIG.ga4Id));
  }
  if (CONFIG.sentryLoaderKey) {
    /* Error monitoring enxuto via Loader Script configurado no painel:
       sem Session Replay, profiling ou feedback widget no código. */
    window.sentryOnLoad = function(){
      Sentry.init({tracesSampleRate:0.1,
        replaysSessionSampleRate:0, replaysOnErrorSampleRate:0,
        profilesSampleRate:0,
        beforeSend:event=>{
          const txt=JSON.stringify(event);
          return /github_pat_|ghp_|Bearer\s/i.test(txt) ? null : event;
        }});
    };
    addScript("https://js.sentry-cdn.com/"+
      encodeURIComponent(CONFIG.sentryLoaderKey)+".min.js",
      {crossorigin:"anonymous"});
  }
})();

/* ===== Origem first-touch (UTM/gclid) para a TAG e para a métrica ===== */
(function captureOrigin(){
  const params = new URLSearchParams(location.search);
  const keys = ["utm_source","utm_medium","utm_campaign","gclid"];
  const found = {};
  keys.forEach(k => { if (params.get(k)) found[k] = params.get(k); });
  try {
    let atual = null;
    try { atual = JSON.parse(sessionStorage.getItem("ltt_origin") || "null"); }
    catch(e) { atual = null; }
    if (Object.keys(found).length &&
        !(atual && typeof atual === "object" && !Array.isArray(atual))) {
      sessionStorage.setItem("ltt_origin", JSON.stringify(found));
    }
  } catch(e){ /* storage bloqueado não pode matar CTA/form/menu */ }
})();
/* Corte por code points: slice por code units cortava emoji na posição
   60 e encodeURIComponent lançava URIError, matando menu/form/PWA. */
const semSurrogateSolto = v => String(v || "")
  .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
const limpaTag = v => [...semSurrogateSolto(v).replace(/[|\]\[\r\n]/g, "")]
  .slice(0, 60).join("");
function originTag(){
  try {
    const o = originParams();
    if (o.utm_source) return "|" + limpaTag(o.utm_source) +
      (o.utm_medium ? "/" + limpaTag(o.utm_medium) : "");
    if (o.gclid) return "|google/cpc";
  } catch(e){}
  return "";
}
function originParams(){
  try {
    const o = JSON.parse(sessionStorage.getItem("ltt_origin") || "{}");
    return o && typeof o === "object" && !Array.isArray(o) ? o : {};
  } catch(e){ return {}; }
}

/* ===== CTA metrificável: evento + TAG na mensagem ===== */
const ultimoLeadEm = {};
function trackCta(location){
  const agora = Date.now();
  if (agora - (ultimoLeadEm[location] || 0) < 1500)
    return false; /* double-tap no mesmo CTA não duplica lead */
  ultimoLeadEm[location] = agora;
  const o = originParams();
  const payload = {
    event: "click_whatsapp",
    cta_location: location,
    page_route: document.body.dataset.route || "home",
    utm_source: o.utm_source || "",
    utm_medium: o.utm_medium || "",
    utm_campaign: o.utm_campaign || ""
  };
  window.dataLayer.push(payload);
  /* Um clique = um click_whatsapp no dataLayer (GTM) + um generate_lead
     direto no GA4. Não criar tag GA4 de generate_lead no GTM para este
     mesmo clique enquanto o direto estiver ativo. */
  if (window.__lttDirectGa4 && typeof gtag === "function") {
    const {event, ...params} = payload;
    gtag("event", "generate_lead", {...params, transport_type:"beacon"});
  }
  return true;
}
function whatsLink(location, message){
  const tag = "[LTT-WEB|" + (document.body.dataset.route || "home") + "|" + location + originTag() + "]";
  const text = encodeURIComponent(message + " " + tag);
  if (CONFIG.whatsappShortLink) {
    const sep = CONFIG.whatsappShortLink.includes("?") ? "&" : "?";
    return CONFIG.whatsappShortLink + sep + "text=" + text;
  }
  return "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + text;
}
const MSG_POR_ROTA = {
  "rota-poa-gramado": "Olá! Vim pelo site e quero um orçamento de transfer do Aeroporto POA para Gramado.",
  "rota-gramado-poa": "Olá! Vim pelo site e quero um orçamento de transfer de Gramado para o Aeroporto POA.",
  "servicos": "Olá! Vim pelo site e quero um orçamento de transfer Aeroporto POA ↔ Gramado, ida e volta.",
  "guia-como-ir": "Olá! Vim pelo guia do site e quero um orçamento de transfer do Aeroporto POA para Gramado.",
  "guia-voo-poa": "Olá! Vim pelo guia do site e quero um orçamento de transfer do Aeroporto POA para Gramado.",
  "guia-gramado": "Olá! Vim pelo guia de Gramado do site e quero um orçamento de transfer Aeroporto POA ↔ Gramado."
};
const DEFAULT_MSG = MSG_POR_ROTA[document.body.dataset.route] ||
  "Olá! Vim pelo site e quero um orçamento de transfer Aeroporto POA ↔ Gramado.";
document.querySelectorAll("[data-cta]").forEach(el => {
  const loc = el.dataset.cta;
  if (el.tagName === "A") el.href = whatsLink(loc, DEFAULT_MSG);
  /* Botão submit do formulário: quem conta é o submit (1 lead), não o
     clique genérico — antes contava click_whatsapp/generate_lead 2x. */
  if (el.type === "submit") return;
  el.addEventListener("click", () => trackCta(loc));
});

/* ===== Formulário que monta a mensagem do WhatsApp ===== */
document.getElementById("swap")?.addEventListener("click", () => {
  const o = document.getElementById("origem"), d = document.getElementById("destino");
  [o.value, d.value] = [d.value, o.value];
});
const dataInput=document.getElementById("data");
if (dataInput) dataInput.min=new Date().toLocaleDateString("en-CA"); // hoje, fuso local (YYYY-MM-DD)
document.getElementById("quote-form")?.addEventListener("submit", e => {
  e.preventDefault();
  if (document.getElementById("origem").value === document.getElementById("destino").value) {
    alert("Origem e destino estão iguais. Confira a rota antes de enviar.");
    document.getElementById("destino").focus();
    return;
  }
  const v = id => [...semSurrogateSolto(document.getElementById(id).value)
    .replace(/[\r\n\[\]]/g, " ")].slice(0, 120).join("").trim();
  /* sem injeção de linha/TAG falsa e sem URL gigante por nome/hora */
  const hoje = new Date().toLocaleDateString("en-CA");
  const dataReal = /^\d{4}-\d{2}-\d{2}$/.test(v("data")) &&
    new Date(v("data") + "T12:00:00Z").toISOString().slice(0, 10) === v("data");
  if (v("data") && (!dataReal || v("data") < hoje)) {
    alert("A data escolhida já passou. Confira a data da viagem.");
    document.getElementById("data").focus();
    return;
  }
  const data = v("data") ? v("data").split("-").reverse().join("/") : "a definir";
  const linhas = [
    "Olá! Vim pelo site e quero um orçamento de transfer.",
    "Rota: " + v("origem") + " → " + v("destino"),
    "Data: " + data + (v("hora") ? " · " + v("hora") : ""),
    "Passageiros: " + v("passageiros") + " · Bagagem: " + v("bagagem")
  ];
  if (v("nome")) linhas.push("Nome: " + v("nome"));
  if (!trackCta("formulario")) return; /* submit repetido não duplica */
  window.open(whatsLink("formulario", linhas.join("\n")), "_blank", "noopener");
});

/* ===== Cache (Service Worker): imagens/assets cache-first, HTML network-first ===== */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

/* ===== PWA: opção de instalar o app (só mobile) =====
   Android/Chrome: captura beforeinstallprompt e dispara o prompt nativo.
   iOS/Safari: sem esse evento — instrução curta de Tela de Início.
   Dispensa lembrada por 30 dias; nunca em standalone nem desktop. */
(function installApp(){
  const DISMISS_KEY = "ltt_install_dismissed_until";
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches
    || window.navigator.standalone === true;
  const isMobile = window.matchMedia("(max-width: 900px)").matches
    && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isStandalone || !isMobile) return;
  try {
    if (Date.now() < Number(localStorage.getItem(DISMISS_KEY) || 0)) return;
  } catch(e){}
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let deferredPrompt = null;
  let banner = null;
  let iosTimer = null;
  let promptEmUso = false;
  const dispensado = () => {
    try { return Date.now() < Number(localStorage.getItem(DISMISS_KEY) || 0); }
    catch(e){ return false; }
  };

  function dismiss(){
    try { localStorage.setItem(DISMISS_KEY, String(Date.now() + 30*24*60*60*1000)); } catch(e){}
    hide();
  }
  function hide(){ if (banner) { banner.remove(); banner = null; } }
  function show(mode){
    if (banner || dispensado()) return;
    banner = document.createElement("div");
    banner.className = "install-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Instalar o aplicativo LTT Transfer");
    const text = mode === "ios"
      ? "<strong>Instale o app LTT Transfer</strong><span>Toque em Compartilhar e depois em \u201CAdicionar à Tela de Início\u201D.</span>"
      : "<strong>Instale o app LTT Transfer</strong><span>Acesso rápido ao orçamento, direto da tela inicial.</span>";
    banner.innerHTML =
      '<img src="/assets/icon-192.png" alt="" width="44" height="44">' +
      '<div class="install-text">' + text + "</div>" +
      (mode === "prompt"
        ? '<button type="button" class="btn btn-whats install-btn" aria-label="Instalar o aplicativo LTT Transfer">Instalar app</button>'
        : "") +
      '<button type="button" class="install-close" aria-label="Fechar aviso de instalação">&times;</button>';
    document.body.appendChild(banner);
    banner.querySelector(".install-close").addEventListener("click", dismiss);
    const btn = banner.querySelector(".install-btn");
    if (btn) btn.addEventListener("click", async () => {
      if (!deferredPrompt || promptEmUso) return;
      promptEmUso = true;
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice.catch(() => null);
      deferredPrompt = null;
      if (choice && choice.outcome === "accepted") hide(); else dismiss();
    });
  }

  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    deferredPrompt = e;
    show("prompt");
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    if (iosTimer) clearTimeout(iosTimer);
    hide();
  });
  if (isIOS) iosTimer = setTimeout(() => show("ios"), 2500);
})();

/* ===== Menu mobile (hambúrguer) — exceção Eduardo 2026-12-11 15:39 -03 =====
   ≤900px: botão no canto direito do header, inicia fechado; clica expande,
   clica recolhe. Fecha ao clicar num link, fora do header ou com Esc
   (foco volta ao botão). Ao voltar para desktop, fecha. Sem JS, o
   <noscript> do header mantém os links acessíveis. */
(function menuMobile(){
  const header = document.querySelector("header");
  const toggle = header && header.querySelector(".menu-toggle");
  const nav = document.getElementById("nav-principal");
  if (!header || !toggle || !nav) return;
  const isOpen = () => header.classList.contains("nav-open");
  function setOpen(open){
    header.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  }
  toggle.addEventListener("click", () => setOpen(!isOpen()));
  nav.addEventListener("click", e => { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("click", e => {
    if (isOpen() && !header.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && isOpen()) { setOpen(false); toggle.focus(); }
  });
  const desktop = window.matchMedia("(min-width: 901px)");
  const onChange = e => { if (e.matches) setOpen(false); };
  if (desktop.addEventListener) desktop.addEventListener("change", onChange);
  else if (desktop.addListener) desktop.addListener(onChange);
})();
