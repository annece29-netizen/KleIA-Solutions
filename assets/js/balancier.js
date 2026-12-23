/* Balancier du haut de page (mis en ligne le 23/12/2026). Sans dépendance.
   Le fil passe d'un côté à l'autre ; la question change quand elle est
   entièrement cachée (balancier tout à droite). Le pendentif reste dans
   l'écran : l'amplitude est limitée par la largeur disponible.
   Allègement : les tailles des textes ne sont mesurées que lorsqu'elles
   peuvent changer (chargement des polices, redimensionnement, nouvelle
   question), et l'animation s'arrête quand le balancier n'est plus visible,
   quand l'onglet est caché ou quand le visiteur clique sur Pause. */
(function () {
  "use strict";
  var stage = document.getElementById("kb-stage");
  if (!stage) return;
  var layerA = stage.querySelector(".kb-layer-a");
  var layerB = stage.querySelector(".kb-layer-b");
  var textA = layerA.querySelector(".kb-big");
  var textB = layerB.querySelector(".kb-big");
  var cord = stage.querySelector(".kb-cord");
  var bob = stage.querySelector(".kb-bob");
  var btn = document.getElementById("kb-pause");
  var questions = (stage.getAttribute("data-questions") || "").split("|");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var PERIOD = 4.6; /* secondes pour un aller-retour */

  var phase = -Math.PI / 2, amp = null, last = null, current = 0;
  var raf = 0, visible = true, paused = false;
  var m = null, dirty = true;

  /* Mesures (lecture de la mise en page) : seulement quand "dirty" */
  function measure() {
    var W = stage.clientWidth, H = stage.clientHeight, px = W / 2;
    var sr = stage.getBoundingClientRect(), top = H, half = 0;
    [textA, textB].forEach(function (t) {
      var r = t.getBoundingClientRect();
      top = Math.min(top, r.top - sr.top);
      half = Math.max(half, Math.abs(r.left - sr.left - px), Math.abs(r.right - sr.left - px));
    });
    m = { W: W, H: H, top: top, half: half, bw: bob.offsetWidth };
    dirty = false;
  }

  function running() {
    return visible && !paused && !document.hidden && !reduced.matches;
  }

  function draw(smooth) {
    if (dirty || !m) measure();
    var W = m.W, H = m.H, bw = m.bw, small = W < 720, px = W / 2;
    /* Accroche au-dessus de l'écran. Sur PC, fil long : le pendentif remonte
       peu en bout de course. Sur téléphone, fil presque vertical : il cache
       bien le texte sans sortir de l'écran. */
    var py = (small ? -2.0 : (W >= 961 ? -1.2 : -0.55)) * H;
    var rest = W >= 961 ? Math.min(0.84 * H, H - bw - 16) : 0.74 * H;
    var L = rest - py;
    var limit = Math.asin(Math.max(0, Math.min(1, (W / 2 - bw / 2 - 8) / L)));
    var target = Math.min(limit, Math.atan((m.half + (small ? 6 : 28)) / Math.max(60, m.top - py)));
    amp = (amp === null || !smooth) ? target : amp + (target - amp) * 0.04;

    var theta = reduced.matches ? -amp : amp * Math.sin(phase);
    var tn = Math.tan(theta);
    var a = px + (-10 - py) * tn, b = px + (H + 10 - py) * tn;
    layerA.style.clipPath = "polygon(-10px -10px, " + a + "px -10px, " + b + "px " + (H + 10) + "px, -10px " + (H + 10) + "px)";
    layerB.style.clipPath = "polygon(" + a + "px -10px, " + (W + 10) + "px -10px, " + (W + 10) + "px " + (H + 10) + "px, " + b + "px " + (H + 10) + "px)";
    cord.style.height = (L - 12) + "px";
    cord.style.transform = "translate(" + (px - 1) + "px," + py + "px) rotate(" + (-theta) + "rad)";
    var bx = px + L * Math.sin(theta), by = py + L * Math.cos(theta);
    bob.style.transform = "translate(" + (bx - bw / 2) + "px," + by + "px) rotate(" + (-theta) + "rad)";
  }

  function frame(now) {
    raf = 0;
    var go = running();
    if (go) {
      var dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      phase += dt * 2 * Math.PI / PERIOD;
      var n = questions.length;
      var cycle = Math.floor((phase - Math.PI / 2) / (2 * Math.PI)) + 1;
      var i = ((cycle % n) + n) % n;
      if (i !== current) {
        current = i;
        textB.textContent = questions[i];
        dirty = true; /* nouvelle question : nouvelle taille à mesurer */
      }
    } else {
      last = null;
    }
    draw(go);
    if (go) raf = requestAnimationFrame(frame);
  }

  /* Redessine une fois, et relance la boucle si l'animation doit tourner */
  function kick() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(function () { dirty = true; kick(); }).observe(stage);
  } else {
    window.addEventListener("resize", function () { dirty = true; kick(); });
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      last = null;
      kick();
    }).observe(stage);
  }
  document.addEventListener("visibilitychange", function () { last = null; kick(); });
  if (reduced.addEventListener) reduced.addEventListener("change", function () { last = null; kick(); });
  else if (reduced.addListener) reduced.addListener(function () { last = null; kick(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { dirty = true; kick(); });
  }

  if (btn) {
    btn.addEventListener("click", function () {
      paused = !paused;
      btn.classList.toggle("is-paused", paused);
      btn.setAttribute("aria-label", paused ? "Relancer l'animation" : "Mettre l'animation en pause");
      last = null;
      kick();
    });
  }

  kick();
})();
