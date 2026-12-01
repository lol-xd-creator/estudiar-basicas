// Aplica el tema antes de pintar (sin parpadeo): el elegido, o por la hora
// del día (de 7 a 19 h, día). Script clásico y síncrono a propósito.
(function () {
  var t = null;
  try { t = localStorage.getItem("matematica.theme"); } catch (e) {}
  if (t !== "noche" && t !== "dia" && t !== "neon") t = "neon"; // de entrada, el tema neón
  document.documentElement.dataset.theme = t;
})();
