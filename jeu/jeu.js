/* La boîte à IA : moteur du jeu (écrans, sauvegarde, bulles, mini-jeux, carnet, mode formation).
   Les textes sont dans donnees/profils.js et donnees/pieces.js. Rien n'est envoyé nulle part :
   la progression reste dans le navigateur (localStorage). */
'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ecran = $('#ecran');
  const TOTAL = 27;
  const ITERATIONS = 'https://iterationsannececile.substack.com/subscribe';

  /* ================= Sauvegarde ================= */
  const CLE = 'boite-a-ia-v1';
  const etatDefaut = () => ({
    profil: null, etoiles: {}, cartes: {}, visitees: {}, vueVue: false,
    formation: { actif: false, equipes: [{ nom: 'Équipe 1', points: 0 }, { nom: 'Équipe 2', points: 0 }], parcours: 'libre', chrono: false, plie: false }
  });
  let E = charger();
  /* Mode formation réservé à Anne-Cécile (13/12) : invisible pour les joueurs. Il se déverrouille une fois par appareil
     en ouvrant index.html?formatrice=LE-CODE ; le code n'est pas dans le site, seulement son empreinte SHA-256.
     (Site statique : c'est une porte cachée, pas une protection forte. Le contenu des pièces est public de toute façon.) */
  const EMPREINTE_FORMATRICE = '07fecd351dcfa3ecf3c21bda9e9c3c31b20cd2a211273847f144016c77233bfa';
  const CLE_FORMATRICE = 'boite-a-ia-formatrice';
  const formatrice = () => { try { return localStorage.getItem(CLE_FORMATRICE) === EMPREINTE_FORMATRICE; } catch (e) { return false; } };
  async function verifierCodeFormatrice() {
    const q = new URLSearchParams(location.search), code = q.get('formatrice');
    if (code == null) return;
    q.delete('formatrice');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
    try {
      if (code === 'oublier') { localStorage.removeItem(CLE_FORMATRICE); return; }
      const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.trim()));
      const hex = [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
      if (hex === EMPREINTE_FORMATRICE) { localStorage.setItem(CLE_FORMATRICE, hex); if (!location.hash) location.hash = '#formation'; }
    } catch (err) { /* navigateur sans chiffrement : rien */ }
  }
  /* Sur un autre appareil, un mode formation enregistré est coupé. */
  if (!formatrice() && E.formation.actif) { E.formation.actif = false; sauver(); }
  /* Version dynamique (13/12) : en visite libre, chaque pièce se joue dans piece.html (sauvegarde "boite-a-ia-essai").
     Le mode formation garde les pièces de ce fichier (équipes, "Révéler la réponse"). */
  const CLE_DYN = 'boite-a-ia-essai';
  const dyn = () => { try { return JSON.parse(localStorage.getItem(CLE_DYN)) || {}; } catch (e) { return {}; } };
  const solo = () => !E.formation.actif;
  const maxDyn = id => (window.MISSIONS && MISSIONS[id] ? MISSIONS[id].missions.length + 1 : 3);
  const allerPiece = id => { if (solo()) location.href = 'piece.html?piece=' + id; else location.hash = '#piece-' + id; };
  const visitee = id => { if (!solo()) return !!E.visitees[id]; const d = dyn(); return !!((d.records && d.records[id] != null) || (d.cles && d.cles[id]) || (id === 'coffre' && d.coffre)); };
  function charger() {
    try {
      const s = JSON.parse(localStorage.getItem(CLE));
      if (s && typeof s === 'object') {
        const d = etatDefaut();
        return Object.assign(d, s, { formation: Object.assign(d.formation, s.formation || {}) });
      }
    } catch (e) { /* stockage indisponible : on joue sans sauvegarde */ }
    return etatDefaut();
  }
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(E)); } catch (e) { /* rien */ } }

  /* ================= Raccourcis ================= */
  const profil = () => PROFILS[E.profil];
  const decor = () => profil().decor;
  const infoPiece = id => (id === 'coffre' ? COFFRE : profil().pieces[id]);
  const prenom = perso => perso.split(',')[0].trim();
  const nomImage = id => (id === 'coffre' ? 'coffre-fort' : decor() + '-' + id);
  /* Étoiles d'une étape : nombre (ancienne sauvegarde : true = 1). */
  const valEtoile = v => (v === true ? 1 : (+v || 0));
  const etoilesPiece = id => (solo() ? ((dyn().etoiles || {})[id] || 0) : (E.etoiles[id] || []).reduce((t, v) => t + valEtoile(v), 0));
  const maxEtoiles = id => (solo() ? maxDyn(id) : 3);
  const totalMax = () => (solo() ? ORDRE_PIECES.reduce((t, id) => t + maxDyn(id), 0) : TOTAL);
  /* Un texte peut dépendre du décor : { artisan, restaurant, commerce, bureau }. */
  const DECORS = ['artisan', 'restaurant', 'commerce', 'bureau'];
  const selon = v => (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 4 && DECORS.every(k => k in v) ? v[decor()] : v);
  const resoudre = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, selon(v)]));
  const totalEtoiles = () => ORDRE_PIECES.reduce((t, id) => t + etoilesPiece(id), 0);
  const pieceFaite = id => { if (!solo()) return !!E.cartes[id]; const d = dyn(); return id === 'coffre' ? !!d.coffre : !!(d.cles && d.cles[id]); };
  const formation = () => E.formation.actif;
  const niveau = n => NIVEAUX.find(x => n <= x.max) || NIVEAUX[NIVEAUX.length - 1];
  const el = (tag, cls, html) => { const x = document.createElement(tag); if (cls) x.className = cls; if (html != null) x.innerHTML = html; return x; };
  const texte = (tag, cls, t) => { const x = el(tag, cls); x.textContent = t; return x; };
  const melanger = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  /* ================= Navigation ================= */
  function route() {
    fermer(true); arreterDialogue(); arreterChrono();
    const h = decodeURIComponent(location.hash.slice(1));
    ecran.innerHTML = '';
    if (!h) ecranAccueil();
    else if (h === 'profil') ecranProfil();
    else if (h === 'formation' && !formatrice()) { location.replace('#'); return; }
    else if (h === 'formation') ecranFormation();
    else if (!E.profil || !PROFILS[E.profil]) { location.replace('#profil'); return; }
    else if (h === 'vue') ecranVue();
    else if (h === 'carnet' && solo()) { location.replace('piece.html?fin'); return; }
    else if (h === 'carnet') ecranFin();
    else if (h.startsWith('piece-') && solo() && ORDRE_PIECES.includes(h.slice(6))) { location.replace('piece.html?piece=' + h.slice(6)); return; }
    else if (h.startsWith('piece-') && ORDRE_PIECES.includes(h.slice(6))) ecranPiece(h.slice(6));
    else { location.replace('#vue'); return; }
    majBarre();
    window.scrollTo(0, 0);
    ecran.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', route);

  /* ================= Bouton son / muet ================= */
  const ICONE_SON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  const ICONE_MUET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m16 9 6 6"/><path d="m22 9-6 6"/></svg>';
  function majBoutonSon() {
    const b = $('#boutonSon'), on = SON.actif();
    b.innerHTML = on ? ICONE_SON : ICONE_MUET;
    b.classList.toggle('muet', !on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    const t = on ? 'Couper le son' : 'Remettre le son';
    b.setAttribute('aria-label', t); b.title = t;
  }
  $('#boutonSon').addEventListener('click', () => { SON.basculer(); majBoutonSon(); });
  majBoutonSon();

  function majBarre() {
    const avecProfil = !!(E.profil && PROFILS[E.profil]);
    $('#lienVue').classList.toggle('cache', !avecProfil);
    $('#lienCarnet').classList.toggle('cache', !avecProfil);
    const p = $('#pastilleEtoiles');
    p.classList.toggle('cache', !avecProfil || formation());
    p.innerHTML = `<span class="etoile">★</span> ${totalEtoiles()} / ${totalMax()}`;
    p.setAttribute('aria-label', `${totalEtoiles()} étoiles sur ${totalMax()}`);
    $('#lienCarnet').href = solo() ? 'piece.html?fin' : '#carnet';
    $('#lienCarnet').textContent = solo() ? 'Mon résultat' : 'Mon carnet';
    $('#badgeFormation').classList.toggle('cache', !formation());
    document.body.classList.toggle('formation', formation());
    majScores();
  }

  /* ================= Scène : image + boucle vidéo ================= */
  function scene(nom, alt) {
    const d = el('div', 'scene');
    const img = el('img', 'affiche');
    img.src = `medias/images/${nom}.webp`; img.alt = alt; img.width = 1000; img.height = 1000;
    d.appendChild(img);
    if (!calme) {
      const v = el('video');
      v.muted = true; v.loop = true; v.playsInline = true;
      ['muted', 'playsinline', 'loop', 'autoplay'].forEach(a => v.setAttribute(a, ''));
      v.setAttribute('aria-hidden', 'true');
      v.preload = 'auto';
      v.src = `medias/boucles/${nom}-boucle.mp4`;
      /* Safari sur iPhone ne charge rien tant qu'on n'a pas demandé la lecture : on la demande tout de suite. */
      v.addEventListener('playing', () => v.classList.add('visible'), { once: true });
      d.appendChild(v);
      const lancer = v.play();
      if (lancer) lancer.catch(() => {});
    }
    return d;
  }

  function zone(sceneEl, [x, y], etiquette, aria, action) {
    const b = el('button', 'zone');
    b.type = 'button';
    b.style.left = x + '%'; b.style.top = y + '%';
    b.setAttribute('aria-label', aria);
    b.innerHTML = '<span class="point"></span>';
    b.appendChild(texte('span', 'etiquette', etiquette));
    b.addEventListener('click', e => { SON.jouer('pop'); action(e); });
    sceneEl.appendChild(b);
    return b;
  }

  /* ================= Bulles de dialogue ================= */
  let D = null;
  function preparerDialogue(sceneEl, personnes, aide) {
    const bulle = el('div', 'bulle');
    bulle.setAttribute('role', 'button'); bulle.tabIndex = 0; bulle.setAttribute('aria-live', 'polite');
    bulle.innerHTML = '<span class="qui"></span><span class="txt"></span><span class="suite">Cliquez pour passer ›</span>';
    const marqueur = el('div', 'marqueur'); marqueur.setAttribute('aria-hidden', 'true');
    sceneEl.appendChild(bulle); sceneEl.appendChild(marqueur);
    D = { sceneEl, bulle, marqueur, personnes, aide, file: [], minuteur: null, texte: '', ensuite: null, qui: null };
    bulle.addEventListener('click', cliquerBulle);
    bulle.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cliquerBulle(); } });
    modeEcran();
  }
  function arreterDialogue() { if (D) { clearInterval(D.minuteur); clearTimeout(D.auto); D = null; } document.body.classList.remove('mobile'); }
  function modeEcran() {
    if (!D) return false;
    const mobile = D.sceneEl.getBoundingClientRect().width < 520;
    document.body.classList.toggle('mobile', mobile);
    if (mobile && D.bulle.parentElement === D.sceneEl) D.sceneEl.after(D.bulle);
    if (!mobile && D.bulle.parentElement !== D.sceneEl) D.sceneEl.appendChild(D.bulle);
    return mobile;
  }
  function placerBulle(qui) {
    const [ax, ay] = D.personnes[qui].ancre;
    if (modeEcran()) {
      D.marqueur.style.left = ax + '%'; D.marqueur.style.top = ay + '%';
      D.marqueur.classList.add('visible');
      return;
    }
    D.marqueur.classList.remove('visible');
    const s = D.sceneEl.getBoundingClientRect(), b = D.bulle;
    b.style.left = '0px'; b.style.top = '0px';
    const w = b.offsetWidth, h = b.offsetHeight;
    const px = ax / 100 * s.width, py = ay / 100 * s.height;
    const left = Math.max(8, Math.min(px - 34, s.width - w - 8));
    b.style.left = left + 'px';
    b.style.top = Math.max(8, py - h - 10) + 'px';
    b.style.setProperty('--pointe', Math.max(14, Math.min(px - left - 8, w - 30)) + 'px');
  }
  function dire(lignes, ensuite) {
    if (!D) return;
    D.file = lignes.slice(); D.ensuite = ensuite || null;
    zonesActives(false);
    suivant();
  }
  /* La phrase est entièrement affichée : on laisse le temps de la lire, puis on passe à la suivante toute seule. */
  function finirLigne() {
    clearInterval(D.minuteur);
    $('.txt', D.bulle).textContent = D.texte;
    D.bulle.classList.add('finie');
    clearTimeout(D.auto);
    /* Rythme de lecture confortable sur téléphone (retour des testeuses du 14/12) : 2,5 s + 60 ms par lettre. */
    D.auto = setTimeout(suivant, 2500 + D.texte.length * 60);
  }
  function suivant() {
    if (!D) return;
    clearInterval(D.minuteur); clearTimeout(D.auto);
    const ligne = D.file.shift();
    if (!ligne) {
      D.bulle.classList.remove('ouverte', 'finie');
      D.marqueur.classList.remove('visible');
      D.qui = null;
      if (D.ensuite) { const f = D.ensuite; D.ensuite = null; f(); }
      return;
    }
    D.qui = ligne.qui; D.texte = ligne.texte;
    $('.qui', D.bulle).textContent = D.personnes[ligne.qui].nom;
    const t = $('.txt', D.bulle);
    t.textContent = D.texte;
    D.bulle.classList.remove('finie');
    placerBulle(ligne.qui);
    D.bulle.classList.add('ouverte');
    if (calme) { finirLigne(); return; }
    t.textContent = '';
    let i = 0;
    D.minuteur = setInterval(() => {
      i++; t.textContent = D.texte.slice(0, i);
      if (i >= D.texte.length) finirLigne();
    }, 28);
  }
  function cliquerBulle() {
    if (!D || !D.bulle.classList.contains('ouverte')) return;
    if (!D.bulle.classList.contains('finie')) finirLigne();
    else suivant();
  }
  function zonesActives(oui) {
    if (!D) return;
    $$('.zone', D.sceneEl).forEach(z => z.classList.toggle('active', oui));
    if (D.aide) D.aide.textContent = oui ? 'Cliquez sur un point rose. Les points déjà visités deviennent gris.' : 'Les bulles avancent toutes seules. Cliquez dessus pour aller plus vite.';
  }
  window.addEventListener('resize', () => { if (D) { if (D.qui) placerBulle(D.qui); else modeEcran(); } });

  /* ================= Panneau ================= */
  const voile = $('#voile'), panneau = $('#panneau');
  let retourFocus = null;
  function ouvrir(petit, titre) {
    retourFocus = document.activeElement;
    panneau.innerHTML = '';
    const ent = el('div', 'entete');
    const g = el('div');
    g.appendChild(texte('small', '', petit));
    const h = texte('h2', '', titre); h.id = 'panneauTitre'; g.appendChild(h);
    const f = el('button', 'fermer', '✕'); f.type = 'button'; f.setAttribute('aria-label', 'Fermer'); f.addEventListener('click', () => fermer());
    ent.appendChild(g); ent.appendChild(f);
    panneau.appendChild(ent);
    const corps = el('div');
    panneau.appendChild(corps);
    voile.classList.add('ouvert');
    panneau.scrollTop = 0;
    f.focus();
    return corps;
  }
  let apresFermeture = null;
  function fermer(silencieux) {
    if (!voile.classList.contains('ouvert')) return;
    voile.classList.remove('ouvert');
    panneau.innerHTML = '';
    if (!silencieux) {
      if (retourFocus && document.contains(retourFocus)) retourFocus.focus();
      if (apresFermeture) { const f = apresFermeture; apresFermeture = null; f(); }
    } else apresFermeture = null;
  }
  voile.addEventListener('click', e => { if (e.target === voile) fermer(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && voile.classList.contains('ouvert')) fermer(); });

  let tId;
  function toast(t) { const x = $('#toast'); x.textContent = t; x.classList.add('vu'); clearTimeout(tId); tId = setTimeout(() => x.classList.remove('vu'), 2400); }
  function copier(t) {
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(
      () => toast('Prompt copié. Collez-le dans ChatGPT ou Claude.'),
      () => toast('Sélectionnez le texte pour le copier.'));
  }

  /* ================= Écran d'accueil ================= */
  function ecranAccueil() {
    const w = el('div', 'accueil');
    const g = el('div');
    g.innerHTML = `<h1>La boîte <span>à IA</span></h1>
      <p class="sous-titre">Visitez une entreprise qui a déjà fait entrer l'IA dans chaque service. Repartez avec les bons réflexes et un carnet de prompts prêts à l'emploi.</p>
      <p class="petit">Environ une heure pour tout voir, 5 à 10 minutes par pièce. Vous pouvez vous arrêter quand vous voulez : votre progression reste enregistrée sur cet appareil.</p>`;
    if (E.profil && PROFILS[E.profil] && ORDRE_PIECES.some(visitee)) {
      const r = el('div', 'reprise');
      r.appendChild(texte('p', '', `Vous avez déjà commencé la visite (${PROFILS[E.profil].carte}, ${totalEtoiles()} étoile${totalEtoiles() > 1 ? 's' : ''}).`));
      const a = el('a', 'btn', 'Reprendre la visite'); a.href = '#vue';
      r.appendChild(a);
      g.appendChild(r);
    }
    const b1 = el('a', 'btn', 'Commencer la visite'); b1.href = '#profil';
    g.appendChild(b1);
    if (formatrice()) { const b2 = el('a', 'btn clair', 'Mode formation'); b2.href = '#formation'; g.appendChild(b2); }
    g.appendChild(texte('p', 'mention', 'Jeu gratuit, sans inscription. Rien de ce que vous faites ici n\'est envoyé nulle part.'));
    const v = el('div', 'visuel');
    v.appendChild(scene('vue-' + (E.profil && PROFILS[E.profil] ? decor() : 'bureau'), "Une petite entreprise vue en coupe, comme une maquette : chaque pièce est un service, et Lia, la guide, attend à l'entrée."));
    w.appendChild(g); w.appendChild(v);
    ecran.appendChild(w);
  }

  /* ================= Choix du profil ================= */
  function ecranProfil() {
    const c = el('div', 'colonne');
    c.appendChild(texte('h1', 'titre-ecran', 'Quelle boîte vous ressemble le plus ?'));
    c.appendChild(liaDit('Bonjour, je suis Lia. Avant de vous faire visiter, dites-moi dans quel genre d\'entreprise vous travaillez : je vous emmènerai dans une boîte qui ressemble à la vôtre.'));
    ecran.appendChild(c);
    const g = el('div', 'profils');
    ['artisan', 'restaurant', 'commerce', 'bureau', 'salarie'].forEach(k => {
      const p = PROFILS[k];
      const b = el('button', 'carte-profil' + (E.profil === k ? ' choisi' : ''));
      b.type = 'button';
      const img = el('img'); img.src = `medias/images/vue-${p.decor}.webp`; img.alt = ''; img.loading = 'lazy';
      b.appendChild(img);
      b.appendChild(texte('b', '', p.carte));
      b.appendChild(texte('span', '', p.resume));
      b.addEventListener('click', () => { E.profil = k; sauver(); const d = dyn(); d.profil = k; try { localStorage.setItem(CLE_DYN, JSON.stringify(d)); } catch (e) { /* rien */ } location.hash = '#vue'; });
      g.appendChild(b);
    });
    ecran.appendChild(g);
  }
  function liaDit(t) {
    const d = el('div', 'lia-dit');
    d.appendChild(texte('p', '', t));
    return d;
  }

  /* ================= Vue d'ensemble ================= */
  function dansParcours(id) {
    const p = PARCOURS[E.formation.parcours];
    return !formation() || !p || !p.pieces || p.pieces.includes(id);
  }
  function etatTexte(id) {
    if (!PIECES[id].pret) return 'En préparation';
    if (!visitee(id)) return id === 'coffre' && solo() && !ORDRE_PIECES.filter(p => p !== 'coffre').every(pieceFaite) ? 'Fermé : il faut les 8 clés' : 'Pas encore visitée';
    const n = etoilesPiece(id), max = maxEtoiles(id);
    return (pieceFaite(id) ? 'Faite' : 'Commencée') + (formation() ? '' : ` · ${'★'.repeat(Math.min(n, max))}${'☆'.repeat(Math.max(0, max - n))}`);
  }
  function ecranVue() {
    const c = el('div', 'colonne');
    const ent = el('div', 'entete-piece');
    ent.innerHTML = `<div><small>Vue d'ensemble · ${PROFILS[E.profil].carte}</small><h1>La maison</h1></div>`;
    const changer = el('a', 'lien-barre', 'Changer de profil'); changer.href = '#profil';
    ent.appendChild(changer);
    c.appendChild(ent);
    const premiere = !E.vueVue;
    c.appendChild(liaDit(premiere
      ? "Voici la maison. Chaque pièce est un service, et dans chacune, quelqu'un a trouvé une façon de se faire aider par l'IA. Je vous conseille de commencer par l'accueil : on y pose les bases. Ensuite, entrez où vous voulez."
      : 'Où va-t-on maintenant ?'));
    E.vueVue = true; sauver();
    if (formation()) {
      const p = PARCOURS[E.formation.parcours];
      if (p && p.pieces) c.appendChild(texte('p', 'note', `Parcours : ${p.nom}.${p.plus ? ' Les pièces conseillées sont encadrées ; ajoutez-en ' + p.plus + ' au choix.' : ''}`));
    }
    const s = scene('vue-' + decor(), "L'entreprise vue en coupe. Chaque pièce est un service ; les points permettent d'y entrer.");
    s.classList.add('vue-ensemble');
    const pos = profil().vue;
    ORDRE_PIECES.forEach(id => {
      const info = infoPiece(id);
      const z = zone(s, pos[id], info.nom, `${info.nom}. ${info.sousTitre}. ${etatTexte(id)}.`, () => allerPiece(id));
      z.classList.add('active');
      z.title = `${info.nom}\n${info.sousTitre}\n${etatTexte(id)}`;
      if (pieceFaite(id)) z.classList.add('vue');
      else if (!PIECES[id].pret) z.classList.add('attente');
      if (!dansParcours(id) && E.formation.parcours === 'p30') z.classList.add('hors');
    });
    c.appendChild(s);
    const liste = el('div', 'liste-pieces');
    ORDRE_PIECES.forEach((id, i) => {
      const info = infoPiece(id);
      const b = el('button', 'piece-liste');
      b.type = 'button';
      if (formation() && PARCOURS[E.formation.parcours].pieces) b.classList.add(dansParcours(id) ? 'conseil' : (E.formation.parcours === 'p30' ? 'hors' : 'x'));
      else if (id === 'accueil' && !visitee('accueil')) b.classList.add('conseil');
      b.appendChild(texte('b', '', `${i + 1}. ${info.nom}`));
      b.appendChild(texte('i', '', info.sousTitre));
      b.appendChild(texte('span', '', etatTexte(id)));
      b.addEventListener('click', () => allerPiece(id));
      liste.appendChild(b);
    });
    c.appendChild(liste);
    ecran.appendChild(c);
  }

  /* ================= Pièce ================= */
  let chronoId = null;
  function arreterChrono() { clearInterval(chronoId); chronoId = null; }
  function ecranPiece(id) {
    const P = PIECES[id], info = infoPiece(id), num = ORDRE_PIECES.indexOf(id) + 1;
    const c = el('div', 'colonne');
    ecran.appendChild(c);   // dans la page dès le départ, pour que la scène ait sa vraie taille
    const ent = el('div', 'entete-piece');
    const g = el('div');
    g.appendChild(texte('small', '', `Pièce ${num} · ${PROFILS[E.profil].carte}`));
    g.appendChild(texte('h1', '', info.nom));
    g.appendChild(texte('p', '', info.sousTitre));
    ent.appendChild(g);
    const droite = el('span', 'pastille');
    if (formation() && E.formation.chrono) {
      droite.classList.add('chrono');
      const t0 = Date.now();
      const maj = () => { const s = Math.floor((Date.now() - t0) / 1000); droite.textContent = `⏱ ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
      maj(); chronoId = setInterval(maj, 1000);
      ent.appendChild(droite);
    } else if (!formation() && P.pret) {
      droite.id = 'etoilesPiece';
      droite.innerHTML = `<span class="etoile">★</span> ${etoilesPiece(id)} / 3`;
      ent.appendChild(droite);
    }
    c.appendChild(ent);

    const pos = P.scene && (P.scene[decor()] || P.scene.commun);
    const alt = pos && !pos.perso ? `${info.nom} : Lia, la guide en chemise rose.` : `${info.nom} : ${prenom(info.perso)} et Lia, la guide en chemise rose.`;
    const s = scene(nomImage(id), alt);
    c.appendChild(s);
    const aide = texte('p', 'aide', P.pret ? 'Chargement de la pièce…' : '');
    c.appendChild(aide);

    if (P.pret) monterPiece(id, s, aide);
    else {
      c.appendChild(liaDit(`${P.presentation} Cette pièce est encore en préparation : elle ouvre dans les prochains jours.`));
    }
    if (formation() && P.discussion) c.appendChild(blocDiscussion(P.discussion));

    const r = el('div', 'retour');
    const a = el('a', 'btn clair', '‹ Retour à la vue d\'ensemble'); a.href = '#vue';
    r.appendChild(a);
    c.appendChild(r);
    E.visitees[id] = true; sauver();
  }
  function blocDiscussion(qs) {
    const d = el('div', 'discuter');
    d.appendChild(texte('b', '', 'À discuter'));
    const ul = el('ul');
    qs.forEach(q => ul.appendChild(texte('li', '', q)));
    d.appendChild(ul);
    return d;
  }

  function monterPiece(id, s, aide) {
    const P = PIECES[id], info = infoPiece(id), dc = decor(), pos = P.scene[dc] || P.scene.commun;
    const nomPerso = prenom(info.perso);
    const personnes = { lia: { nom: 'Lia', ancre: pos.lia.ancre } };
    if (pos.perso) personnes.perso = { nom: nomPerso, ancre: pos.perso.ancre };
    preparerDialogue(s, personnes, aide);
    const ligne = l => ({ qui: l.qui, texte: selon(l.texte).replace('{perso}', nomPerso) });
    const lignes = liste => (selon(liste) || []).filter(l => personnes[l.qui] && selon(l.texte)).map(ligne);
    const vu = z => z.classList.add('vue');
    const lib = P.libelles || {};
    zone(s, pos.lia.point, 'Comprendre', 'Comprendre, avec Lia', e => { vu(e.currentTarget); ouvrirComprendre(id); });
    if (pos.perso) zone(s, pos.perso.point, nomPerso, `Parler à ${nomPerso}`, e => { vu(e.currentTarget); dire(lignes(P.replique), () => zonesActives(true)); });
    zone(s, pos.pratique, selon(lib.pratique) || "S'entraîner", "S'entraîner : le mini-jeu de la pièce", e => { vu(e.currentTarget); ouvrirPratiquer(id); });
    zone(s, pos.carnet, selon(lib.carnet) || 'Le carnet', 'Le carnet : les cartes à garder', e => { vu(e.currentTarget); ouvrirCarnetPiece(id); });
    const deja = E.visitees[id];
    if (deja) { zonesActives(true); return; }
    setTimeout(() => { if (D && D.sceneEl === s) dire(lignes(P.entree), () => zonesActives(true)); }, calme ? 0 : 900);
  }

  /* ---------- Comprendre ---------- */
  function ouvrirComprendre(id) {
    const C = PIECES[id].comprendre;
    const corps = ouvrir('Comprendre', selon(C.titre));
    /* Une pièce peut avoir plusieurs notions (le labo) : chacune a son essentiel, son animation, son "plus loin". */
    (C.notions || [C]).forEach((N, k) => {
      if (C.notions) corps.appendChild(texte('h3', 'notion', `${k + 1}. ${N.titre}`));
      corps.appendChild(texte('p', '', selon(N.essentiel)));
      if (N.videos) corps.appendChild(blocVideos(N.videos, N.legendeVideos));
      if (N.animation && ANIMATIONS[N.animation]) corps.appendChild(ANIMATIONS[N.animation](N));
      if (N.plusLoin) {
        const d = el('details');
        d.appendChild(texte('summary', '', 'Pour aller plus loin'));
        const ul = el('ul');
        selon(N.plusLoin).forEach(t => ul.appendChild(el('li', '', t)));   // textes du jeu, gras compris
        d.appendChild(ul);
        corps.appendChild(d);
      }
    });
    if (formation() && PIECES[id].discussion) corps.appendChild(blocDiscussion(PIECES[id].discussion));
  }
  /* Les deux vidéos du test d'Anne-Cécile, côte à côte. */
  function blocVideos(liste, legende) {
    const box = el('div', 'videos');
    liste.forEach(v => {
      const f = el('figure');
      const vid = el('video');
      vid.controls = true; vid.muted = true; vid.playsInline = true; vid.preload = 'none';
      vid.setAttribute('playsinline', '');
      vid.src = v.src; vid.poster = v.poster;
      vid.setAttribute('aria-label', v.titre);
      f.appendChild(vid);
      const fc = el('figcaption');
      fc.appendChild(texte('b', '', v.titre));
      fc.appendChild(document.createTextNode(' ' + v.texte));
      f.appendChild(fc);
      box.appendChild(f);
    });
    const w = el('div');
    w.appendChild(box);
    if (legende) w.appendChild(texte('p', 'note', legende));
    return w;
  }
  const ANIMATIONS = {
    motSuivant: N => animationMotSuivant(N.exemples),
    /* Une phrase découpée en blocs de couleur (tokens). */
    tokens: N => {
      const x = el('div', 'experience');
      x.appendChild(texte('h3', '', 'Une phrase, vue par l\'IA'));
      const p = el('p', 'tokens');
      N.decoupage.forEach((t, k) => p.appendChild(texte('span', 'c' + (k % 6), t)));
      x.appendChild(p);
      x.appendChild(texte('p', 'note', N.mention));
      return x;
    },
    /* Une fenêtre qui glisse sur une longue conversation : le début sort du cadre. */
    fenetre: N => {
      const x = el('div', 'experience');
      x.appendChild(texte('h3', '', 'Ce que l\'IA voit encore'));
      x.appendChild(texte('p', '', 'Le cadre rose, c\'est la fenêtre de contexte. Ajoutez des messages et regardez ce qui en sort.'));
      const rouleau = el('div', 'rouleau');
      x.appendChild(rouleau);
      const TAILLE = 4;
      let n = 0;
      const ajouter = () => {
        const m = N.messages[n % N.messages.length];
        rouleau.appendChild(texte('div', 'msg' + (n % 2 ? ' ia' : ''), m));
        n++;
        const tous = $$('.msg', rouleau);
        tous.forEach((d, k) => d.classList.toggle('hors', k < tous.length - TAILLE));
        com.textContent = tous.length > TAILLE ? `${tous.length - TAILLE} message${tous.length - TAILLE > 1 ? 's' : ''} hors de la fenêtre : l'IA ne les voit plus aussi bien, voire plus du tout.` : 'Tout tient encore dans la fenêtre.';
        if (n >= N.messages.length) { b.disabled = true; b.textContent = 'Conversation terminée'; }
      };
      const com = texte('p', 'commentaire', '');
      const b = el('button', 'btn', 'Ajouter un message'); b.type = 'button';
      b.addEventListener('click', ajouter);
      x.appendChild(com); x.appendChild(b);
      for (let k = 0; k < 3; k++) setTimeout(ajouter, 0);
      return x;
    }
  };
  function animationMotSuivant(exemples) {
    const x = el('div', 'experience');
    x.innerHTML = `<h3>Regardez l'IA écrire</h3>
      <p>Voici un début de phrase. Pour écrire le mot suivant, l'IA calcule les chances de chaque mot possible, puis elle prend le plus probable.</p>
      <div class="phrase"></div><div class="choix"></div><p class="commentaire cache"></p>
      <button class="btn" type="button"></button><p class="note">Chiffres d'illustration, pour montrer le principe.</p>`;
    const phrase = $('.phrase', x), choix = $('.choix', x), com = $('.commentaire', x), btn = $('button', x);
    let n = 0, montre = false;
    const preparer = () => {
      phrase.textContent = exemples[n].debut + ' ';
      phrase.appendChild(texte('span', 'nouveau', '…'));
      choix.innerHTML = ''; com.classList.add('cache');
      btn.textContent = "Laisser l'IA choisir le mot suivant"; montre = false;
    };
    btn.addEventListener('click', () => {
      if (montre) { n = (n + 1) % exemples.length; preparer(); return; }
      const ex = exemples[n];
      choix.innerHTML = '<p class="progression">Les mots possibles, et leurs chances :</p>';
      ex.choix.forEach(([m, p], k) => {
        const l = el('div', 'ligne' + (k === 0 ? ' gagne' : ''), `<span class="mot"></span><span class="barre-pc"><i></i></span><span class="pc">${p} %</span>`);
        $('.mot', l).textContent = m; $('i', l).dataset.p = p;
        choix.appendChild(l);
      });
      requestAnimationFrame(() => $$('i', choix).forEach(i => { i.style.width = i.dataset.p + '%'; }));
      btn.disabled = true;
      setTimeout(() => {
        phrase.textContent = ex.debut + ' ';
        phrase.appendChild(texte('span', 'nouveau', ex.choix[0][0]));
        com.textContent = ex.apres; com.classList.remove('cache');
        btn.textContent = n + 1 < exemples.length ? 'Un autre exemple' : 'Revoir depuis le début';
        btn.disabled = false; montre = true;
      }, calme ? 0 : 900);
    });
    preparer();
    return x;
  }

  /* ---------- S'entraîner ---------- */
  function ouvrirPratiquer(id, depart) {
    const etapes = PIECES[id].pratiquer;
    let i = depart || 0;
    const corps = ouvrir("S'entraîner", etapes[i].titre);
    const titre = $('#panneauTitre');
    const pastilles = el('div', 'etapes');
    const zoneJeu = el('div');
    corps.appendChild(pastilles); corps.appendChild(zoneJeu);
    const maxEt = et => (et.etoiles == null ? 1 : et.etoiles);
    const majPastilles = () => {
      pastilles.innerHTML = '';
      etapes.forEach((et, k) => {
        const g = valEtoile((E.etoiles[id] || [])[k]);
        const bonus = maxEt(et) === 0;
        const sp = texte('span', (k === i ? 'encours ' : '') + (g ? 'gagnee' : ''), `${'★'.repeat(g)}${g ? ' ' : ''}${bonus ? 'Bonus' : 'Étape ' + (k + 1)}`);
        pastilles.appendChild(sp);
      });
    };
    let et = null;
    const lancer = () => {
      et = resoudre(etapes[i]);
      majPastilles();
      titre.textContent = et.titre;
      zoneJeu.innerHTML = '';
      panneau.scrollTop = 0;
      /* "Ce qu'il faut faire" : comment jouer, selon la sorte d'exercice (retour du 10/12 : consignes pas assez claires).
         Pas en mode formation (l'animateur guide, les réponses se révèlent). Une étape peut avoir son propre texte (et.aide). */
      const aide = et.aide || AIDES[et.type];
      if (aide && !formation()) {
        const a = el('div', 'aide-etape');
        a.appendChild(texte('b', '', "Ce qu'il faut faire"));
        a.appendChild(texte('p', '', aide));
        zoneJeu.appendChild(a);
      }
      if (et.intro) zoneJeu.appendChild(el('div', 'intro-etape', et.intro));   // textes du jeu (gras, tableaux)
      const jeu = el('div');
      zoneJeu.appendChild(jeu);
      MINIJEUX[et.type](jeu, et, r => terminer(r));
    };
    /* r : nombre d'étoiles gagnées (true = toutes, false = aucune). */
    const terminer = r => {
      const max = maxEt(et);
      const n = r === true ? max : (r === false ? 0 : Math.min(max, r || 0));
      /* Bruitage : réussi, en partie, raté ; étape bonus ou mode formation ("Révéler la réponse") : son neutre. */
      SON.jouer(!max || (formation() && n < max) ? 'neutre' : n === max ? 'reussi' : n ? 'partiel' : 'rate');
      if (n && !formation() && n > valEtoile((E.etoiles[id] || [])[i])) SON.jouer('etoile');
      if (n && !formation()) {
        E.etoiles[id] = E.etoiles[id] || [];
        const avant = valEtoile(E.etoiles[id][i]);
        if (n > avant) {
          E.etoiles[id][i] = n; sauver(); majBarre(); majEtoilesPiece(id);
          toast(n - avant > 1 ? `★ ${n - avant} étoiles gagnées !` : '★ Une étoile gagnée !');
        }
      }
      majPastilles();
      /* Dernière étape finie = pièce faite (cartes ajoutées au carnet), même si on ferme sans ouvrir le carnet. */
      if (i === etapes.length - 1 && !E.cartes[id]) { E.cartes[id] = true; sauver(); }
      const bas = el('div');
      bas.style.marginTop = '12px';
      if (et.apres) bas.appendChild(el('p', 'reponse neutre', et.apres));   // textes du jeu, gras compris
      if (et.videosApres) bas.appendChild(blocVideos(et.videosApres, et.legendeVideos));
      if (!formation() && max) {
        const msg = n === max ? (max > 1 ? `★ Étape réussie : ${max} étoiles.` : '★ Étape réussie.')
          : n ? `★ ${n} étoile sur ${max}. ${et.regle || ''}`
          : (et.regle || (et.tolerance ? `Il faut au plus ${et.tolerance} erreur pour gagner l'étoile.` : "Il faut un sans-faute pour gagner l'étoile."));
        bas.appendChild(texte('p', 'question', msg));
      }
      if (n < max && !formation()) { const re = el('button', 'btn clair', 'Réessayer'); re.type = 'button'; re.addEventListener('click', lancer); bas.appendChild(re); }
      const suite = el('button', 'btn', i + 1 < etapes.length ? 'Étape suivante' : 'Voir la carte du carnet');
      suite.type = 'button';
      suite.addEventListener('click', () => { if (i + 1 < etapes.length) { i++; lancer(); } else ouvrirCarnetPiece(id); });
      bas.appendChild(suite);
      zoneJeu.appendChild(bas);
      suite.focus();
    };
    lancer();
  }
  function majEtoilesPiece(id) {
    const x = $('#etoilesPiece');
    if (x) x.innerHTML = `<span class="etoile">★</span> ${etoilesPiece(id)} / 3`;
  }
  /* Textes "Ce qu'il faut faire", validés par AC le 10/12. */
  const AIDES = {
    qcm: "Lisez la situation. Touchez la réponse qui vous paraît la meilleure. L'explication s'affiche tout de suite, puis passez à la question suivante.",
    vraifaux: 'Une phrase s\'affiche. Si elle est juste, touchez "Vrai". Si elle est fausse, même si beaucoup de gens y croient, touchez "Idée reçue".',
    relier: 'À côté de chaque définition, ouvrez la petite liste et choisissez le mot qui va avec. Quand chaque ligne a son mot, touchez "Vérifier".',
    anatomie: '1. Touchez une étiquette de couleur en haut. 2. Touchez le morceau du prompt qui lui correspond : il prend sa couleur. 3. Faites pareil avec chaque étiquette, puis touchez "Vérifier".',
    cocher: 'Cochez toutes les bonnes réponses : il peut y en avoir plusieurs, mais pas forcément toutes. Puis touchez le bouton en dessous.',
    pieges: 'Lisez le texte. Touchez chaque passage qui vous paraît suspect : il se surligne (touchez encore pour l\'enlever). Attention : marquer un passage correct vous fait perdre un point. Puis touchez "Vérifier".',
    releve: 'Chaque ligne est un paiement. Cochez ceux qui reviennent tous les mois. Le bouton "Ranger par libellé" met les paiements identiques les uns sous les autres, ça aide beaucoup. Puis touchez "Vérifier".',
    ajouts: 'Votre demande à l\'IA est trop vague. Touchez les boutons "+" pour ajouter des précisions et regardez la réponse de l\'IA s\'améliorer. Quand vous avez fini, touchez "J\'ai fini d\'ajouter".',
    ordre: 'Les étapes sont mélangées. Avec les flèches ↑ et ↓, montez ou descendez chaque étape jusqu\'à les mettre dans l\'ordre, de la première à la dernière. Puis touchez "Vérifier".',
    bacs: 'Pour chaque ligne, touchez la réponse qui convient parmi les boutons. Quand toutes les lignes ont une réponse, touchez "Vérifier".',
    tokens: 'Une IA ne lit pas les mots entiers : elle les coupe en petits morceaux. Touchez une lettre pour couper le mot juste après (touchez encore pour annuler). Pas de bonne ou de mauvaise réponse : comparez ensuite avec le découpage proposé.'
  };
  const boutonReveler = action => { const b = el('button', 'btn rose', 'Révéler la réponse'); b.type = 'button'; b.addEventListener('click', () => { b.remove(); action(); }); return b; };

  const MINIJEUX = {
    /* Vrai ou idée reçue ? */
    vraifaux(zoneJeu, et, fin) {
      let n = 0, erreurs = 0;
      const montrer = () => {
        const it = et.items[n];
        zoneJeu.innerHTML = '';
        zoneJeu.appendChild(texte('p', 'progression', `Affirmation ${n + 1} sur ${et.items.length}`));
        zoneJeu.appendChild(texte('p', 'question', it.q));
        const retour = el('div');
        const suite = () => {
          /* Dernière affirmation : l'étape se termine tout de suite, sans bouton "Terminer l'étape"
             (retour AC du 10/12 : en ressortant sans cliquer dessus, la pièce ne comptait pas comme faite). */
          if (n + 1 >= et.items.length) {
            if (!formation()) retour.appendChild(texte('p', 'progression', `${et.items.length - erreurs} bonne${et.items.length - erreurs > 1 ? 's' : ''} réponse${et.items.length - erreurs > 1 ? 's' : ''} sur ${et.items.length}.`));
            fin(noter(et, erreurs));
            return;
          }
          const b = el('button', 'btn', 'Affirmation suivante'); b.type = 'button'; b.style.marginTop = '12px';
          b.addEventListener('click', () => { n++; montrer(); });
          retour.appendChild(b); b.focus();
        };
        const expliquer = (cls, debut) => {
          const r = el('div', 'reponse ' + cls);
          r.appendChild(texte('b', '', `${debut}${it.vrai ? 'Vrai.' : 'Idée reçue.'} `));
          r.appendChild(document.createTextNode(it.e));
          retour.appendChild(r);
        };
        if (formation()) {
          zoneJeu.appendChild(boutonReveler(() => { expliquer('neutre', ''); suite(); }));
        } else {
          [['Vrai', true, 'btn'], ['Idée reçue', false, 'btn clair']].forEach(([t, v, cls]) => {
            const b = el('button', cls, t); b.type = 'button';
            b.addEventListener('click', () => {
              const bon = v === it.vrai;
              if (!bon) erreurs++;
              $$('button', zoneJeu).forEach(x => { x.disabled = true; });
              expliquer(bon ? 'ok' : 'ko', bon ? 'Bien vu. ' : 'Pas tout à fait. ');
              suite();
            });
            zoneJeu.appendChild(b);
          });
        }
        zoneJeu.appendChild(retour);
      };
      montrer();
    },

    /* Relier chaque définition au bon mot */
    relier(zoneJeu, et, fin) {
      zoneJeu.appendChild(texte('p', '', et.consigne));
      const termes = melanger(et.paires.map(p => p[0]));
      const box = el('div', 'relier');
      const lignes = melanger(et.paires).map(([terme, def]) => {
        const l = el('label');
        l.appendChild(texte('span', '', def));
        const sel = el('select');
        sel.appendChild(new Option('Choisir le mot…', ''));
        termes.forEach(t => sel.appendChild(new Option(t, t)));
        l.appendChild(sel);
        box.appendChild(l);
        return { l, sel, terme };
      });
      zoneJeu.appendChild(box);
      const verifier = el('button', 'btn', 'Vérifier'); verifier.type = 'button';
      const corriger = revele => {
        let erreurs = 0;
        lignes.forEach(({ l, sel, terme }) => {
          if (revele) sel.value = terme;
          const ok = sel.value === terme;
          if (!ok) { erreurs++; l.appendChild(texte('span', 'solution', `Réponse : ${terme}`)); }
          l.classList.add(ok ? 'ok' : 'ko');
          sel.disabled = true;
        });
        verifier.remove();
        fin(!revele && erreurs <= (et.tolerance || 0));
      };
      verifier.addEventListener('click', () => {
        if (lignes.some(x => !x.sel.value)) { toast('Choisissez un mot pour chaque définition.'); return; }
        corriger(false);
      });
      zoneJeu.appendChild(verifier);
      if (formation()) zoneJeu.appendChild(boutonReveler(() => corriger(true)));
    },

    /* Anatomie d'un prompt : poser une étiquette sur chaque morceau */
    anatomie(zoneJeu, et, fin) {
      zoneJeu.appendChild(texte('p', '', et.consigne));
      const m = et.morceaux, textes = (m[decor()] || m.bureau).concat(m.commun);
      let active = 0;
      const pal = el('div', 'palette');
      et.etiquettes.forEach((t, k) => {
        const b = el('button', 'c' + k + (k === 0 ? ' actif' : ''), t); b.type = 'button';
        b.setAttribute('aria-pressed', k === 0 ? 'true' : 'false');
        b.addEventListener('click', () => {
          active = k;
          $$('button', pal).forEach((x, j) => { x.classList.toggle('actif', j === k); x.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
        });
        pal.appendChild(b);
      });
      zoneJeu.appendChild(pal);
      const box = el('div', 'morceaux');
      const poses = textes.map(() => null);
      const btns = textes.map((t, k) => {
        const b = el('button', 'morceau'); b.type = 'button';
        b.innerHTML = '<span class="tag cache"></span>';
        b.appendChild(document.createTextNode(t));
        b.addEventListener('click', () => {
          poses[k] = active;
          b.className = 'morceau pose c' + active;
          const tag = $('.tag', b); tag.textContent = et.etiquettes[active]; tag.classList.remove('cache');
        });
        return b;
      });
      /* Morceaux affichés dans le désordre (retour AC du 10/12 : dans l'ordre des étiquettes, c'était trop facile). */
      melanger(btns).forEach(b => box.appendChild(b));
      zoneJeu.appendChild(box);
      const verifier = el('button', 'btn', 'Vérifier'); verifier.type = 'button';
      const corriger = revele => {
        let erreurs = 0;
        btns.forEach((b, k) => {
          if (revele) { poses[k] = k; b.className = 'morceau pose c' + k; const tag = $('.tag', b); tag.textContent = et.etiquettes[k]; tag.classList.remove('cache'); }
          const ok = poses[k] === k;
          if (!ok) { erreurs++; b.appendChild(texte('span', 'solution', ` (c'est : ${et.etiquettes[k]})`)); }
          b.classList.add(ok ? 'ok' : 'ko');
          b.disabled = true;
        });
        $$('button', pal).forEach(x => { x.disabled = true; });
        verifier.remove();
        fin(!revele && erreurs === 0);
      };
      verifier.addEventListener('click', () => {
        if (poses.some(p => p === null)) { toast('Posez une étiquette sur chaque morceau.'); return; }
        corriger(false);
      });
      zoneJeu.appendChild(verifier);
      if (formation()) zoneJeu.appendChild(boutonReveler(() => corriger(true)));
    },

    /* Question à choix : { items: [{ q, intro?, choix: [..], bon: index, e, ex?: [explication par choix] }], paliers? }
       Les choix sont mélangés. */
    qcm(zoneJeu, et, fin) {
      let n = 0, erreurs = 0;
      const total = et.items.length;
      const montrer = () => {
        const it = et.items[n];
        zoneJeu.innerHTML = '';
        if (total > 1) zoneJeu.appendChild(texte('p', 'progression', `Question ${n + 1} sur ${total}`));
        if (it.intro) zoneJeu.appendChild(el('div', 'intro-etape', it.intro));
        zoneJeu.appendChild(texte('p', 'question', it.q));
        const retour = el('div');
        const suite = () => {
          /* Dernière question : l'étape se termine tout de suite (même raison que pour "Vrai ou idée reçue"). */
          if (n + 1 >= total) {
            if (!formation() && total > 1) retour.appendChild(texte('p', 'progression', `${total - erreurs} bonne${total - erreurs > 1 ? 's' : ''} réponse${total - erreurs > 1 ? 's' : ''} sur ${total}.`));
            fin(noter(et, erreurs));
            return;
          }
          const b = el('button', 'btn', 'Question suivante'); b.type = 'button'; b.style.marginTop = '12px';
          b.addEventListener('click', () => { n++; montrer(); });
          retour.appendChild(b); b.focus();
        };
        const expliquer = (cls, choisi) => {
          const r = el('div', 'reponse ' + cls);
          if (it.ex && choisi != null && choisi !== it.bon) {
            r.appendChild(texte('b', '', 'Pas celle-ci. ')); r.appendChild(document.createTextNode(it.ex[choisi] + ' '));
            r.appendChild(el('br'));
          }
          r.appendChild(texte('b', '', it.ex || it.choix[it.bon].length > 90 ? 'La bonne réponse : ' : `Réponse : ${it.choix[it.bon]}. `));
          if (it.ex || it.choix[it.bon].length > 90) r.appendChild(texte('i', '', `${it.choix[it.bon]} `));
          if (it.ex) { r.appendChild(el('br')); r.appendChild(document.createTextNode(it.ex[it.bon])); }
          if (it.e) { if (it.ex) r.appendChild(el('br')); r.appendChild(document.createTextNode((it.ex ? '' : ' ') + it.e)); }
          retour.appendChild(r);
        };
        melanger(it.choix.map((t, k) => k)).forEach(k => {
          const b = el('button', 'btn clair choix-long', ''); b.type = 'button';
          b.textContent = it.choix[k];
          if (formation()) b.disabled = true;
          b.addEventListener('click', () => {
            const bon = k === it.bon; if (!bon) erreurs++;
            $$('button', zoneJeu).forEach(x => { x.disabled = true; });
            b.classList.add(bon ? 'choisi-ok' : 'choisi-ko');
            expliquer(bon ? 'ok' : 'ko', k); suite();
          });
          zoneJeu.appendChild(b);
        });
        if (formation()) zoneJeu.appendChild(boutonReveler(() => { expliquer('neutre'); suite(); }));
        zoneJeu.appendChild(retour);
      };
      montrer();
    },

    /* Cases à cocher : { consigne, options: [{ t, bon, e?, siOublie? }], paliers?, compte? }
       Une erreur = une bonne case oubliée ou une mauvaise case cochée. */
    cocher(zoneJeu, et, fin) {
      if (et.consigne) zoneJeu.appendChild(texte('p', '', et.consigne));
      const box = el('div', 'cocher');
      const lignes = (et.melanger === false ? et.options : melanger(et.options)).map(o => {
        const l = el('label');
        const c = el('input'); c.type = 'checkbox';
        l.appendChild(c); l.appendChild(texte('span', '', o.t));
        box.appendChild(l);
        return { l, c, o };
      });
      zoneJeu.appendChild(box);
      const verifier = el('button', 'btn', et.bouton || 'Vérifier'); verifier.type = 'button';
      const corriger = revele => {
        let erreurs = 0;
        lignes.forEach(({ l, c, o }) => {
          if (revele) c.checked = !!o.bon;
          const ok = c.checked === !!o.bon;
          if (!ok) erreurs++;
          l.classList.add(ok ? 'ok' : 'ko');
          c.disabled = true;
          const dit = (o.bon && !c.checked && o.siOublie) ? `Oubliée : l'IA ${o.siOublie}` : o.e;
          if (dit) l.appendChild(texte('small', 'explication', dit));
        });
        verifier.remove();
        if (et.compte && !formation()) zoneJeu.appendChild(texte('p', 'progression', `${lignes.filter(x => x.o.bon && x.c.checked).length} sur ${lignes.filter(x => x.o.bon).length} ${et.compte}.`));
        fin(revele ? 0 : noter(et, erreurs));
      };
      verifier.addEventListener('click', () => {
        if (!et.videCompte && !lignes.some(x => x.c.checked)) { toast('Cochez au moins une case.'); return; }
        corriger(false);
      });
      zoneJeu.appendChild(verifier);
      if (formation()) zoneJeu.appendChild(boutonReveler(() => corriger(true)));
    },

    /* Repérer les pièges dans un texte : { consigne, lignes: [[segment, ...]], seuils: [[score, étoiles], ...] }
       segment = "texte" (cliquable, sans piège), { t, e } (piège) ou { t, fixe: true } (non cliquable). */
    pieges(zoneJeu, et, fin) {
      zoneJeu.appendChild(texte('p', '', et.consigne));
      const doc = el('div', 'document');
      const segs = [];
      et.lignes.forEach(ligne => {
        const p = el('p');
        ligne.forEach(s => {
          const o = typeof s === 'string' ? { t: s } : s;
          if (o.fixe) { p.appendChild(texte('b', '', o.t + ' ')); return; }
          const b = el('button', 'segment'); b.type = 'button'; b.textContent = o.t;
          b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', () => { const m = b.classList.toggle('marque'); b.setAttribute('aria-pressed', m ? 'true' : 'false'); });
          p.appendChild(b); p.appendChild(document.createTextNode(' '));
          segs.push({ b, o });
        });
        doc.appendChild(p);
      });
      zoneJeu.appendChild(doc);
      const nbPieges = segs.filter(x => x.o.e).length;
      const verifier = el('button', 'btn', 'Vérifier'); verifier.type = 'button';
      const corriger = revele => {
        let trouves = 0, faux = 0;
        segs.forEach(({ b, o }) => {
          if (revele && o.e) b.classList.add('marque');
          const m = b.classList.contains('marque');
          if (o.e && m) trouves++;
          if (!o.e && m) { faux++; b.classList.add('ko'); }
          if (o.e) b.classList.add(m ? 'ok' : 'manque');
          b.disabled = true;
        });
        verifier.remove();
        const liste = el('ol', 'liste-pieges');
        segs.filter(x => x.o.e).forEach(({ b, o }) => {
          const li = el('li', b.classList.contains('ok') && !revele ? 'trouve' : '');
          li.appendChild(texte('b', '', `${o.t.startsWith('"') ? o.t : '"' + o.t + '"'} : `)); li.appendChild(document.createTextNode(o.e));
          liste.appendChild(li);
        });
        if (!formation()) zoneJeu.appendChild(texte('p', 'progression', `${trouves} piège${trouves > 1 ? 's' : ''} trouvé${trouves > 1 ? 's' : ''} sur ${nbPieges}${faux ? `, ${faux} passage${faux > 1 ? 's' : ''} marqué${faux > 1 ? 's' : ''} à tort (chacun retire un point)` : ''}.`));
        zoneJeu.appendChild(liste);
        const score = trouves - faux;
        const s = (et.seuils || []).find(([min]) => score >= min);
        fin(revele ? 0 : (s ? s[1] : 0));
      };
      verifier.addEventListener('click', () => {
        if (!segs.some(x => x.b.classList.contains('marque'))) { toast('Touchez au moins un passage suspect.'); return; }
        corriger(false);
      });
      zoneJeu.appendChild(verifier);
      if (formation()) zoneJeu.appendChild(boutonReveler(() => corriger(true)));
    },

    /* Relevé bancaire : cocher les lignes récurrentes. { consigne, lignes: [[date, libellé, montant, récurrent]], tolerance } */
    releve(zoneJeu, et, fin) {
      zoneJeu.appendChild(texte('p', '', et.consigne));
      const tw = el('div', 'tableau-defile');
      const t = el('table', 'releve');
      t.innerHTML = '<thead><tr><th scope="col">Récurrent ?</th><th scope="col">Date</th><th scope="col">Libellé</th><th scope="col">Montant</th></tr></thead>';
      const tb = el('tbody');
      const lignes = et.lignes.map(([d, lib, m, rec], n) => {
        const tr = el('tr');
        const c = el('input'); c.type = 'checkbox'; c.setAttribute('aria-label', `${lib}, ${d}, ${m} €`);
        const td0 = el('td'); td0.appendChild(c); tr.appendChild(td0);
        tr.appendChild(texte('td', '', d)); tr.appendChild(texte('td', '', lib));
        tr.appendChild(texte('td', 'montant' + (m.startsWith('+') ? ' credit' : ''), m));
        tr.addEventListener('click', e => { if (e.target !== c && !c.disabled) c.checked = !c.checked; });
        tb.appendChild(tr);
        return { tr, c, rec, lib, n };
      });
      t.appendChild(tb);
      /* Ranger par libellé : les lignes qui se répètent se retrouvent les unes sous les autres. */
      let parLibelle = false;
      const ranger = el('button', 'btn clair petit-btn', 'Ranger par libellé'); ranger.type = 'button';
      ranger.addEventListener('click', () => {
        parLibelle = !parLibelle;
        const ordre = parLibelle ? lignes.slice().sort((a, b) => a.lib.localeCompare(b.lib, 'fr') || a.n - b.n) : lignes;
        ordre.forEach(x => tb.appendChild(x.tr));
        ranger.textContent = parLibelle ? 'Remettre par date' : 'Ranger par libellé';
        tw.scrollTop = 0;
      });
      zoneJeu.appendChild(ranger);
      zoneJeu.appendChild(texte('p', 'note', 'Astuce : rangez par libellé pour voir d\'un coup d\'œil ce qui revient chaque mois.'));
      tw.appendChild(t); zoneJeu.appendChild(tw);
      const verifier = el('button', 'btn', 'Vérifier'); verifier.type = 'button';
      const corriger = revele => {
        let erreurs = 0;
        lignes.forEach(({ tr, c, rec }) => {
          if (revele) c.checked = rec;
          const ok = c.checked === rec;
          if (!ok) erreurs++;
          if (!ok) tr.classList.add('ko'); else if (rec) tr.classList.add('ok');
          c.disabled = true;
        });
        verifier.remove();
        if (!formation()) zoneJeu.appendChild(texte('p', 'progression', erreurs ? `${erreurs} ligne${erreurs > 1 ? 's' : ''} mal classée${erreurs > 1 ? 's' : ''} (en rose). Les lignes récurrentes sont en vert.` : 'Sans faute : les lignes récurrentes sont en vert.'));
        fin(revele ? 0 : noter(et, erreurs));
      };
      verifier.addEventListener('click', () => corriger(false));
      zoneJeu.appendChild(verifier);
      if (formation()) zoneJeu.appendChild(boutonReveler(() => corriger(true)));
    },

    /* Préciser une demande élément par élément : { depart, resultat, elements: [{ t, effet }], seuils } */
    ajouts(zoneJeu, et, fin) {
      zoneJeu.appendChild(texte('p', '', et.consigne));
      const dem = el('div', 'demande');
      dem.appendChild(texte('small', '', 'Votre demande'));
      dem.appendChild(texte('p', '', et.depart));
      const res = el('div', 'resultat-ia');
      res.appendChild(texte('small', '', 'Ce que l\'IA vous rend'));
      const vague = texte('p', 'vague', et.resultat);
      res.appendChild(vague);
      const effets = el('ul');
      res.appendChild(effets);
      const boutons = el('div', 'ajouts');
      let ajoutes = 0;
      melanger(et.elements).forEach(x => {
        const b = el('button', 'btn clair choix-long'); b.type = 'button';
        b.textContent = '+ ' + x.t;
        b.addEventListener('click', () => {
          b.disabled = true; ajoutes++;
          dem.appendChild(texte('p', 'ajout', x.t));
          vague.classList.add('barre');
          const li = texte('li', 'nouveau', x.effet); effets.appendChild(li);
          if (ajoutes === et.elements.length) envoyer.textContent = 'J\'ai tout ajouté';
        });
        boutons.appendChild(b);
      });
      zoneJeu.appendChild(boutons);
      const cols = el('div', 'deux-col');
      cols.appendChild(dem); cols.appendChild(res);
      zoneJeu.appendChild(cols);
      const envoyer = el('button', 'btn', 'J\'ai fini d\'ajouter'); envoyer.type = 'button';
      envoyer.addEventListener('click', () => {
        $$('button', boutons).forEach(b => { b.disabled = true; });
        envoyer.remove();
        if (!formation()) zoneJeu.appendChild(texte('p', 'progression', `${ajoutes} élément${ajoutes > 1 ? 's' : ''} ajouté${ajoutes > 1 ? 's' : ''} sur ${et.elements.length}.`));
        const s = (et.seuils || []).find(([min]) => ajoutes >= min);
        fin(s ? s[1] : 0);
      });
      zoneJeu.appendChild(envoyer);
    },

    /* Remettre dans l'ordre : { consigne, items: [dans le bon ordre] } */
    ordre(zoneJeu, et, fin) {
      zoneJeu.appendChild(texte('p', '', et.consigne));
      let ordre = melanger(et.items.map((t, k) => k));
      while (et.items.length > 1 && ordre.every((v, k) => v === k)) ordre = melanger(ordre);
      const ol = el('ol', 'ordre');
      zoneJeu.appendChild(ol);
      let fige = false;
      const dessiner = () => {
        ol.innerHTML = '';
        ordre.forEach((k, pos) => {
          const li = el('li');
          li.appendChild(texte('span', '', et.items[k]));
          if (!fige) {
            const h = el('button', 'fleche', '↑'); h.type = 'button'; h.disabled = pos === 0; h.setAttribute('aria-label', 'Monter : ' + et.items[k]);
            const b = el('button', 'fleche', '↓'); b.type = 'button'; b.disabled = pos === ordre.length - 1; b.setAttribute('aria-label', 'Descendre : ' + et.items[k]);
            h.addEventListener('click', () => { [ordre[pos - 1], ordre[pos]] = [ordre[pos], ordre[pos - 1]]; dessiner(); $$('button', ol)[Math.max(0, (pos - 1) * 2)].focus(); });
            b.addEventListener('click', () => { [ordre[pos + 1], ordre[pos]] = [ordre[pos], ordre[pos + 1]]; dessiner(); const f = $$('button', ol)[(pos + 1) * 2 + 1]; if (f) f.focus(); });
            li.appendChild(h); li.appendChild(b);
          } else li.classList.add(k === pos ? 'ok' : 'ko');
          ol.appendChild(li);
        });
      };
      dessiner();
      const verifier = el('button', 'btn', 'Vérifier'); verifier.type = 'button';
      const corriger = revele => {
        if (revele) ordre = et.items.map((t, k) => k);
        const ok = ordre.every((v, k) => v === k);
        fige = true; dessiner(); verifier.remove();
        if (!ok) {
          zoneJeu.appendChild(texte('p', 'question', 'Le bon ordre :'));
          const ol2 = el('ol', 'ordre solution');
          et.items.forEach(t => ol2.appendChild(texte('li', '', t)));
          zoneJeu.appendChild(ol2);
        }
        fin(!revele && ok);
      };
      verifier.addEventListener('click', () => corriger(false));
      zoneJeu.appendChild(verifier);
      if (formation()) zoneJeu.appendChild(boutonReveler(() => corriger(true)));
    },

    /* Ranger chaque élément dans un bac : { consigne, choix: [libellés], items: [{ t, bon: index ou [index], e }], paliers } */
    bacs(zoneJeu, et, fin) {
      zoneJeu.appendChild(texte('p', '', et.consigne));
      const box = el('div', 'bacs');
      const lignes = (et.melanger === false ? et.items : melanger(et.items)).map((it, n) => {
        const l = el('div', 'bac-ligne');
        l.appendChild(texte('p', '', it.t));
        const g = el('div', 'bac-choix'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', it.t);
        const r = { l, it, rep: null, btns: [] };
        et.choix.forEach((c, k) => {
          const b = el('button', 'pilule'); b.type = 'button'; b.textContent = c;
          b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', () => {
            r.rep = k;
            r.btns.forEach((x, j) => { x.classList.toggle('actif', j === k); x.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
          });
          r.btns.push(b); g.appendChild(b);
        });
        l.appendChild(g); box.appendChild(l);
        return r;
      });
      zoneJeu.appendChild(box);
      const bons = it => (Array.isArray(it.bon) ? it.bon : [it.bon]);
      const verifier = el('button', 'btn', 'Vérifier'); verifier.type = 'button';
      const corriger = revele => {
        let erreurs = 0;
        lignes.forEach(r => {
          if (revele) { r.rep = bons(r.it)[0]; r.btns.forEach((x, j) => x.classList.toggle('actif', j === r.rep)); }
          const ok = bons(r.it).includes(r.rep);
          if (!ok) erreurs++;
          r.l.classList.add(ok ? 'ok' : 'ko');
          r.btns.forEach(x => { x.disabled = true; });
          const e = el('small', 'explication');
          e.appendChild(texte('b', '', bons(r.it).map(k => et.choix[k]).join(' ou ') + '. '));
          e.appendChild(document.createTextNode(r.it.e || ''));
          r.l.appendChild(e);
        });
        verifier.remove();
        if (!formation()) zoneJeu.appendChild(texte('p', 'progression', `${lignes.length - erreurs} bonne${lignes.length - erreurs > 1 ? 's' : ''} réponse${lignes.length - erreurs > 1 ? 's' : ''} sur ${lignes.length}.`));
        fin(revele ? 0 : noter(et, erreurs));
      };
      verifier.addEventListener('click', () => {
        if (lignes.some(r => r.rep === null)) { toast('Choisissez une réponse pour chaque ligne.'); return; }
        corriger(false);
      });
      zoneJeu.appendChild(verifier);
      if (formation()) zoneJeu.appendChild(boutonReveler(() => corriger(true)));
    },

    /* Découper une phrase en tokens (manipulation, sans étoile) : { consigne, phrase, decoupage, mention } */
    tokens(zoneJeu, et, fin) {
      zoneJeu.appendChild(texte('p', '', et.consigne));
      const mots = et.phrase.split(' ');
      const coupes = new Set();   // "mot-lettre" : coupe après cette lettre
      const p = el('p', 'tokens jouable');
      const dessiner = () => {
        p.innerHTML = '';
        let bloc = 0;
        mots.forEach((m, i) => {
          const w = el('span', 'mot-t');
          [...m].forEach((ch, j) => {
            const b = el('button', 'lettre c' + (bloc % 6)); b.type = 'button'; b.textContent = ch;
            const cle = i + '-' + j;
            if (j < m.length - 1) {
              b.setAttribute('aria-label', `Couper après "${m.slice(0, j + 1)}"`);
              b.addEventListener('click', () => { coupes.has(cle) ? coupes.delete(cle) : coupes.add(cle); dessiner(); });
            } else b.disabled = true;
            if (coupes.has(cle)) { b.classList.add('coupe'); bloc++; }
            w.appendChild(b);
          });
          bloc++;
          p.appendChild(w);
        });
      };
      dessiner();
      zoneJeu.appendChild(p);
      const voir = el('button', 'btn', 'Voir un découpage possible'); voir.type = 'button';
      voir.addEventListener('click', () => {
        $$('button.lettre', p).forEach(b => { b.disabled = true; });
        voir.remove();
        zoneJeu.appendChild(texte('p', 'question', 'Un découpage possible :'));
        const q = el('p', 'tokens');
        et.decoupage.forEach((t, k) => q.appendChild(texte('span', 'c' + (k % 6), t)));
        zoneJeu.appendChild(q);
        zoneJeu.appendChild(texte('p', 'note', et.mention));
        fin(0);
      });
      zoneJeu.appendChild(voir);
    }
  };
  /* Étoiles selon le nombre d'erreurs : paliers [[erreurs max, étoiles], ...], du plus exigeant au moins exigeant. */
  function noter(et, erreurs) {
    const p = et.paliers || [[et.tolerance || 0, et.etoiles == null ? 1 : et.etoiles]];
    const t = p.find(([m]) => erreurs <= m);
    return t ? t[1] : 0;
  }

  /* ---------- Le carnet de la pièce ---------- */
  function carteElement(c, origine) {
    c = resoudre(c);
    const d = el('div', 'carte');
    if (origine) d.appendChild(texte('p', 'origine', origine));
    d.appendChild(texte('h3', '', selon(c.titre)));
    const p1 = el('p'); p1.innerHTML = '<b>À faire :</b> '; p1.appendChild(document.createTextNode(c.aFaire)); d.appendChild(p1);
    if (c.questions) {
      d.appendChild(el('p', '', `<b>${c.titreQuestions || 'Les questions'} :</b>`));
      const ol = el('ol', 'questions-carte');
      c.questions.forEach(q => ol.appendChild(texte('li', '', q)));
      d.appendChild(ol);
    }
    if (c.prompt) {
      d.appendChild(el('p', '', `<b>${c.titrePrompt || 'À copier'} :</b>`));
      d.appendChild(texte('pre', '', c.prompt));
      const b = el('button', 'btn', 'Copier le prompt'); b.type = 'button';
      b.addEventListener('click', () => copier(c.prompt));
      d.appendChild(b);
      if (c.teste) d.appendChild(texte('span', 'tampon', 'Testé par Anne-Cécile'));
    }
    if (c.plus) d.appendChild(el('p', '', c.plus));
    const p2 = el('p'); p2.innerHTML = '<b>Vous devez voir :</b> '; p2.appendChild(document.createTextNode(c.voir)); d.appendChild(p2);
    const p3 = el('p'); p3.innerHTML = '<b>La limite :</b> '; p3.appendChild(document.createTextNode(c.limite)); d.appendChild(p3);
    return d;
  }
  function ouvrirCarnetPiece(id) {
    const cartes = PIECES[id].cartes;
    const corps = ouvrir('Retenir · le carnet', cartes.length > 1 ? `${cartes.length} cartes à garder` : 'La carte à garder');
    cartes.forEach(c => corps.appendChild(carteElement(c)));
    const nouvelle = !E.cartes[id];
    E.cartes[id] = true; sauver();
    SON.jouer('carte');
    if (nouvelle) toast(cartes.length > 1 ? 'Cartes ajoutées à votre carnet.' : 'Carte ajoutée à votre carnet.');
    const toutFait = ORDRE_PIECES.every(pieceFaite);
    corps.appendChild(texte('p', 'note', toutFait
      ? 'Vous avez fait toutes les pièces. Votre score et votre carnet complet vous attendent.'
      : 'Ces cartes rejoignent "Mon carnet", à enregistrer en PDF à la fin de la visite.'));
    const b = el('a', 'btn', toutFait ? 'Voir mon score' : 'Retour à la vue d\'ensemble');
    b.href = toutFait ? '#carnet' : '#vue';
    corps.appendChild(b);
    const reste = el('button', 'btn clair', 'Rester dans la pièce'); reste.type = 'button';
    reste.addEventListener('click', () => fermer());
    corps.appendChild(reste);
    const x = $(`.zone[aria-label^="Le carnet"]`); if (x) x.classList.add('vue');
  }

  /* ================= Fin de la visite et carnet ================= */
  function ecranFin() {
    const c = el('div', 'colonne');
    const restantes = ORDRE_PIECES.filter(id => !pieceFaite(id)).length;
    /* Fanfare une seule fois, à la première arrivée sur l'écran de fin. */
    if (!restantes && !E.fanfare) { E.fanfare = true; sauver(); SON.jouer('fanfare'); }
    c.appendChild(texte('h1', 'titre-ecran', restantes ? 'Mon carnet' : 'Fin de la visite'));
    c.appendChild(liaDit(restantes
      ? 'Voici votre score pour le moment, et surtout votre carnet : les cartes sont à vous, servez-vous-en dès demain.'
      : 'Vous avez fait le tour de la maison. Voici votre score, et surtout votre carnet : les cartes sont à vous, servez-vous-en dès demain.'));
    if (!formation()) {
      const n = totalEtoiles(), nv = niveau(n);
      const sc = el('div', 'score');
      sc.innerHTML = `<div class="grand"><span>★</span> ${n} / ${TOTAL}</div>`;
      sc.appendChild(texte('h2', '', nv.titre));
      sc.appendChild(texte('p', '', nv.texte));
      if (restantes) sc.appendChild(texte('p', 'note', `Il vous reste ${restantes} pièce${restantes > 1 ? 's' : ''} à découvrir. Vos cartes vous attendent.`));
      c.appendChild(sc);
    }
    const gagnees = ORDRE_PIECES.filter(pieceFaite);
    const nb = gagnees.reduce((t, id) => t + PIECES[id].cartes.length, 0);
    if (nb) {
      const pdf = el('button', 'btn', 'Enregistrer mon carnet en PDF'); pdf.type = 'button';
      pdf.addEventListener('click', () => imprimer(gagnees, nb));
      c.appendChild(pdf);
      c.appendChild(texte('p', 'note', 'Le PDF s\'ouvre dans la fenêtre d\'impression de votre navigateur : choisissez "Enregistrer en PDF".'));
      c.appendChild(el('div', '', '&nbsp;'));
      gagnees.forEach(id => PIECES[id].cartes.forEach(cr => c.appendChild(carteElement(cr, infoPiece(id).nom))));
    } else {
      c.appendChild(texte('p', 'prepa', 'Votre carnet est encore vide. Chaque pièce vous donne une ou deux cartes à garder : commencez par l\'accueil.'));
    }
    const liens = el('div', 'liens-fin');
    liens.innerHTML = `<div><b>Recevoir Itérations</b><p>Itérations, c'est la newsletter d'Anne-Cécile, qui a imaginé ce jeu. Elle y raconte ce qu'elle teste avec l'IA, ce qui marche et ce qui rate.</p><a class="btn clair" href="${ITERATIONS}" target="_blank" rel="noopener">Recevoir Itérations</a></div>
      <div><b>Contacter KléIA</b><p>Envie de faire ce jeu en équipe, avec une formatrice ? C'est le métier de KléIA.</p><a class="btn clair" href="../contact.html">Contacter KléIA</a></div>`;
    c.appendChild(liens);
    const re = el('button', 'btn clair', 'Recommencer avec un autre profil'); re.type = 'button';
    re.addEventListener('click', () => {
      if (!confirm('Votre score et votre carnet seront remis à zéro. Continuer ?')) return;
      remettreAZero(); location.hash = '#profil';
    });
    const rv = el('a', 'btn', 'Retour à la vue d\'ensemble'); rv.href = '#vue';
    c.appendChild(rv); c.appendChild(re);
    ecran.appendChild(c);
  }
  function imprimer(gagnees, nb) {
    const zoneImp = $('#impression');
    zoneImp.innerHTML = '';
    zoneImp.appendChild(texte('h1', '', 'Mon carnet de la boîte à IA'));
    zoneImp.appendChild(texte('p', 'intro', `${nb} carte${nb > 1 ? 's' : ''} à garder près de votre clavier.`));
    gagnees.forEach(id => PIECES[id].cartes.forEach(cr => zoneImp.appendChild(carteElement(cr, infoPiece(id).nom))));
    window.print();
  }
  function remettreAZero() {
    E.etoiles = {}; E.cartes = {}; E.visitees = {}; E.vueVue = false; E.fanfare = false;
    E.formation.equipes.forEach(q => { q.points = 0; });
    sauver(); majBarre();
  }

  /* ================= Mode formation ================= */
  function ecranFormation() {
    const c = el('div', 'colonne');
    c.appendChild(texte('h1', 'titre-ecran', 'Mode formation'));
    c.appendChild(texte('p', '', 'Pour animer le jeu devant un groupe, sur grand écran. Les textes sont agrandis, les réponses ne s\'affichent que quand vous cliquez sur "Révéler la réponse", et chaque pièce propose des questions à discuter.'));
    const F = E.formation;
    const f = el('form', 'reglages');
    f.innerHTML = `
      <fieldset><legend>Équipes</legend>
        <label>Nombre d'équipes <select id="nbEquipes">${[1, 2, 3, 4].map(n => `<option ${n === F.equipes.length ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <div id="nomsEquipes"></div>
      </fieldset>
      <fieldset><legend>Parcours</legend>
        ${Object.entries(PARCOURS).map(([k, p]) => `<label><input type="radio" name="parcours" value="${k}" ${F.parcours === k ? 'checked' : ''}> ${p.nom}</label>`).join('')}
      </fieldset>
      <fieldset><legend>Chrono par pièce</legend>
        <label><input type="checkbox" id="chrono" ${F.chrono ? 'checked' : ''}> Afficher un chrono dans chaque pièce</label>
      </fieldset>
      <button class="btn" type="submit">${F.actif ? 'Enregistrer et reprendre' : 'Lancer la séance'}</button>`;
    const noms = $('#nomsEquipes', f);
    const dessinerNoms = n => {
      const anciens = $$('input', noms).map(i => i.value);
      noms.innerHTML = '';
      for (let k = 0; k < n; k++) {
        const l = el('label', '', `Nom de l'équipe ${k + 1}<br>`);
        const inp = el('input'); inp.type = 'text'; inp.maxLength = 30;
        inp.value = anciens[k] || (F.equipes[k] && F.equipes[k].nom) || `Équipe ${k + 1}`;
        l.appendChild(inp); noms.appendChild(l);
      }
    };
    dessinerNoms(F.equipes.length);
    $('#nbEquipes', f).addEventListener('change', e => dessinerNoms(+e.target.value));
    f.addEventListener('submit', e => {
      e.preventDefault();
      const ns = $$('input[type=text]', noms).map((i, k) => i.value.trim() || `Équipe ${k + 1}`);
      F.equipes = ns.map((nom, k) => ({ nom, points: (F.equipes[k] && F.equipes[k].points) || 0 }));
      F.parcours = ($('input[name=parcours]:checked', f) || {}).value || 'libre';
      F.chrono = $('#chrono', f).checked;
      F.actif = true;
      sauver();
      location.hash = E.profil ? '#vue' : '#profil';
    });
    c.appendChild(f);
    if (F.actif) {
      const r = el('button', 'btn rose', 'Remettre à zéro pour le groupe suivant'); r.type = 'button';
      r.addEventListener('click', demanderRAZ);
      const q = el('button', 'btn clair', 'Quitter le mode formation'); q.type = 'button';
      q.addEventListener('click', () => { F.actif = false; sauver(); location.hash = ''; });
      c.appendChild(r); c.appendChild(q);
    }
    ecran.appendChild(c);
  }
  function demanderRAZ() {
    if (!confirm('Tous les scores et toutes les réponses de ce groupe seront effacés. Continuer ?')) return;
    remettreAZero();
    toast('Remis à zéro. Bonne séance au groupe suivant.');
    if (location.hash !== '#vue') location.hash = '#vue'; else route();
  }
  function majScores() {
    const box = $('#scores');
    if (!formation()) { box.classList.add('cache'); return; }
    const F = E.formation;
    box.classList.remove('cache');
    box.classList.toggle('plie', !!F.plie);
    box.innerHTML = '';
    const h = el('h2', '', 'Scores');
    const pl = el('button', 'pm', F.plie ? '+' : '−'); pl.type = 'button';
    pl.setAttribute('aria-label', F.plie ? 'Déplier le tableau des scores' : 'Replier le tableau des scores');
    pl.addEventListener('click', () => { F.plie = !F.plie; sauver(); majScores(); });
    h.appendChild(pl); box.appendChild(h);
    F.equipes.forEach(q => {
      const l = el('div', 'equipe');
      const moins = el('button', 'pm', '−'); moins.type = 'button'; moins.setAttribute('aria-label', `Retirer un point à ${q.nom}`);
      const plus = el('button', 'pm', '+1'); plus.type = 'button'; plus.setAttribute('aria-label', `Ajouter un point à ${q.nom}`);
      moins.addEventListener('click', () => { q.points--; sauver(); majScores(); });
      plus.addEventListener('click', () => { q.points++; sauver(); majScores(); });
      l.appendChild(texte('b', '', q.nom)); l.appendChild(moins); l.appendChild(texte('span', '', String(q.points))); l.appendChild(plus);
      box.appendChild(l);
    });
    const pied = el('div', 'pied');
    const reg = el('a', '', 'Réglages'); reg.href = '#formation'; reg.style.fontSize = '12px'; reg.style.marginRight = '10px';
    const raz = el('button', '', 'Remettre à zéro'); raz.type = 'button'; raz.addEventListener('click', demanderRAZ);
    pied.appendChild(reg); pied.appendChild(raz);
    box.appendChild(pied);
  }

  /* ================= Démarrage ================= */
  verifierCodeFormatrice().then(route, route);
})();
