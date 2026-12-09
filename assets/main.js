/* ==================================================================
   EDITA AQUÍ · enlaces y eventos de respaldo
   - Un enlace vacío o con "REEMPLAZAR" no aparece en la página.
   - La vitrina usa events.json, publicado desde GitHub con Amplify.
     Mientras no exista, muestra los eventos de "eventosLuma".
   ================================================================== */
window.CUMULO_CONFIG = {
  links: {
    whatsapp:  "https://chat.whatsapp.com/KXxrw6AfR9FJuuLiWGbYFz",
    instagram: "https://www.instagram.com/cumulo.upds",
    github:    "https://github.com/cumulo-upds",
    luma:      "https://lu.ma/REEMPLAZAR",
    calendarioIcs: "",          /* webcal://... para "Suscríbete al calendario" */
    linkedin:  "https://www.linkedin.com/company/REEMPLAZAR",
    correo:    "mailto:REEMPLAZAR@gmail.com"
  },
  eventosJson: "events.json",
  /* true: "Inscribirme aquí" abre la inscripción de Luma encima de la página
     (Luma "Insertar como botón"). Necesita el ID del evento (evt-...):
     se toma de su enlace o código; sin ID, el botón lleva a Luma. */
  lumaBoton: true,
  /* true: el próximo evento se muestra con la página de inscripción de Luma
     incrustada (Luma "Insertar página del evento"). Para otro evento no hace
     falta copiar el iframe: basta con su link o su código en "eventosLuma". */
  lumaEmbed: true,
  /* ----------------------------------------------------------------
     EVENTOS DE LUMA · la forma fácil
     1. En Luma: tu evento > Más > Insertar evento > "Insertar como botón".
     2. Pega el código entre las comillas `  ` de "luma" (o solo el link).
        No pegues la línea <script>: la web ya la carga sola.
     3. Completa título, fecha, hora y lugar.
     Los eventos de events.json se combinan con esta lista sin repetirse.
     ---------------------------------------------------------------- */
  eventosLuma: [
    {
      luma: `<a href="https://luma.com/event/evt-WPIaDjDfVCZGl2g" class="luma-checkout--button" data-luma-action="checkout" data-luma-event-id="evt-WPIaDjDfVCZGl2g">Inscribirse al evento</a>`,
      title: "Desarrollando una Feliz Navidad con Kiro",
      start: "2026-12-17T18:00:00-04:00",
      end: "2026-12-17T20:30:00-04:00",
      location: "UPDS Cochabamba · Irigoyen 1555",
      description: "Taller para principiantes: instala Kiro, el IDE con IA de AWS, crea y personaliza tu carta de Navidad digital con Kiro y publícala con Amazon S3 y CloudFront. Trae tu laptop.",
      resourcesUrl: "/kit/kit-cartas-navidad-17dic.zip",
      showcaseUrl: "/galeria/index.html"
    }
  ],
  eventosRespaldo: [],
  /* Equipo: deja la lista vacía para ocultar la sección. foto: "assets/equipo/ana.jpg" */
  equipo: []
};

