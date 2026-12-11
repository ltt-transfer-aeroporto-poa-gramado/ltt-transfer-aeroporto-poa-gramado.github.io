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
  whatsappShortLink: "",            // [PLACEHOLDER] link curto do Eduardo
  whatsappNumber: "55XXXXXXXXXXX",  // [PLACEHOLDER] fallback wa.me (DDI+DDD+número)
  ga4Id: "",          // [PLACEHOLDER] GA4 próprio — formato "G-XXXXXXXXXX"
  gtmId: "",          // [PLACEHOLDER] GTM próprio — formato "GTM-XXXXXXX"
  sentryDsn: "",      // [PLACEHOLDER] Sentry próprio — DSN do projeto browser
  metaPixelId: "",    // [PLACEHOLDER] Meta Pixel próprio — só dígitos
  clarityId: "",      // [PLACEHOLDER] Microsoft Clarity — ID do projeto
  adsenseClient: ""   // [PLACEHOLDER] AdSense — formato "ca-pub-0000000000000000"
};

/* ===== Medição e erros: carrega cada serviço só com o valor real no CONFIG ===== */
window.dataLayer = window.dataLayer || [];
(function loadIntegrations(){
  const addScript = src => {
    const j=document.createElement("script"); j.async=true; j.src=src;
    document.head.appendChild(j); return j;
  };
  if (CONFIG.gtmId) {
    window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});
    addScript("https://www.googletagmanager.com/gtm.js?id="+encodeURIComponent(CONFIG.gtmId));
  } else if (CONFIG.ga4Id) {
    addScript("https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(CONFIG.ga4Id));
    window.gtag=function(){window.dataLayer.push(arguments);};
    gtag("js",new Date()); gtag("config",CONFIG.ga4Id);
  }
  if (CONFIG.sentryDsn) {
    const m = CONFIG.sentryDsn.match(/^https:\/\/([^@]+)@/);
    if (m) {
      window.sentryOnLoad = function(){
        Sentry.init({dsn:CONFIG.sentryDsn, tracesSampleRate:0.1,
          beforeSend:event=>{
            const txt=JSON.stringify(event);
            return /github_pat_|ghp_|Bearer\s/i.test(txt) ? null : event;
          }});
      };
      addScript("https://js.sentry-cdn.com/"+encodeURIComponent(m[1])+".min.js");
    }
  }
  if (CONFIG.metaPixelId) {
    window.fbq=window.fbq||function(){(window.fbq.queue=window.fbq.queue||[]).push(arguments);};
    addScript("https://connect.facebook.net/en_US/fbevents.js");
    fbq("init",CONFIG.metaPixelId); fbq("track","PageView");
  }
  if (CONFIG.clarityId) {
    window.clarity=window.clarity||function(){(window.clarity.q=window.clarity.q||[]).push(arguments);};
    addScript("https://www.clarity.ms/tag/"+encodeURIComponent(CONFIG.clarityId));
  }
  if (CONFIG.adsenseClient) {
    const j=addScript("https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="
      +encodeURIComponent(CONFIG.adsenseClient));
    j.crossOrigin="anonymous";
  }
})();

/* ===== Origem first-touch (UTM/gclid) para a TAG e para a métrica ===== */
(function captureOrigin(){
  const params = new URLSearchParams(location.search);
  const keys = ["utm_source","utm_medium","utm_campaign","gclid"];
  const found = {};
  keys.forEach(k => { if (params.get(k)) found[k] = params.get(k); });
  if (Object.keys(found).length && !sessionStorage.getItem("ltt_origin")) {
    sessionStorage.setItem("ltt_origin", JSON.stringify(found));
  }
})();
function originTag(){
  try {
    const o = JSON.parse(sessionStorage.getItem("ltt_origin") || "{}");
    if (o.utm_source) return "|" + o.utm_source + (o.utm_medium ? "/" + o.utm_medium : "");
    if (o.gclid) return "|google/cpc";
  } catch(e){}
  return "";
}
function originParams(){
  try { return JSON.parse(sessionStorage.getItem("ltt_origin") || "{}"); }
  catch(e){ return {}; }
}

/* ===== CTA metrificável: evento + TAG na mensagem ===== */
function trackCta(location){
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
  if (typeof gtag === "function") gtag("event", "generate_lead", payload);
  if (typeof fbq === "function") fbq("track", "Lead", {content_name: location});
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
const DEFAULT_MSG = "Olá! Vim pelo site e quero um orçamento de transfer Aeroporto POA ↔ Gramado.";
document.querySelectorAll("[data-cta]").forEach(el => {
  const loc = el.dataset.cta;
  if (el.tagName === "A") el.href = whatsLink(loc, DEFAULT_MSG);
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
  const v = id => document.getElementById(id).value.trim();
  const data = v("data") ? v("data").split("-").reverse().join("/") : "a definir";
  const linhas = [
    "Olá! Vim pelo site e quero um orçamento de transfer.",
    "Rota: " + v("origem") + " → " + v("destino"),
    "Data: " + data + (v("hora") ? " · " + v("hora") : ""),
    "Passageiros: " + v("passageiros") + " · Bagagem: " + v("bagagem")
  ];
  if (v("nome")) linhas.push("Nome: " + v("nome"));
  trackCta("formulario");
  window.open(whatsLink("formulario", linhas.join("\n")), "_blank", "noopener");
});

/* ===== Cache (Service Worker): imagens/assets cache-first, HTML network-first ===== */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
