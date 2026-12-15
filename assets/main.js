/* ==================================================================
   EDITA AQUÍ · enlaces de la comunidad
   - Un enlace vacío o con "REEMPLAZAR" no aparece en la página.
   - La agenda y el Laboratorio usan el catálogo publicado en el panel.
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

  if (hero && !reduce && Element.prototype.getAnimations) {
    var nubesFondo = qa('.cielo .drift', hero);
    var claveNubes = 'cumulo:nubes-fondo:v1';
    try {
      var fasesNubes = JSON.parse(sessionStorage.getItem(claveNubes));
      if (Array.isArray(fasesNubes) && fasesNubes.length === nubesFondo.length) {
        nubesFondo.forEach(function (nube, i) {
          var animacion = nube.getAnimations().find(function (a) { return a.animationName === 'deriva'; });
          if (animacion && Number.isFinite(fasesNubes[i]) && fasesNubes[i] >= 0) animacion.currentTime = fasesNubes[i];
        });
      }
    } catch {} // El cielo también funciona sin almacenamiento de sesión.
    window.addEventListener('pagehide', function () {
      var fases = nubesFondo.map(function (nube) {
        return nube.getAnimations().find(function (a) { return a.animationName === 'deriva'; })?.currentTime ?? null;
      });
      if (!fases.some(Number.isFinite)) return;
      try { sessionStorage.setItem(claveNubes, JSON.stringify(fases)); } catch {}
    });
  }
  hero?.classList.add('nubes-listas');

  /* ---------- 3. vitrina de eventos */
  var EVS = [], PAST = [], DESTACADO = null, estadoFeed = "unavailable", previewNow = null;
  var siguienteCambio = Infinity, caducaCopia = Infinity;
  var preview = false;
  try {
    preview = window.parent !== window && /^\/admin\/?$/.test(window.parent.location.pathname) &&
      new URLSearchParams(location.search).get("editorial-preview") === "1";
  } catch {}
  function reloj() { return previewNow === null ? Date.now() : previewNow; }
  function destino(raw, tipo) {
    if (typeof raw !== "string" || !raw || /[\\\s\u0000-\u001f]/.test(raw)) return "";
    if (/^\/(?!\/)/.test(raw) && tipo !== "luma") {
      var local = new URL(raw, location.origin);
      if (!/^\/(?!\/)/.test(local.pathname)) return "";
      if (tipo !== "imagen" || /^\/assets\/[\w/-]+\.(?:avif|jpe?g|png|webp|svg)$/i.test(local.pathname) && !local.search && !local.hash) return local.pathname + local.search + local.hash;
      return "";
    }
    if (preview && tipo === "imagen") return "";
    try {
      var url = new URL(raw);
      if (url.protocol !== "https:" || url.username || url.password || url.port) return "";
      if (tipo === "luma" && (!/^(luma\.com|lu\.ma)$/.test(url.hostname) ||
          !/^\/(?:event\/evt-[A-Za-z0-9]+|[\w-]+)$/.test(url.pathname) || url.search || url.hash)) return "";
      return url.href;
    } catch { return ""; }
  }
  function aEvento(e, i) {
    var s = new Date(e.start); if (isNaN(s.getTime())) return null;
    var f = new Date(e.end); if (!Number.isFinite(f.getTime()) || f <= s) return null;
    return { id: e.id || ("ev" + i), title: e.title || "Evento de Cúmulo", start: s, end: f, location: e.location || "",
      online: !!e.online, url: destino(e.url, "luma"), source: "luma", image: destino(e.image, "imagen"), description: e.description || "",
      resourcesUrl: destino(e.resourcesUrl), showcaseUrl: destino(e.showcaseUrl), instructions: e.instructions || "",
      lumaId: e.mode === "embed" && /^evt-[A-Za-z0-9]+$/.test(e.lumaId || "") ? e.lumaId : "" };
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
    if (ev.lumaId) return "Inscribirme aquí";
    return ev.source === "luma" ? "Inscribirme en Luma" : "Ver detalles";
  }
  function lumaAttr(ev) {
    return !preview && ev.lumaId ? ' data-luma-action="checkout" data-luma-event-id="' + esc(ev.lumaId) + '"' : "";
  }
  var lumaCargando = false;
  function activarLuma() {
    if (preview || !q("[data-luma-event-id]")) return;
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
    var abrir = enlaceEv(d);
    return '<article class="dl' + (enCurso ? ' dl-vivo' : '') + (d.lumaId ? '' : ' dl-sin-embed') + '">' +
      '<div class="dl-info">' + NUBE_DL +
        '<h3>' + esc(d.title) + '</h3>' +
        '<p class="dl-cuando">' + (enCurso ? '<span class="ev-vivo">En vivo</span>' : 'Próximo evento') + '</p>' +
        '<div class="dl-fecha"><b>' + esc(fNum.format(d.start)) + '</b><span>' + esc(mesLargo) + '<br>' + esc(dia) + ' · ' + esc(fHora.format(d.start)) + '–' + esc(fin) + '</span></div>' +
        (d.location || d.online ? '<p class="dl-lugar">' + ICON_PIN + esc(d.location || 'En línea') + '</p>' : '') +
        '<a class="btn btn-blanco dl-abrir" href="' + esc(abrir) + '" target="_blank" rel="noopener">Abrir en Luma ' + ICON_ARROW + '</a>' +
        (enCurso ? "" : '<div class="cuenta" data-cuenta="' + d.start.getTime() + '" aria-label="Cuenta regresiva"><div><b data-u="d">00</b><small>días</small></div><div><b data-u="h">00</b><small>horas</small></div><div><b data-u="m">00</b><small>min</small></div><div><b data-u="s">00</b><small>seg</small></div></div>') +
         '<a class="dl-cal" href="' + esc(gcal(d)) + '" target="_blank" rel="noopener">Agregar a Google Calendar</a>' +
        (d.instructions ? '<small>' + esc(d.instructions) + '</small>' : '') +
      '</div>' +
       (d.lumaId ? '<div class="dl-embed">' +
         '<div class="dl-marco">' + (preview ? '<p class="dl-carga">Aquí se mostrará la inscripción en Luma.</p>' :
           '<p class="dl-carga dl-carga-con-marco"><span>Cargando la inscripción…</span><span class="trazo" aria-hidden="true"></span></p>') +
           (preview ? '' : '<iframe src="' + esc(src) + '" title="Inscripción en Luma: ' + esc(d.title) + '" loading="lazy" allow="fullscreen; payment" referrerpolicy="strict-origin-when-cross-origin"></iframe>') +
         '</div>' +
       '</div>' : '') +
    '</article>';
  }

  function tryUnlock(container, d) {
    if (!container || !d || container.dataset.unlocked === '1') return;
    if (reloj() < d.start.getTime()) return;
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
    var ahora = reloj();
    var prox = EVS.filter(function (e) { return e.end.getTime() > ahora; });
    siguienteCambio = prox.reduce(function (min, e) {
      return Math.min(min, e.start.getTime() > ahora ? e.start.getTime() : Infinity, e.end.getTime());
    }, Infinity);
    var past = PAST.concat(EVS.filter(function (e) { return e.end.getTime() <= ahora; }))
      .sort(function (a, b) { return b.end - a.end; }).slice(0, 8);
    if (!prox.length) {
      DESTACADO = null;
      cont.innerHTML = '<div class="vacio"><p>' + (estadoFeed === 'unavailable' ? 'La agenda no está disponible por ahora.' : 'Estamos preparando el próximo evento. Síguenos y te enteras primero.') + '</p>' +
        '<a class="btn btn-oscuro" href="#redes">Ver nuestras redes ' + ICON_ARROW + '</a></div>' + lineaFechas(past, ahora);
      desactivarEnlaces(cont);
      return;
    }
    var d = prox.find(function (e) { return e.start.getTime() <= ahora; }) || prox[0];
    cont.innerHTML = destacadoLuma(d, d.start.getTime() <= ahora) + lineaFechas(past.concat(prox), ahora);
    desactivarEnlaces(cont);
    q('.dl-marco iframe', cont)?.addEventListener('load', function () {
      q('.dl-carga-con-marco', this.parentElement)?.remove();
    }, { once: true });
    tic();
  }
  function lineaFechas(eventos, ahora) {
    if (!eventos.length) return "";
    return '<div class="agenda-flujo"><h3>Fechas de Cúmulo</h3><ol role="list">' + eventos.slice().sort(function (a, b) { return a.start - b.start; }).map(function (e) {
      var finalizado = e.end.getTime() <= ahora, vivo = !finalizado && e.start.getTime() <= ahora;
      var titulo = '<span class="agenda-titulo">' + esc(e.title) + '</span>';
      if (!finalizado && e.url) titulo = '<a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + titulo + '</a>';
      return '<li' + (vivo ? ' class="agenda-vivo"' : '') + '><div class="agenda-nodo"><time datetime="' + e.start.toISOString() + '"><b>' + esc(fNum.format(e.start)) + '</b> ' + esc(mes(e.start)) + '</time>' + titulo + '<span class="agenda-estado' + (vivo ? ' ev-vivo' : '') + '">' + (vivo ? 'En vivo' : finalizado ? 'Finalizado' : esc(fHora.format(e.start))) + '</span></div></li>';
    }).join('') + '</ol></div>';
  }


  /* ---------- 4. reloj, cuentas regresivas y franja */
  function partes(ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000); return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 }; }
  function tic() {
    if (reloj() >= caducaCopia) { mostrar({ state: 'unavailable' }); return; }
    if (reloj() >= siguienteCambio) { pintar(); return; }
    qa("[data-cuenta]").forEach(function (c) {
      var t = partes(+c.getAttribute("data-cuenta") - reloj());
      ["d", "h", "m", "s"].forEach(function (k) { var b = q('[data-u="' + k + '"]', c); if (b) b.textContent = k === "d" ? String(t.d) : pad(t[k]); });
    });
  }
  setInterval(tic, 1000);
  setInterval(cielo, 60000);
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

  /* ---------- 6. movimiento: parallax, menú y volver arriba */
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

  var proyectos = q("#proyectos"), proyectosEstado = q("#proyectos-estado"), estadoTexto = q("#estado-txt");
  function pintarProyectos(datos) {
    if (!proyectos || !proyectosEstado) return;
    proyectos.replaceChildren();
      datos.forEach(function (dato) {
        if (!dato || typeof dato.nombre !== "string" || !dato.nombre.trim() ||
            typeof dato.descripcion !== "string" || !dato.descripcion.trim() ||
            typeof dato.repo !== "string" || !/^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/i.test(dato.repo) ||
            /\/\.{1,2}\/?$/.test(dato.repo)) return;

        var tarjeta = document.createElement("article");
        tarjeta.className = "proyecto";
        var portada = destino(dato.imagen, "imagen");
        if (portada) {
          var imagen = document.createElement("img");
          imagen.alt = "";
          imagen.loading = "lazy";
          imagen.addEventListener("error", function () { imagen.remove(); });
          imagen.src = portada;
          tarjeta.appendChild(imagen);
        }
        var titulo = document.createElement("h3"), enlace = document.createElement("a");
        enlace.href = dato.repo;
        enlace.textContent = dato.nombre;
        enlace.setAttribute("aria-label", dato.nombre + " en GitHub");
        titulo.appendChild(enlace);
        var descripcion = document.createElement("p");
        descripcion.textContent = dato.descripcion;
        tarjeta.append(titulo, descripcion);
        proyectos.appendChild(tarjeta);
      });
    proyectosEstado.textContent = estadoFeed === 'unavailable' ? 'El catálogo no está disponible por ahora.' :
      proyectos.childElementCount ? "¿Quieres mostrar lo que construiste?" : "Todavía no hay proyectos publicados. Comparte tu repositorio público con el equipo de Cúmulo.";
    desactivarEnlaces(proyectos);
  }

  function desactivarEnlaces(cont) {
    if (!preview) return;
    qa('a[href]', cont).forEach(function (link) {
      link.removeAttribute('href');
      link.setAttribute('role', 'link');
      link.setAttribute('aria-disabled', 'true');
    });
  }

  function mostrar(result) {
    estadoFeed = result.state;
    caducaCopia = result.state === 'cached' ? result.fetchedAt + 15 * 60 * 1000 : Infinity;
    var datos = result.data || { events: [], past: [], projects: [] };
    EVS = datos.events.map(aEvento).filter(Boolean).sort(function (a, b) { return a.start - b.start; });
    PAST = datos.past.map(aEvento).filter(Boolean);
    pintar(); pintarProyectos(datos.projects);
    q('#vitrina')?.setAttribute('aria-busy', 'false');
    proyectos?.setAttribute('aria-busy', 'false');
    if (estadoTexto && !preview) {
      estadoTexto.textContent = result.state === 'cached' ? 'Mostrando una copia pública de las ' + fHora.format(result.fetchedAt) + ' (hora de Bolivia).' :
        result.state === 'unavailable' ? 'Contenido temporalmente no disponible.' : '';
    }
  }
  if (preview) {
    document.documentElement.classList.add('vista-editorial');
    document.addEventListener('click', function (event) { if (event.target.closest('a')) event.preventDefault(); }, true);
    window.addEventListener('message', function (event) {
      var input = event.data;
      if (event.source !== window.parent || event.origin !== location.origin || input?.type !== 'cumulo:editorial-preview' || !['event', 'project'].includes(input.kind)) return;
      previewNow = Number.isFinite(input.now) ? input.now : null;
      document.documentElement.dataset.previewKind = input.kind;
      mostrar({ state: 'live', data: {
        events: input.data && input.kind === 'event' ? [input.data] : [], past: [],
        projects: input.data && input.kind === 'project' ? [input.data] : []
      } });
    });
    window.parent.postMessage({ type: 'cumulo:preview-ready' }, location.origin);
  } else {
    var storage;
    try { storage = window.localStorage; } catch {}
    var snapshot = window.CUMULO_PUBLIC_SNAPSHOT;
    if (snapshot) mostrar({ state: 'live', data: snapshot });
    else if (window.CumuloPublicFeed && window.CUMULO_BACKEND?.url && window.CUMULO_BACKEND?.key) {
      if (proyectosEstado) proyectosEstado.textContent = 'Cargando proyectos…';
      window.CumuloPublicFeed.load(window.CUMULO_BACKEND, window.fetch.bind(window), storage).then(mostrar);
    } else mostrar({ state: 'unavailable' });
  }
})();