(function () {
  "use strict";
  var CFG = window.CUMULO_CONFIG || {};
  var L = CFG.links || {};
  var TZ = "America/La_Paz";
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function listo(u) { return typeof u === "string" && u.trim() !== "" && u.indexOf("REEMPLAZAR") === -1; }
  function externo(a, u) { if (/^https?:/i.test(u)) { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); } }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmt(o) { var opts = { timeZone: TZ }; for (var k in o) opts[k] = o[k]; try { return new Intl.DateTimeFormat("es-BO", opts); } catch (e) { return new Intl.DateTimeFormat("es", o); } }
  var fDia = fmt({ weekday: "long", day: "numeric", month: "long" });
  var fHora = fmt({ hour: "2-digit", minute: "2-digit", hour12: false });
  var fNum = fmt({ day: "numeric" });
  var fMes = fmt({ month: "short" });
  var fReloj = fmt({ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  var fH = fmt({ hour: "numeric", hour12: false });
  function mes(d) { return fMes.format(d).replace(".", "").toUpperCase(); }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  /* ---------- 1. enlaces editables */
  qa("[data-link]").forEach(function (a) {
    var u = L[a.getAttribute("data-link")];
    var modo = a.getAttribute("data-missing") || "ocultar";
    if (listo(u)) { a.setAttribute("href", u); externo(a, u); return; }
    if (modo === "pronto") {
      a.classList.add("pendiente"); a.removeAttribute("href"); a.setAttribute("aria-disabled", "true");
      if (!q(".pronto", a)) { var t = document.createElement("span"); t.className = "pronto"; t.textContent = "Pronto"; a.appendChild(t); }
    } else if (modo.charAt(0) === "#") {
      a.setAttribute("href", modo);
      var alt = a.getAttribute("data-missing-label"); if (alt) { var lab = q(".lab", a); if (lab) lab.textContent = alt; }
    } else { (a.closest("li") || a).hidden = true; }
  });

  /* ---------- 2. cielo de Cochabamba según la hora */
  var hero = q("#inicio");
  function horaCbba() { var h = parseInt(fH.format(new Date()), 10); return isNaN(h) ? 21 : h % 24; }
  function cielo() {
    var h = horaCbba();
    var s = (h >= 19 || h < 5) ? "noche" : h < 8 ? "amanecer" : h < 17 ? "dia" : "atardecer";
    if (hero && hero.getAttribute("data-sky") !== s) hero.setAttribute("data-sky", s);
  }
  cielo();

  /* ---------- 3. vitrina de eventos */
  var EVS = [], PAST = [], META = null, MODO = "local", DESTACADO = null;
  function lumaUrl(c) {
    c = String(c || "").trim();
    var m = c.match(/href=["']([^"']+)["']/); if (m) return m[1];
    if (/^https?:\/\//.test(c)) return c;
    var id = (c.match(/evt-[A-Za-z0-9]+/) || [])[0];
    return id ? "https://luma.com/event/" + id : "";
  }
  function aEvento(e, i) {
    var s = new Date(e.start); if (isNaN(s.getTime())) return null;
    var f = e.end ? new Date(e.end) : new Date(s.getTime() + 2 * 3600e3);
    return { id: e.id || ("ev" + i), title: e.title || "Evento de Cúmulo", start: s, end: f, location: e.location || "",
      online: !!e.online, url: e.url || lumaUrl(e.luma), source: e.source || "cumulo", image: e.image || "", description: e.description || "", ejemplo: !!e.ejemplo,
      resourcesUrl: e.resourcesUrl || "", showcaseUrl: e.showcaseUrl || "",
      lumaId: e.luma_id || e.lumaId || (String((e.luma || "") + " " + (e.url || "")).match(/evt-[A-Za-z0-9]+/) || [""])[0] };
  }
  var FUENTE = { luma: "Luma", cumulo: "Cúmulo" };
  var NUBE = '<svg viewBox="60 120 298 180" aria-hidden="true"><g fill="currentColor"><circle cx="110" cy="250" r="50"/><circle cx="290" cy="240" r="60"/><rect x="110" y="240" width="180" height="60"/><circle cx="200" cy="220" r="80"/></g><circle cx="338" cy="140" r="20" fill="#19B8E8"/></svg>';
  function arte(ev, i) {
    return '<div class="arte-ev v' + (i % 3 + 1) + '">' + NUBE + '<div class="fecha-g"><b>' + esc(fNum.format(ev.start)) + '</b><span>' + esc(mes(ev.start)) + '</span></div></div>';
  }
  function medio(ev, i) {
    return ev.image ? '<img src="' + esc(ev.image) + '" alt="" loading="lazy" decoding="async" data-i="' + i + '">' + '' : arte(ev, i);
  }
  function enlaceEv(ev) {
    if (ev.url) return ev.url;
    if (listo(L.luma)) return L.luma;
    return "#unete";
  }
  function textoCta(ev) {
    if (ev.lumaId && CFG.lumaBoton !== false) return "Inscribirme aquí";
    return ev.source === "luma" ? "Inscribirme en Luma" : "Ver detalles";
  }
  function lumaAttr(ev) {
    return ev.lumaId && CFG.lumaBoton !== false ? ' data-luma-action="checkout" data-luma-event-id="' + esc(ev.lumaId) + '"' : "";
  }
  var lumaCargando = false;
  function activarLuma() {
    if (CFG.lumaBoton === false || !q("[data-luma-event-id]")) return;
    if (window.luma && window.luma.initCheckout) { window.luma.initCheckout(); return; }
    if (lumaCargando) return;
    lumaCargando = true;
    var s = document.createElement("script");
    s.id = "luma-checkout"; s.async = true; s.src = "https://embed.lu.ma/checkout-button.js";
    s.onload = function () { if (window.luma && window.luma.initCheckout) window.luma.initCheckout(); };
    document.body.appendChild(s);
  }
  function gcal(ev) {
    function z(d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); }
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(ev.title) +
      "&dates=" + z(ev.start) + "/" + z(ev.end) + "&location=" + encodeURIComponent(ev.location) +
      "&details=" + encodeURIComponent((ev.description ? ev.description + "\n\n" : "") + (ev.url || ""));
  }
  function chips(ev, ahora) {
    var c = '<span class="chip ' + esc(ev.source) + '">' + esc(FUENTE[ev.source] || ev.source) + '</span>';
    if (ahora) c += '<span class="chip ahora">En curso</span>';
    if (ev.online) c += '<span class="chip">Virtual</span>';
    if (ev.ejemplo) c += '<span class="chip ejemplo">Ejemplo</span>';
    return '<div class="chips">' + c + '</div>';
  }
  function cuando(ev) { return cap(fDia.format(ev.start)) + " · " + fHora.format(ev.start); }
  var NUBE_DL = '<svg class="dl-nube" viewBox="60 120 298 180" aria-hidden="true"><g fill="#262C5C"><circle cx="110" cy="250" r="50"/><circle cx="290" cy="240" r="60"/><rect x="110" y="240" width="180" height="60"/></g><circle cx="200" cy="220" r="80" fill="#30367A"/><circle cx="338" cy="140" r="20" fill="#19B8E8"/></svg>';
  var ICON_PIN = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z\"/><circle cx=\"12\" cy=\"10\" r=\"2.3\"/></svg>", ICON_CLOCK = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7.5V12l3 2\"/></svg>", ICON_ARROW = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14M13 6l6 6-6 6\"/></svg>";

  function destacadoLuma(d, enCurso) {
    var src = "https://luma.com/embed/event/" + encodeURIComponent(d.lumaId) + "/simple";
    var dia = cap(fmt({ weekday: "long" }).format(d.start));
    var mesLargo = fmt({ month: "long" }).format(d.start);
    var fin = fHora.format(d.end);
    var abrir = "https://luma.com/event/" + encodeURIComponent(d.lumaId);
    return '<article class="dl rv in">' +
      '<div class="dl-info">' + NUBE_DL +
        '<p class="dl-cuando">' + (enCurso ? '<span class="dl-ahora">Está pasando ahora</span>' : 'Próximo evento') + '</p>' +
        '<h3>' + esc(d.title) + '</h3>' +
        '<div class="dl-fecha"><b>' + esc(fNum.format(d.start)) + '</b><span>' + esc(mesLargo) + '<br>' + esc(dia) + ' · ' + esc(fHora.format(d.start)) + '–' + esc(fin) + '</span></div>' +
        '<p class="dl-lugar">' + ICON_PIN + esc(d.location || "Por confirmar") + '</p>' +
        (enCurso ? "" : '<div class="cuenta" data-cuenta="' + d.start.getTime() + '" aria-label="Cuenta regresiva"><div><b data-u="d">00</b><small>días</small></div><div><b data-u="h">00</b><small>horas</small></div><div><b data-u="m">00</b><small>min</small></div><div><b data-u="s">00</b><small>seg</small></div></div>') +
        '<div class="chips"><a class="btn btn-linea dl-cal" href="' + esc(gcal(d)) + '" target="_blank" rel="noopener">Agregar a Google Calendar</a>' +
        '<button type="button" class="btn btn-linea recursos" disabled>Recursos</button>' +
        '<button type="button" class="btn btn-linea galeria" disabled>Galería</button></div>' +
        '<small>Instala Kiro e inicia sesión 24h antes desde casa.</small>' +
      '</div>' +
      '<div class="dl-embed">' +
        '<div class="dl-marco"><p class="dl-carga">Cargando la inscripción…</p>' +
          '<iframe src="' + esc(src) + '" title="Inscripción en Luma: ' + esc(d.title) + '" loading="lazy" allow="fullscreen; payment" referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
        '</div>' +
        '<a class="dl-abrir" href="' + esc(abrir) + '" target="_blank" rel="noopener">¿No carga? Ábrelo en Luma ' + ICON_ARROW + '</a>' +
      '</div>' +
    '</article>';
  }

  function tryUnlock(container, d) {
    if (!container || !d || container.dataset.unlocked === '1') return;
    if (!(new URLSearchParams(location.search).get('previewUnlock') === '1' || Date.now() >= d.start.getTime())) return;
    [["recursos", d.resourcesUrl], ["galeria", d.showcaseUrl]].forEach(function (item) {
      var b = q("button." + item[0], container); if (!b || !listo(item[1])) return;
      try { var url = new URL(item[1], location.href); } catch (e) { return; }
      if (url.protocol !== "https:" && url.protocol !== "http:") return;
      var a = document.createElement("a");
      a.className = b.className; a.textContent = b.textContent; a.setAttribute("href", item[1]);
      if (item[0] === "recursos") a.setAttribute("download", "");
      else { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener noreferrer"); }
      b.replaceWith(a);
    });
    container.dataset.unlocked = '1';
  }

  function pintar() {
    var cont = q("#vitrina"); if (!cont) return;
    var ahora = Date.now();
    var prox = EVS.filter(function (e) { return e.end.getTime() >= ahora; });
    if (!prox.length) {
      DESTACADO = null;
      cont.innerHTML = '<div class="vacio rv in"><p>Estamos preparando el próximo evento. Síguenos y te enteras primero.</p>' +
        '<a class="btn btn-oscuro" href="#redes">Ver nuestras redes ' + ICON_ARROW + '</a></div>';
      return;
    }
    var d = prox[0], enCurso = d.start.getTime() <= ahora;
    DESTACADO = d;
    var url = enlaceEv(d), ext = /^https?:/.test(url) ? ' target="_blank" rel="noopener"' : "";
    var html = (d.lumaId && CFG.lumaEmbed !== false) ? destacadoLuma(d, enCurso) : '<article class="destacado rv in"><div class="medio">' + medio(d, 0) + '</div><div class="info">' + chips(d, enCurso) +
      '<h3>' + esc(d.title) + '</h3><div class="meta"><span>' + ICON_CLOCK + esc(cuando(d)) + '</span><span>' + ICON_PIN + esc(d.location || "Por confirmar") + '</span></div>' +
      (d.description ? '<p class="desc">' + esc(d.description) + '</p>' : "") +
      (enCurso ? "" : '<div class="cuenta" data-cuenta="' + d.start.getTime() + '" aria-label="Cuenta regresiva"><div><b data-u="d">00</b><small>días</small></div><div><b data-u="h">00</b><small>horas</small></div><div><b data-u="m">00</b><small>min</small></div><div><b data-u="s">00</b><small>seg</small></div></div>') +
      '<div class="acc"><a class="btn btn-oscuro" href="' + esc(url) + '"' + ext + lumaAttr(d) + '>' + esc(textoCta(d)) + ' ' + ICON_ARROW + '</a>' +
      '<a class="btn btn-linea-o" href="' + esc(gcal(d)) + '" target="_blank" rel="noopener">Agregar a Google Calendar</a>' +
      '<button type="button" class="btn btn-linea recursos" disabled>Recursos</button>' +
      '<button type="button" class="btn btn-linea galeria" disabled>Galería</button></div>' +
      '<small>Instala Kiro e inicia sesión 24h antes desde casa.</small></div></article>';
    if (prox.length > 1) {
      html += '<div class="lista-ev">' + prox.slice(1).map(function (e, i) {
        var u = enlaceEv(e), x = /^https?:/.test(u) ? ' target="_blank" rel="noopener"' : "";
        return '<a class="tarjeta-ev rv in" href="' + esc(u) + '"' + x + lumaAttr(e) + '><div class="medio">' + medio(e, i + 1) + '</div><div class="cuerpo">' +
          chips(e, e.start.getTime() <= ahora) + '<span class="cuando">' + esc(cuando(e)) + '</span><h3>' + esc(e.title) + '</h3><span class="donde">' + esc(e.location || "Por confirmar") + '</span></div></a>';
      }).join("") + '</div>';
    }
    var past = PAST.concat(EVS.filter(function (e) { return e.end.getTime() < ahora; })).slice(0, 8);
    if (past.length) {
      html += '<div class="pasados"><h3>Ya pasaron</h3><ul>' + past.map(function (e) {
        var inner = '<time>' + esc(fNum.format(e.start) + " " + mes(e.start)) + '</time>' + esc(e.title);
        return '<li>' + (e.url ? '<a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + inner + '</a>' : '<span class="p">' + inner + '</span>') + '</li>';
      }).join("") + '</ul></div>';
    }
    cont.innerHTML = html;
    tryUnlock(q("article", cont), d);
    qa("#vitrina img[data-i]").forEach(function (img) {
      img.addEventListener("error", function () { var i = +img.getAttribute("data-i"); var box = img.parentNode; box.innerHTML = arte(prox[i] || d, i); });
    });
    tic();
    activarLuma();
  }

  function haceCuanto(iso) {
    var t = new Date(iso).getTime(); if (isNaN(t)) return "—";
    var m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return "hace segundos"; if (m < 60) return "hace " + m + " min";
    var h = Math.round(m / 60); return h < 24 ? "hace " + h + " h" : "hace " + Math.round(h / 24) + " d";
  }
  function pintarEstado() {
    var e = q("#estado"), txt = q("#estado-txt"), pl = q("#pulso-aws");
    var conectado = MODO === "aws" && !!META;
    if (e) {
      e.hidden = !conectado;
      if (conectado && txt) txt.textContent = "Vitrina publicada " + haceCuanto(META.generated_at);
      if (conectado && META.sources) e.title = Object.keys(META.sources).map(function (k) { return k + ": " + META.sources[k]; }).join(" · ");
    }
    if (pl) {
      var n = EVS.filter(function (x) { return x.end.getTime() >= Date.now(); }).length;
      pl.innerHTML = conectado
        ? "La vitrina muestra <b>" + n + "</b> " + (n === 1 ? "evento próximo" : "eventos próximos") + ". La inscripción se carga desde Luma; la web y events.json se publican desde GitHub con AWS Amplify (Plan Basic $0)."
        : "La inscripción usa el embed de Luma y la web se sirve con AWS Amplify (Plan Basic $0); los cambios se publican desde GitHub.";
    }
  }

  function cargar() {
    var src = CFG.eventosJson || "events.json";
    var ok = function (d) {
      MODO = "aws"; META = d;
      EVS = (d.events || []).map(aEvento).filter(Boolean);
      PAST = (d.past || []).map(aEvento).filter(Boolean);
    };
    var respaldo = function () {
      MODO = "local"; META = null; PAST = [];
      EVS = (CFG.eventosRespaldo || []).map(aEvento).filter(Boolean);
    };
    var fin = function () {
      (CFG.eventosLuma || []).forEach(function (raw, i) {
        var o = {}; for (var k in raw) o[k] = raw[k];
        o.source = "luma"; o.id = o.id || "luma-" + i;
        var m = aEvento(o, i); if (!m) return;
        var dup = EVS.concat(PAST).some(function (e) {
          return (m.lumaId && e.lumaId === m.lumaId) || (e.title === m.title && Math.abs(e.start - m.start) < 864e5);
        });
        if (dup) return;
        if (m.end.getTime() < Date.now()) PAST.push(m); else EVS.push(m);
      });
      EVS.sort(function (a, b) { return a.start - b.start; });
      PAST.sort(function (a, b) { return b.start - a.start; });
      pintar(); pintarEstado();
    };
    if (!window.fetch) { respaldo(); fin(); return; }
    fetch(src, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (d) { if (!d || !Array.isArray(d.events)) throw new Error("formato"); ok(d); })
      .catch(respaldo).then(fin);
  }

  /* ---------- 4. reloj, cuentas regresivas y franja */
  function partes(ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000); return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 }; }
  function tic() {
    qa("[data-cuenta]").forEach(function (c) {
      var t = partes(+c.getAttribute("data-cuenta") - Date.now());
      ["d", "h", "m", "s"].forEach(function (k) { var b = q('[data-u="' + k + '"]', c); if (b) b.textContent = k === "d" ? String(t.d) : pad(t[k]); });
    });
    tryUnlock(q("#vitrina > article"), DESTACADO);
  }
  setInterval(tic, 1000);
  setInterval(function () { cielo(); pintarEstado(); }, 60000);
  tic();

  /* ---------- 5. equipo */
  var eq = CFG.equipo || [];
  var secEq = q("#equipo");
  if (secEq) {
    if (!eq.length) secEq.hidden = true;
    else q("#lista-equipo").innerHTML = eq.map(function (m) {
      var ini = String(m.nombre || "").trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join("").toUpperCase();
      return '<article class="persona"><div class="av">' + (m.foto ? '<img src="' + esc(m.foto) + '" alt="' + esc(m.nombre) + '">' : esc(ini)) + '</div><h3>' + esc(m.nombre) + '</h3><p class="rol">' + esc(m.rol) + '</p><p class="car">' + esc(m.carrera) + '</p></article>';
    }).join("");
  }

  /* ---------- 6. movimiento: parallax, aparición, cabecera, menú y volver arriba */
  var cab = q("#cab");
  var capas = [[q(".capa.far"), .16, 10], [q(".capa.mid"), .1, 18], [q(".capa.near"), .04, 26]];
  var nube = q(".nube-hero .flota");
  var px = 0, sy = 0, pend = false;
  function aplicar() {
    pend = false;
    if (cab) cab.classList.toggle("solida", window.scrollY > 30);
    if (reduce) return;
    capas.forEach(function (c) { if (c[0]) c[0].style.translate = (px * -c[2]).toFixed(1) + "px " + (sy * c[1]).toFixed(1) + "px"; });
    if (nube) nube.style.translate = (px * 14).toFixed(1) + "px " + (sy * -0.12).toFixed(1) + "px";
  }
  function pedir() { if (!pend) { pend = true; requestAnimationFrame(aplicar); } }
  window.addEventListener("scroll", function () { sy = Math.min(window.scrollY, 900); pedir(); }, { passive: true });
  if (hero && !reduce) hero.addEventListener("pointermove", function (e) { var r = hero.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; pedir(); });
  aplicar();

  var rvs = qa(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }); }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    rvs.forEach(function (el) { io.observe(el); });
  } else rvs.forEach(function (el) { el.classList.add("in"); });

  var btn = q("#menu-btn"), nav = q("#nav");
  if (btn && nav) {
    btn.addEventListener("click", function () { var a = nav.classList.toggle("abierta"); btn.setAttribute("aria-expanded", a ? "true" : "false"); });
    qa("a", nav).forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("abierta"); btn.setAttribute("aria-expanded", "false"); }); });
  }

  var arriba = q("#arriba");
  if (arriba) {
    var mostrarArriba = function () { arriba.classList.toggle("ver", window.scrollY > window.innerHeight * 0.8); };
    window.addEventListener("scroll", mostrarArriba, { passive: true }); mostrarArriba();
    arriba.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      var m = q(".marca"); if (m) m.focus({ preventScroll: true });
    });
  }

  var dst = q("#destino");
  if (dst) {
    var ua = navigator.userAgent || "";
    var tablet = /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
    var movil = /Mobi|iPhone|iPod|Android/i.test(ua);
    dst.textContent = tablet ? "Tu tablet" : movil ? "Tu celular" : "Tu computadora";
  }

  var anio = q("#anio"); if (anio) anio.textContent = String(new Date().getFullYear());

  /* ---------- 7. lluvia de ideas: evento aleatorio sobre el valle */
  var PALABRAS = [
    ["idea", "app", "bot", "IA", "API", "datos", "web", "demo", "</>", "¿y si…?", "hackathon", "proyecto"],
    ["λ", "S3", "deploy", "serverless", "git push", "{ }", "200 OK", "JSON", "CDN", "IaC", "cron(1h)", "docker"]
  ];
  var NUBE_LL = '<svg viewBox="60 120 298 180" aria-hidden="true"><g fill="currentColor"><circle cx="110" cy="250" r="50"/><circle cx="290" cy="240" r="60"/><rect x="110" y="240" width="180" height="60"/><circle cx="200" cy="220" r="80"/></g></svg>';
  var lluviaActiva = false, heroVisible = true;
  var capaLl = q("#lluvia");
  function al(a) { return a[Math.floor(Math.random() * a.length)]; }
  function encender(x, ventanas) {
    var cerca = (typeof ventanas === "function" ? ventanas() : ventanas).filter(function (v) { return Math.abs(v.x - x) < 46; });
    for (var i = 0; i < 3 && cerca.length; i++) {
      var v = cerca.splice(Math.floor(Math.random() * cerca.length), 1)[0];
      if (v.el.classList.contains("enciende")) continue;
      v.el.classList.add("enciende");
      (function (el) { setTimeout(function () { el.classList.remove("enciende"); }, 2200 + Math.random() * 2400); })(v.el);
    }
  }
  function lluvia(fuerte) {
    if (reduce || lluviaActiva || !hero || !capaLl || document.hidden) return;
    if (!document.createElement("div").animate) return;
    lluviaActiva = true;
    var hr = hero.getBoundingClientRect(), W = hr.width, H = hero.clientHeight;
    var sk = q(".hero .skyline"), skH = sk ? sk.getBoundingClientRect().height : 260;
    var suelo = H - skH * 0.45;
    var ventanas = function () { var b = hero.getBoundingClientRect(); return qa(".hero .skyline .capa.near .w").map(function (el) { var r = el.getBoundingClientRect(); return { el: el, x: r.left - b.left + r.width / 2 }; }).filter(function (v) { return v.x > -20 && v.x < W + 20; }); };
    var pal = PALABRAS[fuerte ? 1 : (Math.random() < .5 ? 0 : 1)].concat(PALABRAS[0].slice(0, 4));
    var ancho = Math.round(Math.max(230, Math.min(460, W * .32))), alto = ancho * 180 / 298;
    var y = Math.max(110, H * (.17 + Math.random() * .08));
    var x1 = W * (.2 + Math.random() * .5) - ancho / 2, x2 = x1 + 50;
    var T = fuerte ? 12000 : 10000, t0 = performance.now();
    var nube = document.createElement("div");
    nube.className = "nube-lluvia"; nube.style.width = ancho + "px"; nube.innerHTML = NUBE_LL;
    capaLl.appendChild(nube);
    nube.animate([
      { transform: "translate(" + (-ancho - 40) + "px," + y + "px)", opacity: 0 },
      { transform: "translate(" + x1 + "px," + y + "px)", opacity: 1, offset: .25 },
      { transform: "translate(" + x2 + "px," + y + "px)", opacity: 1, offset: .75 },
      { transform: "translate(" + (W + 40) + "px," + y + "px)", opacity: 0 }
    ], { duration: T, easing: "ease-in-out", fill: "forwards" });
    function gota(gx, gy) {
      var el = document.createElement("span"), palabra = Math.random() < .5;
      el.className = palabra ? "gota" + (Math.random() < .3 ? " c" : "") : "gota linea";
      if (palabra) el.textContent = al(pal);
      capaLl.appendChild(el);
      var fin = suelo - Math.random() * 30, dx = (Math.random() - .5) * 26;
      var a = el.animate([
        { transform: "translate(" + gx + "px," + gy + "px)", opacity: 0 },
        { transform: "translate(" + (gx + dx * .2) + "px," + (gy + 30) + "px)", opacity: 1, offset: .12 },
        { transform: "translate(" + (gx + dx) + "px," + fin + "px)", opacity: .9 }
      ], { duration: 1500 + Math.random() * 900, easing: "cubic-bezier(.45,0,.85,.55)" });
      a.onfinish = function () {
        el.remove();
        var o = document.createElement("span"); o.className = "onda"; capaLl.appendChild(o);
        var oa = o.animate([
          { transform: "translate(" + (gx + dx) + "px," + fin + "px) scale(.3)", opacity: .9 },
          { transform: "translate(" + (gx + dx) + "px," + fin + "px) scale(1.7)", opacity: 0 }
        ], { duration: 650, easing: "ease-out" });
        oa.onfinish = function () { o.remove(); };
        encender(gx + dx, ventanas);
      };
    }
    var gotero = setInterval(function () {
      var t = performance.now() - t0;
      if (t < T * .27) return;
      if (t > T * .72) { clearInterval(gotero); return; }
      var cx = x1 + (x2 - x1) * ((t - T * .25) / (T * .5));
      gota(cx + ancho * (.18 + Math.random() * .64), y + alto * .78);
    }, fuerte ? 85 : 150);
    setTimeout(function () { nube.remove(); lluviaActiva = false; cielo(); }, T + 2700);
  }
  if (hero && "IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; }, { threshold: .2 }).observe(hero);
  }
  function programar(espera) {
    setTimeout(function () {
      if (heroVisible && !document.hidden) lluvia(Math.random() < .3);
      programar(35000 + Math.random() * 15000);
    }, espera);
  }
  if (!reduce) programar(10000);
  var nubeHero = q(".nube-hero");
  if (nubeHero) nubeHero.addEventListener("click", function () { lluvia(true); });

  var valle = q(".hero .skyline"), verEventos = q('.hero a[href="#eventos"]');
  if (hero && valle && valle.animate && window.matchMedia) {
    var menosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
    var pulso, ronda;
    function pulsoValle(rapido) {
      if (menosMovimiento.matches || document.hidden || pulso || (!rapido && lluviaActiva)) return;
      var caja = hero.getBoundingClientRect(), horizonte = valle.getBoundingClientRect(), duracion = rapido ? 780 : 2100;
      var arribaVisible = Math.max(caja.top, 0), abajoVisible = Math.min(caja.bottom, window.innerHeight);
      if (!caja.width || abajoVisible - arribaVisible < 50) return;
      var ventanas = qa(".capa.near .w, .capa.near .w2", valle).map(function (el) {
        var r = el.getBoundingClientRect();
        return { el: el, x: r.left + r.width / 2 - caja.left, y: r.top + r.height / 2 - caja.top };
      }).filter(function (v) { return v.y + caja.top > arribaVisible + 12 && v.y + caja.top < abajoVisible - 12; });
      var carril = horizonte.top + horizonte.height * .63;
      if (carril >= abajoVisible && verEventos) {
        var bajoBoton = verEventos.getBoundingClientRect().bottom + 16;
        if (bajoBoton > arribaVisible && bajoBoton < abajoVisible) carril = bajoBoton;
      }
      var y = Math.max(arribaVisible + 12, Math.min(carril, abajoVisible - 36)) - caja.top;
      var pasos = [.19, .48, .77].map(function (fraccion) {
        var x = caja.width * fraccion;
        var v = ventanas.reduce(function (mejor, actual) {
          return Math.abs(actual.x - x) < Math.abs(mejor.x - x) ? actual : mejor;
        }, { x: x - caja.width * .1 });
        if (!v.el) return { transform: "translate(" + x + "px," + y + "px)", offset: fraccion, opacity: 1 };
        var offset = v.x / caja.width;
        v.el.animate([{ opacity: .6 }, { opacity: 1, fill: "#19B8E8", offset: .22 }, { opacity: .6 }], { duration: 620, delay: duracion * offset });
        return { transform: "translate(" + v.x + "px," + v.y + "px)", offset: offset, opacity: 1 };
      });
      pulso = document.createElement("span");
      pulso.className = "pulso-valle";
      pulso.setAttribute("aria-hidden", "true");
      hero.appendChild(pulso);
      pulso.animate([{ transform: "translate(0," + y + "px)", opacity: 0 }].concat(pasos, {
        transform: "translate(" + caja.width + "px," + y + "px)", opacity: 0
      }), duracion).onfinish = function () { pulso.remove(); pulso = null; };
    }
    if (verEventos) verEventos.addEventListener("click", function () { pulsoValle(true); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        clearInterval(ronda);
        if (!entradas[0].isIntersecting) return;
        pulsoValle(false);
        ronda = setInterval(function () { pulsoValle(false); }, 16000);
      }).observe(hero);
    }
  }

  cargar();
})();
