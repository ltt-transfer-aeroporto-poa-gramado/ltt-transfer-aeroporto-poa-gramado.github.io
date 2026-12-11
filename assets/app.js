/* ===== CONFIGURAÇÃO DO NEGÓCIO (placeholder — trocar antes de publicar) ===== */
const CONFIG = {
  whatsappNumber: "55XXXXXXXXXXX", // [PLACEHOLDER] número oficial do dono
  brand: "LTT Transfer Prime",
  ga4Id: "",  // [PLACEHOLDER] GA4 próprio do projeto
  gtmId: ""   // [PLACEHOLDER] GTM próprio do projeto
};


/* ===== Medição: carrega GA4/GTM somente quando os IDs reais entrarem no CONFIG =====
   Sem ID (placeholder), nenhuma chamada externa é feita; o dataLayer já recebe o evento. */
window.dataLayer = window.dataLayer || [];
(function loadMeasurement(){
  if (CONFIG.gtmId) {
    const j=document.createElement("script"); j.async=true;
    j.src="https://www.googletagmanager.com/gtm.js?id="+encodeURIComponent(CONFIG.gtmId);
    document.head.appendChild(j);
    window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});
  } else if (CONFIG.ga4Id) {
    const j=document.createElement("script"); j.async=true;
    j.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(CONFIG.ga4Id);
    document.head.appendChild(j);
    window.gtag=function(){window.dataLayer.push(arguments);};
    gtag("js",new Date()); gtag("config",CONFIG.ga4Id);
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
}
function whatsLink(location, message){
  const tag = "[LTT-WEB|" + (document.body.dataset.route || "home") + "|" + location + originTag() + "]";
  const text = encodeURIComponent(message + " " + tag);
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
