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
      end: "2026-12-17T20:45:00-04:00",
      location: "UPDS Cochabamba · Irigoyen 1555",
       description: "Taller para principiantes: instala Kiro, el IDE con IA de AWS, crea y personaliza tu carta de Navidad digital con Kiro y publícala con Amazon S3 y CloudFront. Trae tu laptop."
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
    if (listo(u)) { a.setAttribute("href", u); a.hidden = false; externo(a, u); return; }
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

  function material(d, clase) {
    return (listo(d.resourcesUrl) ? '<button type="button" class="btn ' + clase + ' recursos" disabled>Recursos</button>' : '') +
      (listo(d.showcaseUrl) ? '<button type="button" class="btn ' + clase + ' galeria" disabled>Galería</button>' : '');
  }

  function destacadoLuma(d, enCurso) {
    var src = "https://luma.com/embed/event/" + encodeURIComponent(d.lumaId) + "/simple";
    var dia = cap(fmt({ weekday: "long" }).format(d.start));
    var mesLargo = fmt({ month: "long" }).format(d.start);
    var fin = fHora.format(d.end);
    var abrir = "https://luma.com/event/" + encodeURIComponent(d.lumaId);
    return '<article class="dl' + (enCurso ? ' dl-vivo' : '') + '">' +
      '<div class="dl-info">' + NUBE_DL +
        '<h3>' + esc(d.title) + '</h3>' +
        '<p class="dl-cuando">' + (enCurso ? '<span class="ev-vivo">En vivo</span>' : 'Próximo evento') + '</p>' +
        '<div class="dl-fecha"><b>' + esc(fNum.format(d.start)) + '</b><span>' + esc(mesLargo) + '<br>' + esc(dia) + ' · ' + esc(fHora.format(d.start)) + '–' + esc(fin) + '</span></div>' +
        '<p class="dl-lugar">' + ICON_PIN + esc(d.location || "Por confirmar") + '</p>' +
        '<a class="btn btn-blanco dl-abrir" href="' + esc(abrir) + '" target="_blank" rel="noopener">Abrir en Luma ' + ICON_ARROW + '</a>' +
        (enCurso ? "" : '<div class="cuenta" data-cuenta="' + d.start.getTime() + '" aria-label="Cuenta regresiva"><div><b data-u="d">00</b><small>días</small></div><div><b data-u="h">00</b><small>horas</small></div><div><b data-u="m">00</b><small>min</small></div><div><b data-u="s">00</b><small>seg</small></div></div>') +
        '<a class="dl-cal" href="' + esc(gcal(d)) + '" target="_blank" rel="noopener">Agregar a Google Calendar</a>' +
        (d.resourcesUrl || d.showcaseUrl ? '<div class="chips">' + material(d, 'btn-linea') + '</div>' : '') +
        '<small>Instala Kiro e inicia sesión 24h antes desde casa.</small>' +
      '</div>' +
      '<div class="dl-embed">' +
        '<div class="dl-marco"><p class="dl-carga">Cargando la inscripción…</p>' +
          '<iframe src="' + esc(src) + '" title="Inscripción en Luma: ' + esc(d.title) + '" loading="lazy" allow="fullscreen; payment" referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
        '</div>' +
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
      cont.innerHTML = '<div class="vacio"><p>Estamos preparando el próximo evento. Síguenos y te enteras primero.</p>' +
        '<a class="btn btn-oscuro" href="#redes">Ver nuestras redes ' + ICON_ARROW + '</a></div>';
      return;
    }
    var d = prox[0], enCurso = d.start.getTime() <= ahora;
    DESTACADO = d;
    var url = enlaceEv(d), ext = /^https?:/.test(url) ? ' target="_blank" rel="noopener"' : "";
    var html = (d.lumaId && CFG.lumaEmbed !== false) ? destacadoLuma(d, enCurso) : '<article class="destacado"><div class="medio">' + medio(d, 0) + '</div><div class="info">' + chips(d, enCurso) +
      '<h3>' + esc(d.title) + '</h3><div class="meta"><span>' + ICON_CLOCK + esc(cuando(d)) + '</span><span>' + ICON_PIN + esc(d.location || "Por confirmar") + '</span></div>' +
      (d.description ? '<p class="desc">' + esc(d.description) + '</p>' : "") +
      (enCurso ? "" : '<div class="cuenta" data-cuenta="' + d.start.getTime() + '" aria-label="Cuenta regresiva"><div><b data-u="d">00</b><small>días</small></div><div><b data-u="h">00</b><small>horas</small></div><div><b data-u="m">00</b><small>min</small></div><div><b data-u="s">00</b><small>seg</small></div></div>') +
      '<div class="acc"><a class="btn btn-oscuro" href="' + esc(url) + '"' + ext + lumaAttr(d) + '>' + esc(textoCta(d)) + ' ' + ICON_ARROW + '</a>' +
      '<a class="btn btn-linea-o" href="' + esc(gcal(d)) + '" target="_blank" rel="noopener">Agregar a Google Calendar</a>' +
       material(d, 'btn-linea-o') + '</div>' +
      '<small>Instala Kiro e inicia sesión 24h antes desde casa.</small></div></article>';
    if (prox.length > 1) {
      html += '<div class="lista-ev">' + prox.slice(1).map(function (e, i) {
        var u = enlaceEv(e), x = /^https?:/.test(u) ? ' target="_blank" rel="noopener"' : "";
        return '<a class="tarjeta-ev" href="' + esc(u) + '"' + x + lumaAttr(e) + '><div class="medio">' + medio(e, i + 1) + '</div><div class="cuerpo">' +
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
        ? "La vitrina muestra <b>" + n + "</b> " + (n === 1 ? "evento próximo" : "eventos próximos") + ". La agenda se guarda en GitHub y la inscripción se carga desde Luma."
        : "La agenda se guarda en GitHub y la inscripción se carga desde Luma.";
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

  /* ---------- 6. movimiento: parallax, cabecera, menú y volver arriba */
  var cab = q("#cab");
  var valle = q(".hero .skyline");
  if (valle) {
    var capas = qa(".capa", valle);
    function ajustarValle() {
      if (!valle.clientWidth || !valle.clientHeight) return;
      var tramo = Math.max(4800, Math.ceil(valle.clientWidth * 420 / valle.clientHeight) + 320);
      capas.forEach(function (capa) {
        if (capa.dataset.ciclo === String(tramo)) return;
        // The neutral extension keeps both copies of each landmark farther apart than the viewport.
        var relleno = q("[data-relleno]", capa), copia = q("[data-repeticion]", capa);
        var copiaRelleno = q("[data-repeticion-relleno]", capa), extra = tramo - 4800;
        relleno.setAttribute("transform", "translate(4800) scale(" + extra + " 1)");
        copia.setAttribute("x", tramo);
        copia.removeAttribute("display");
        copiaRelleno.setAttribute("x", tramo);
        copiaRelleno.removeAttribute("display");
        capa.setAttribute("viewBox", "0 0 " + tramo * 2 + " 420");
        capa.style.setProperty("--valle-ancho", tramo * 2);
        capa.style.setProperty("--valle-duracion", tramo / Number(capa.dataset.ritmo) + "s");
        capa.dataset.ciclo = tramo;
      });
    }
    ajustarValle();
    if ("ResizeObserver" in window) new ResizeObserver(ajustarValle).observe(valle);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        capas.forEach(function (capa) { capa.style.animationPlayState = entradas[0].isIntersecting ? "running" : "paused"; });
      }).observe(valle);
    }
  }
  var nube = q(".nube-hero .flota");
  var px = 0, sy = 0, pend = false;
  function aplicar() {
    pend = false;
    if (cab) cab.classList.toggle("solida", window.scrollY > 30);
    if (reduce) return;
    if (nube) nube.style.translate = (px * 14).toFixed(1) + "px " + (sy * -0.12).toFixed(1) + "px";
  }
  function pedir() { if (!pend) { pend = true; requestAnimationFrame(aplicar); } }
  window.addEventListener("scroll", function () { sy = Math.min(window.scrollY, 900); pedir(); }, { passive: true });
  if (hero && !reduce) hero.addEventListener("pointermove", function (e) { var r = hero.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; pedir(); });
  aplicar();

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
  var RAYO_LL = '<svg class="rayo" viewBox="0 0 44 76" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M25 2 13 27 24 25 17 45 22 43 14 67" stroke-width="1.6"/><path d="M19 39 31 36 35 49" opacity=".55"/></svg>';
  var capaLl = q("#lluvia");
  var tiempoLl = window.matchMedia("(prefers-reduced-motion: reduce)");
  var gotero, finLluvia, heroVisible = true;
  function al(a) { return a[Math.floor(Math.random() * a.length)]; }
  function detenerLluvia() {
    clearInterval(gotero);
    clearTimeout(finLluvia);
    finLluvia = null;
    capaLl.getAnimations({ subtree: true }).forEach(function (animacion) { animacion.cancel(); });
    capaLl.replaceChildren();
  }
  function lluvia() {
    if (tiempoLl.matches || finLluvia || !heroVisible || document.hidden) return;
    var W = hero.clientWidth, H = hero.clientHeight;
    var pal = al(PALABRAS);
    var ancho = Math.round(Math.max(155, Math.min(360, W * .28)));
    var y = H * (.15 + Math.random() * .05);
    var x = (W - ancho) * (.15 + Math.random() * .7);
    var T = 6200, t0 = performance.now();
    var cuandoRayo = Math.random() < .72 ? T * (.3 + Math.random() * .28) : Infinity;
    var nube = document.createElement("div");
    nube.className = "nube-lluvia"; nube.style.width = ancho + "px"; nube.innerHTML = NUBE_LL;
    capaLl.appendChild(nube);
    function posicion(x, y) { return "translate(" + x + "px," + y + "px)"; }
    nube.animate([
      { transform: posicion(x - 25, y - 6), opacity: 0, easing: "ease-out" },
      { transform: posicion(x, y), opacity: .75, offset: .16 },
      { transform: posicion(x + 32, y + 7), opacity: .75, offset: .72, easing: "ease-in" },
      { transform: posicion(x + 70, y + 2), opacity: 0 }
    ], { duration: T, fill: "forwards" });
    function gota(gx, gy) {
      var el = document.createElement("span"), palabra = Math.random() < .28;
      el.className = palabra ? "gota" + (Math.random() < .3 ? " c" : "") : "gota linea";
      if (palabra) el.textContent = al(pal);
      else el.style.height = (16 + Math.random() * 18) + "px";
      capaLl.appendChild(el);
      var dx = gx + 7 + Math.random() * 17;
      el.animate([
        { transform: posicion(gx, gy) + " translateY(-100%)", opacity: 0, easing: "ease-in" },
        { transform: posicion(gx + 3, gy + 45) + " translateY(-100%)", opacity: palabra ? .86 : .96, offset: .14, easing: "cubic-bezier(.4,.2,.65,.68)" },
        { transform: posicion(dx, hero.clientHeight), opacity: palabra ? .86 : .96 }
      ], { duration: 1500 + Math.random() * 550 }).onfinish = function () { el.remove(); };
    }
    gotero = setInterval(function () {
      var t = performance.now() - t0;
      if (t < T * .13) return;
      if (t > T * .68) { clearInterval(gotero); return; }
      var caja = capaLl.getBoundingClientRect(), n = nube.getBoundingClientRect();
      var gx = Math.min(W - 32, n.left - caja.left + ancho * (.18 + Math.random() * .62));
      var gy = n.bottom - caja.top - n.height * .06;
      if (t >= cuandoRayo) {
        cuandoRayo = Infinity;
        capaLl.insertAdjacentHTML("beforeend", RAYO_LL);
        var rayo = capaLl.lastElementChild;
        var origen = posicion(gx, gy - 6);
        rayo.animate([
          { transform: origen + " scale(.85,.7)", opacity: 0, easing: "ease-out" },
          { transform: origen + " scale(1)", opacity: .85, offset: .18 },
          { transform: origen + " scale(1)", opacity: 0 }
        ], { duration: 320 }).onfinish = function () { rayo.remove(); };
      }
      gota(gx, gy);
    }, 140);
    finLluvia = setTimeout(detenerLluvia, T + 900);
  }
  if (hero && capaLl && capaLl.animate) {
    function programar(espera) {
      setTimeout(function () {
        lluvia();
        programar(35000 + Math.random() * 15000);
      }, espera);
    }
    programar(4000 + Math.random() * 10000);
    tiempoLl.addEventListener("change", detenerLluvia);
    document.addEventListener("visibilitychange", function () { if (document.hidden && finLluvia) detenerLluvia(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        heroVisible = entradas[0].isIntersecting;
        if (!heroVisible && finLluvia) detenerLluvia();
      }).observe(hero);
    }
  }

  cargar();
})();
