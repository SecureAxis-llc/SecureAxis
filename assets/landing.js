/* SecureAxis landing pages: consent, tracking, attribution, enquiry form, thank-you. */
(function () {
  "use strict";
  var C = window.SA_CONFIG || {};
  var w = window, d = document;
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  w.gtag = w.gtag || gtag;

  function store(kind) {
    try { return kind === "local" ? w.localStorage : w.sessionStorage; } catch (e) { return null; }
  }
  function get(kind, k) { var s = store(kind); try { return s ? s.getItem(k) : null; } catch (e) { return null; } }
  function set(kind, k, v) { var s = store(kind); try { if (s) s.setItem(k, v); } catch (e) {} }
  function del(kind, k) { var s = store(kind); try { if (s) s.removeItem(k); } catch (e) {} }
  function push(event, params) {
    var o = { event: event }; for (var k in params || {}) o[k] = params[k];
    w.dataLayer.push(o);                               // Tag Manager reads these
    if (!C.gtmId && C.ga4Id) gtag("event", event, params || {});  // direct GA4 needs gtag events
  }

  /* ---------- consent: nothing loads until the visitor accepts ---------- */
  gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
                               analytics_storage: "denied", wait_for_update: 500 });
  var loaded = false;
  function loadTags() {
    if (loaded) return; loaded = true;
    gtag("consent", "update", { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted",
                                analytics_storage: "granted" });
    var s = d.createElement("script"); s.async = true;
    if (C.gtmId) {
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      s.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(C.gtmId);
    } else if (C.ga4Id || C.adsId) {
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(C.ga4Id || C.adsId);
      gtag("js", new Date());
      if (C.ga4Id) gtag("config", C.ga4Id);
      if (C.adsId) gtag("config", C.adsId);
    } else { return; }
    d.head.appendChild(s);
  }
  function consentUI() {
    var box = d.querySelector(".consent");
    if (!box) return;
    var choice = get("local", "sa_consent");
    if (choice === "granted") loadTags();
    else if (!choice) box.hidden = false;
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-consent]"); if (!b) return;
      var v = b.getAttribute("data-consent") === "grant" ? "granted" : "denied";
      set("local", "sa_consent", v); box.hidden = true;
      if (v === "granted") loadTags();
      else if (loaded) location.reload();   // withdrawing consent: reload without tags
    });
    d.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-consent-open]")) { box.hidden = false; }
    });
  }

  /* ---------- attribution: last ad click in this browser session ---------- */
  var ATTR = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid"];
  function captureAttribution() {
    var q = new URLSearchParams(location.search), found = {}, any = false;
    ATTR.forEach(function (k) { var v = q.get(k); if (v) { found[k] = v.slice(0, 200); any = true; } });
    if (any || !get("session", "sa_attr")) {
      found.landing_page = (location.pathname + location.search).slice(0, 500);
      set("session", "sa_attr", JSON.stringify(found));
    }
  }
  function attribution() { try { return JSON.parse(get("session", "sa_attr") || "{}"); } catch (e) { return {}; } }

  /* ---------- clicks ---------- */
  d.addEventListener("click", function (ev) {
    var a = ev.target.closest("a"); if (!a) return;
    if (a.hasAttribute("data-cta")) push("cta_click", { cta_location: a.getAttribute("data-cta"), page_path: location.pathname });
    var href = a.getAttribute("href") || "";
    if (href.indexOf("mailto:") === 0) push("email_click", { page_path: location.pathname });
    else if (href.indexOf("tel:") === 0) push("phone_click", { page_path: location.pathname });
    else if (/wa\.me|whatsapp/.test(href)) push("whatsapp_click", { page_path: location.pathname });
  });

  /* ---------- enquiry form ---------- */
  var MSG = {
    missing_name: "Please enter your name.", missing_email: "Please enter your business email.",
    invalid_email: "That email address doesn't look right.", missing_company: "Please enter your company name.",
    missing_country: "Please choose your country.", invalid_service: "Please choose a service.",
    missing_consent: "Please tick the box to agree to the privacy notice.",
    invalid_phone: "That phone number doesn't look right.", invalid_company_site: "That website doesn't look right.",
    too_many_requests: "We've had several requests from you already. Please email us instead.",
    payload_too_large: "Your message is too long."
  };
  var EMAIL_RE = /^[^@\s]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;

  function initForm() {
    var f = d.getElementById("lead-form"); if (!f) return;
    var started = false, t0 = Date.now(), err = f.querySelector(".form-error"), btn = f.querySelector("[type=submit]");
    var label = btn.textContent;
    f.addEventListener("focusin", function () {
      if (!started) { started = true; push("form_start", { form_service: f.elements.service.value }); }
    });
    function fail(msg, field) {
      err.textContent = msg; err.hidden = false;
      if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); }
    }
    f.addEventListener("input", function (ev) { ev.target.removeAttribute("aria-invalid"); err.hidden = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      err.hidden = true;
      var v = function (n) { return (f.elements[n].value || "").trim(); };
      if (!v("name")) return fail(MSG.missing_name, f.elements.name);
      if (!EMAIL_RE.test(v("email"))) return fail(v("email") ? MSG.invalid_email : MSG.missing_email, f.elements.email);
      if (!v("company")) return fail(MSG.missing_company, f.elements.company);
      if (!v("country")) return fail(MSG.missing_country, f.elements.country);
      if (!f.elements.consent.checked) return fail(MSG.missing_consent, f.elements.consent);
      var body = { name: v("name"), email: v("email"), company: v("company"), country: v("country"),
                   service: v("service"), phone: v("phone"), company_site: v("company_site"),
                   company_size: v("company_size"), timeline: v("timeline"), message: v("message"),
                   website: f.elements.website.value, consent: true, fill_ms: Date.now() - t0,
                   page: location.pathname };
      var at = attribution(); for (var k in at) body[k] = at[k];
      btn.disabled = true; btn.textContent = "Sending…";
      fetch(C.leadApi, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok && res.j.ref) {
            set("session", "sa_lead", JSON.stringify({ ref: res.j.ref, service: body.service, t: Date.now() }));
            location.href = "/thank-you/";
            return;
          }
          var code = res.j.error || "";
          btn.disabled = false; btn.textContent = label;
          fail(MSG[code] || "Something went wrong sending your request. Please try again, or email hello@secureaxis.net.");
        })
        .catch(function () {
          btn.disabled = false; btn.textContent = label;
          fail("We couldn't reach our server. Please check your connection, or email hello@secureaxis.net.");
        });
    });
  }

  /* ---------- sticky mobile CTA hides once the form is on screen ---------- */
  function initSticky() {
    var s = d.querySelector(".lp-sticky"), form = d.getElementById("consult"), hero = d.querySelector(".lp-hero");
    if (!s || !form || !("IntersectionObserver" in w)) return;
    var seen = { hero: true, form: false };
    s.classList.add("away");                     // hidden while the hero's own button is on screen
    function upd() { s.classList.toggle("away", seen.hero || seen.form); }
    new IntersectionObserver(function (es) { es.forEach(function (x) { seen[x.target === form ? "form" : "hero"] = x.isIntersecting; }); upd(); },
      { threshold: 0.05 }).observe(form);
    if (hero) new IntersectionObserver(function (es) { seen.hero = es[0].isIntersecting; upd(); }, { threshold: 0.2 }).observe(hero);
  }

  /* ---------- thank-you page ---------- */
  function initThankYou() {
    if (location.pathname.indexOf("/thank-you") !== 0) return;
    var raw = get("session", "sa_lead"), lead = null;
    try { lead = JSON.parse(raw || "null"); } catch (e) {}
    if (lead && lead.ref) {
      var refBox = d.querySelector("[data-lead-ref]");
      if (refBox) { refBox.querySelector("b").textContent = lead.ref; refBox.hidden = false; }
      // conversion fires once per lead, never on refresh or a direct visit
      if (!get("session", "sa_fired_" + lead.ref)) {
        set("session", "sa_fired_" + lead.ref, "1");
        push("generate_lead", { transaction_id: lead.ref, form_service: lead.service });
        if (!C.gtmId && C.adsId && C.adsLeadLabel) {
          gtag("event", "conversion", { send_to: C.adsId + "/" + C.adsLeadLabel, transaction_id: lead.ref });
        }
      }
    }
    if (C.calendlyUrl) {
      var box = d.querySelector("[data-booking]"), slot = d.querySelector("[data-calendly]");
      if (box && slot) {
        box.hidden = false;
        var css = d.createElement("link"); css.rel = "stylesheet";
        css.href = "https://assets.calendly.com/assets/external/widget.css"; d.head.appendChild(css);
        var s = d.createElement("script"); s.src = "https://assets.calendly.com/assets/external/widget.js"; s.async = true;
        s.onload = function () { w.Calendly.initInlineWidget({ url: C.calendlyUrl + "?hide_gdpr_banner=1", parentElement: slot }); };
        d.head.appendChild(s);
        w.addEventListener("message", function (ev) {
          if (ev.origin !== "https://calendly.com" || !ev.data || ev.data.event !== "calendly.event_scheduled") return;
          var key = "sa_booked_" + ((lead && lead.ref) || "direct");
          if (get("session", key)) return;
          set("session", key, "1");
          push("consultation_booked", { transaction_id: (lead && lead.ref) || "" });
        });
      }
    }
  }

  captureAttribution();
  function ready() { consentUI(); initForm(); initSticky(); initThankYou(); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", ready); else ready();
})();
