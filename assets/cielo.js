(function () {
  "use strict";
  var hora = new Intl.DateTimeFormat("es-BO", { timeZone: "America/La_Paz", hour: "numeric", hourCycle: "h23" });
  var raiz = document.documentElement;

  function actualizarCielo() {
    var h = Number(hora.format(new Date()));
    var cielo = (h >= 19 || h < 5) ? "noche" : h < 8 ? "amanecer" : h < 17 ? "dia" : "atardecer";
    if (raiz.dataset.sky !== cielo) raiz.dataset.sky = cielo;
  }

  actualizarCielo();
  window.CUMULO_ACTUALIZAR_CIELO = actualizarCielo;
}());
