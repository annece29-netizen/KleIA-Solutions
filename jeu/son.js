/* La boîte à IA : bruitages, fabriqués par le navigateur (Web Audio), sans aucun fichier son.
   Son activé par défaut (décision AC du 10/12), bouton "son / muet" toujours visible dans la barre du haut.
   Le choix du joueur est gardé dans le navigateur. */
'use strict';
window.SON = (() => {
  const CLE = 'boite-a-ia-son';
  let actif = true;
  try { actif = localStorage.getItem(CLE) !== 'non'; } catch (e) { /* rien */ }
  let ctx = null;

  /* Le navigateur n'autorise le son qu'après un clic : on crée le moteur audio au premier son demandé. */
  function moteur() {
    if (!actif) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* Une note : fréquence (Hz), début (s après maintenant), durée (s), forme d'onde, volume. */
  function note(c, f, debut, duree, forme = 'sine', vol = 0.12, attaque = 0.012) {
    const t = c.currentTime + debut;
    const o = c.createOscillator(), g = c.createGain();
    o.type = forme; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attaque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + duree + 0.02);
  }

  /* Famille "kalimba" (piano à pouces, bois et métal), choisie par AC le 10/12 parmi 3 familles écoutées. */
  function kalimba(c, f, debut, duree = 0.9, vol = 0.13) {
    note(c, f, debut, duree, 'sine', vol, 0.004);
    note(c, f * 5.43, debut, 0.06, 'sine', vol * 0.35, 0.002);
    note(c, f * 2, debut, duree * 0.3, 'triangle', vol * 0.12, 0.004);
  }
  /* Souffle filtré (glissement de carte, petit choc de bois). */
  function bruit(c, debut, duree, freq, q, vol, freqFin) {
    const t = c.currentTime + debut, n = Math.max(1, Math.floor(c.sampleRate * duree));
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    fl.type = 'bandpass'; fl.frequency.setValueAtTime(freq, t); fl.Q.value = q;
    if (freqFin) fl.frequency.exponentialRampToValueAtTime(freqFin, t + duree);
    g.gain.setValueAtTime(vol, t);
    s.buffer = buf; s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(t);
  }

  const MI4 = 329.63, SOL4 = 392, LA4 = 440, DO5 = 523.25, RE5 = 587.33, MI5 = 659.25, SOL5 = 783.99, LA5 = 880,
    DO6 = 1046.5, MI6 = 1318.5, SOL6 = 1568;

  const sons = {
    /* Un point rose touché : une note au hasard, comme si le joueur composait en jouant. */
    pop(c) { kalimba(c, [DO5, RE5, MI5, SOL5, LA5][Math.floor(Math.random() * 5)], 0); },
    /* Étape réussie en entier : trois notes égrenées qui montent. */
    reussi(c) { [MI5, SOL5, DO6].forEach((f, k) => kalimba(c, f, k * 0.12, k === 2 ? 1.3 : 0.8)); },
    /* Étape réussie en partie : la phrase reste en suspens. */
    partiel(c) { [MI5, SOL5, LA5].forEach((f, k) => kalimba(c, f, k * 0.14, 0.7, k === 2 ? 0.07 : 0.13)); },
    /* Étape ratée : "tonk-tonk" étouffé, doux (pas de buzzer). */
    rate(c) { kalimba(c, LA4, 0, 0.25); kalimba(c, MI4, 0.16, 0.35); },
    /* Étape sans étoile (bonus, mode formation) : une seule note douce. */
    neutre(c) { kalimba(c, SOL5, 0, 0.6, 0.09); },
    /* Étoile gagnée : deux notes cristallines, juste après le son de réussite. */
    etoile(c) { [MI6, SOL6].forEach((f, k) => kalimba(c, f, 0.4 + k * 0.08, 0.9, 0.07)); },
    /* Carte ajoutée au carnet : la carte glisse dans une boîte en bois. */
    carte(c) { bruit(c, 0, 0.22, 700, 1.2, 0.25, 2600); bruit(c, 0.22, 0.04, 900, 6, 0.6); note(c, 180, 0.22, 0.12, 'sine', 0.15, 0.003); },
    /* Fin de la visite : petite mélodie puis accord. */
    fanfare(c) {
      [[DO5, 0], [MI5, 0.15], [SOL5, 0.3], [LA5, 0.45], [SOL5, 0.6], [MI5, 0.8], [SOL5, 0.95], [DO6, 1.15]].forEach(([f, d]) => kalimba(c, f, d, 0.8));
      [SOL4, DO5, MI5, SOL5, DO6].forEach((f, k) => kalimba(c, f, 1.5 + k * 0.03, 1.8, 0.09));
    }
  };

  function jouer(nom) {
    try { const c = moteur(); if (c && sons[nom]) sons[nom](c); } catch (e) { /* le jeu continue sans son */ }
  }
  function basculer() {
    actif = !actif;
    try { localStorage.setItem(CLE, actif ? 'oui' : 'non'); } catch (e) { /* rien */ }
    if (actif) jouer('pop');
    return actif;
  }
  return { jouer, basculer, actif: () => actif };
})();
