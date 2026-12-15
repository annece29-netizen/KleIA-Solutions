/* La boîte à IA, version "dynamique" : moteur commun à toutes les pièces (essai validé par AC sur l'accueil le 13/12/2026).
   Une pièce = un enjeu (une horloge à tenir) + 3 missions + une clé du coffre-fort + ses cartes du carnet.
   La mise en scène de chaque pièce est dans donnees/missions.js, le contenu dans donnees/pieces.js et donnees/profils.js.
   Adresse : piece.html?piece=communication (accueil par défaut). Sauvegarde à part ("boite-a-ia-essai") :
   l'essai ne touche pas à la partie du jeu actuel. */
'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const melange = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const auHasard = a => a[Math.floor(Math.random() * a.length)];
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PROFILS = window.PROFILS, PIECES = window.PIECES, MISSIONS = window.MISSIONS;
  const NB_CLES = window.ORDRE_PIECES.filter(id => id !== 'coffre').length;

  /* ---------- Pièce demandée ---------- */
  const params = new URLSearchParams(location.search);
  const FINAL = params.has('fin');
  const id = FINAL ? 'coffre' : MISSIONS[params.get('piece')] ? params.get('piece') : 'accueil';
  const P = PIECES[id], M = MISSIONS[id];
  /* Étape de pieces.js par son type ; "rang" choisit parmi plusieurs étapes du même type (0 = la première). */
  const etape = (type, rang = 0) => P.pratiquer.filter(e => e.type === type)[rang];

  /* ---------- Sauvegarde de l'essai (reprend celle de l'essai de l'accueil du 13/12) ---------- */
  const CLE = 'boite-a-ia-essai';
  let SAUV = null;
  try { SAUV = JSON.parse(localStorage.getItem(CLE)); } catch (e) { /* rien */ }
  if (!SAUV || typeof SAUV !== 'object') {
    SAUV = { profil: null, cles: {}, records: {}, eclair: {} };
    try {
      const ancien = JSON.parse(localStorage.getItem('boite-a-ia-essai-accueil'));
      if (ancien) {
        SAUV.profil = ancien.profil || null;
        if (ancien.cle) SAUV.cles.accueil = true;
        if (ancien.record) SAUV.records.accueil = ancien.record;
        if (ancien.eclair) SAUV.eclair.accueil = ancien.eclair;
      }
    } catch (e) { /* rien */ }
  }
  ['cles', 'records', 'eclair', 'etoiles'].forEach(k => { SAUV[k] = SAUV[k] || {}; });
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(SAUV)); } catch (e) { /* rien */ } };
  const nbCles = () => Object.keys(SAUV.cles).length;

  /* Profil : celui de l'adresse, sinon celui choisi dans le jeu (boite-a-ia-v1), sinon celui de l'essai, sinon Bureau. */
  const JEU = 'boite-a-ia-v1';
  let profil = params.get('profil');
  if (!profil) { try { profil = JSON.parse(localStorage.getItem(JEU)).profil; } catch (e) { /* rien */ } }
  if (!profil) profil = SAUV.profil;
  /* Un changement de profil ici vaut aussi pour la vue d'ensemble du jeu. */
  const profilAuJeu = k => { try { const g = JSON.parse(localStorage.getItem(JEU)) || {}; g.profil = k; localStorage.setItem(JEU, JSON.stringify(g)); } catch (e) { /* rien */ } };
  if (!PROFILS[profil]) profil = 'bureau';
  const nomPiece = p => (p === 'coffre' ? window.COFFRE : PROFILS[profil].pieces[p]);
  const info = () => nomPiece(id);
  const COFFRE = id === 'coffre';
  const prenom = () => (info().perso || 'Lia').split(',')[0];
  /* Les textes dépendent du décor : Salarié·e reprend ceux de Bureau. */
  const decor = () => PROFILS[profil].decor;
  const selon = v => (v && typeof v === 'object' && !Array.isArray(v) && decor() in v) ? v[decor()] : v;
  const remplir = t => (selon(t) || '').replace(/\{perso\}/g, prenom()).replace(/\{debut\}/g, heure(DEBUT)).replace(/\{limite\}/g, heure(LIMITE)).replace(/\{heure\}/g, S ? heure(S.temps) : '');

  /* ---------- Éléments de la page ---------- */
  const zone = $('#zone'), scene = $('#scene'), bulle = $('#bulle'), serieEl = $('#serie'), fx = $('#fx');
  const horloge = $('#horloge'), pointsEl = $('#points'), clesEl = $('#cles'), barre = $('#barreProgression');

  const ICONE_HORLOGE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const ICONE_CLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="7.5" cy="12" r="4"/><path d="M11.5 12H21M17 12v3.5M20 12v2.5"/></svg>';
  const ICONE_SON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const ICONE_MUET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';

  /* ---------- Décor ---------- */
  function poserDecor() {
    const nom = id === 'coffre' ? 'coffre-fort' : `${PROFILS[profil].decor}-${id}`;
    const img = $('#affiche'), v = $('#boucle');
    img.src = `medias/images/${nom}.webp`;
    img.alt = `${info().nom} : ${prenom()} et Lia, la guide en chemise rose.`;
    document.title = `La boîte à IA : ${FINAL ? "votre résultat" : info().nom}`;
    if (calme) return;
    v.classList.remove('visible');
    v.src = `medias/boucles/${nom}-boucle.mp4`;
    /* Safari sur iPhone ne charge rien tant qu'on n'a pas demandé la lecture : on la demande tout de suite. */
    v.addEventListener('playing', () => v.classList.add('visible'), { once: true });
    const lancer = v.play();
    if (lancer) lancer.catch(() => {});
  }

  /* ================= Les missions : contenu tiré de pieces.js ================= */
  const DEFINITIONS = {
    'Rôle': "qui l'IA doit être", 'Contexte': 'votre situation', 'Tâche': 'ce que vous voulez',
    'Format': 'à quoi doit ressembler le résultat', 'Contraintes': "ce qu'elle ne doit pas faire", 'Exemple': "un modèle dont s'inspirer"
  };
  /* Chaque mission devient une liste d'éléments à jouer un par un. */
  function preparer(m) {
    if (m.type === 'binaire' && m.source === 'vraifaux') {
      const s = etape('vraifaux');
      return { s, items: s.items.map(it => ({ texte: it.q, premier: it.vrai, e: it.e })) };
    }
    if (m.type === 'binaire' && m.source === 'cocher') {
      const s = etape('cocher');
      const pourquoi = o => (o.siOublie ? `Sans elle, l'IA ${o.siOublie}` : (m.explications || {})[o.t] || o.e || '');
      const cite = t => (t && t.includes('<') ? t.slice(t.indexOf('<')) : '');
      return { s, avant: m.avant != null ? m.avant + cite(s.intro) : s.intro, items: melange(s.options).map(o => ({ texte: o.t, premier: o.bon, e: o.bon ? pourquoi(o) : o.e })) };
    }
    /* Le CV piégé (RH) : chaque passage, dans l'ordre du CV, avec sa rubrique ; "premier" = c'est un piège. */
    if (m.type === 'binaire' && m.source === 'pieges') {
      const s = etape('pieges'), lignes = selon(s.lignes), items = [];
      lignes.slice(1).forEach(ligne => {
        const rubrique = ligne.find(x => x.fixe);
        ligne.filter(x => !(x && x.fixe)).forEach(x => {
          const piege = typeof x === 'object';
          items.push({ texte: `${rubrique ? `<span class="rubrique">${rubrique.t.replace(/ ?:$/, '')}</span>` : ''}${piege ? x.t : x}`, premier: piege, e: piege ? x.e : m.ok });
        });
      });
      return { s, avant: `<small>Candidature reçue</small>${lignes[0][0].t}, 24 ans`, items };
    }
    /* La chasse aux abonnements (compta) : les lignes du relevé regroupées par libellé (virements reçus exclus), dans l'ordre du relevé. */
    if (m.type === 'binaire' && m.source === 'releve') {
      const s = etape('releve'), groupes = new Map(), ex = m.explications;
      s.lignes.filter(l => !/^VIR /.test(l[1])).forEach(l => {
        if (!groupes.has(l[1])) groupes.set(l[1], []);
        groupes.get(l[1]).push(l);
      });
      const items = [...groupes.entries()].map(([lib, lignes]) => {
        const recurrent = lignes[0][3], montants = new Set(lignes.map(l => l[2]));
        const e = recurrent ? (lignes.length === 1 ? ex.annuel : montants.size > 1 ? ex.bouge : ex.fixe) : (lignes.length > 1 ? ex.achats : ex.unique);
        const detail = lignes.map(l => `${l[0]} : ${l[2]} €`).join(' · ');
        return { texte: `<span class="rubrique">${lignes.length} ligne${lignes.length > 1 ? 's' : ''} en 3 mois</span>${lib}<small class="detail">${detail}</small>`, premier: recurrent, e };
      });
      return { s, items };
    }
    /* La bonne méthode (commercial) : les étapes, dans l'ordre attendu. */
    if (m.type === 'ordre') {
      const s = etape('ordre');
      return { s, items: selon(s.items) };
    }
    /* Garder ou écarter (commercial) : bon 0 = 1er bouton, 1 = 2e, [0, 1] = les deux acceptés (premier: null). */
    if (m.type === 'binaire' && m.source === 'bacs') {
      const s = etape('bacs', m.rang);
      return { s, avant: m.avant != null ? m.avant : selon(s.consigne).replace(/ Gardez ou écartez chaque fiche \((.*)\)\./, (_, x) => ` ${x.charAt(0).toUpperCase() + x.slice(1)}.`), boutons: s.choix,
        items: (s.melanger === false ? selon(s.items) : melange(selon(s.items))).map(it => ({ texte: it.t, bonne: Array.isArray(it.bon) ? null : it.bon, e: it.e })) };
    }
    /* Photo + contexte + question (terrain) : chaque demande de missions.js en morceaux, mélangés dans la demande, demande après demande. */
    if (m.type === 'etiqueter' && m.source === 'missions') {
      const items = [];
      selon(m.demandes).forEach((d, g) => melange(d.map((t, k) => ({ texte: t, cat: k, groupe: g }))).forEach(x => items.push(x)));
      return { s: { apres: selon(P.comprendre.essentiel) }, cats: m.etiquettes, items };
    }
    /* Devinez le mot suivant (labo) : un QCM dont l'explication donne les chances ("Les chances : devis 62 %, contrat 25 %..."). */
    if (m.type === 'pari' && m.source === 'qcm') {
      const s = etape('qcm', m.rang);
      return { s, items: selon(s.items).map(it => {
        const choix = it.e.replace(/^[^:]*: */, '').replace(/\.$/, '').split(', ').map(x => { const r = x.match(/^(.*) (\d+) %$/); return [r[1], +r[2]]; });
        return { debut: it.q.replace(/^"|\.\.\."$/g, ''), choix, apres: `L'IA écrit « ${choix[0][0]} » : c'est le plus probable, pas forcément le plus juste.` };
      }) };
    }
    /* Le pari reprend la leçon "Comprendre" : son essentiel s'affiche à la fin de la mission. */
    if (m.type === 'pari') return { s: { apres: selon(P.comprendre.essentiel) }, items: P.comprendre.exemples };
    if (m.type === 'etiqueter' && m.source === 'anatomie') {
      const s = etape('anatomie');
      const textes = s.morceaux[decor()].concat(s.morceaux.commun);
      return { s, cats: s.etiquettes, items: melange(s.etiquettes.map((_, k) => ({ texte: textes[k], cat: k }))) };
    }
    if (m.type === 'etiqueter' && m.source === 'relier') {
      const s = etape('relier'), paires = selon(s.paires);
      return { s: Object.assign({}, s, { apres: null }), cats: paires.map(p => p[0]), items: melange(paires.map((p, k) => ({ texte: p[1], cat: k }))) };
    }
    /* La consigne floue (direction) : chaque information ajoutée devient un morceau à étiqueter, avec ce qu'elle change. */
    if (m.type === 'etiqueter' && m.source === 'ajouts') {
      const s = etape('ajouts'), elements = selon(s.elements);
      return { s, avant: `<small>Votre demande</small>${s.depart}<small>Ce que l'IA en a tiré</small>${s.resultat}`, cats: m.etiquettes,
        items: melange(elements.map((x, k) => ({ texte: x.t.split(' : ').slice(1).join(' : '), cat: k, effet: x.effet }))) };
    }
    /* Contenu écrit dans missions.js (sans équivalent dans pieces.js) ; l'essentiel de "Comprendre" s'affiche à la fin. */
    if (m.source === 'questions') return { s: { apres: m.apres || selon(P.comprendre.essentiel) }, items: melange(m.items) };
    if (m.type === 'qcm') {
      const s = etape('qcm', m.rang);
      let items = selon(s.items);
      /* rappel : remontrer l'introduction d'une autre étape (ex. la dictée, pour relire le document produit). */
      if (m.rappel != null) {
        const avant = selon(etape('qcm', m.rappel).items)[0].intro;
        items = items.map(it => Object.assign({}, it, { intro: `<details><summary>${m.rappelTitre || 'Revoir'}</summary>${avant}</details>${it.intro || ''}` }));
      }
      return { s, items };
    }
    return { s: {}, items: [] };
  }
  const PREP = M.missions.map(preparer);
  const TOTAL_ETAPES = PREP.reduce((n, p) => n + p.items.length, 0);

  /* ---------- Partie en cours ---------- */
  const enSecondes = h => { const [a, b] = h.split(':').map(Number); return a * 3600 + b * 60; };
  const GAGNE_BON = 30, PERTE_FAUX = 90;   // secondes d'horloge par réponse
  /* L'horloge démarre assez tôt pour qu'un sans-faute, ou deux erreurs, tiennent l'heure : la marge dépend du nombre de questions. */
  const LIMITE = enSecondes(M.enjeu.limite);
  const DEBUT = LIMITE - Math.max(9, Math.ceil((TOTAL_ETAPES * GAGNE_BON + 2 * (PERTE_FAUX - GAGNE_BON)) / 60) + 1) * 60;
  let S = null;
  const nouvellePartie = () => ({ points: 0, serie: 0, meilleureSerie: 0, temps: DEBUT, reussies: M.missions.map(() => false), fait: 0 });

  function heure(t) { return `${Math.floor(t / 3600)} h ${String(Math.floor(t % 3600 / 60)).padStart(2, '0')}`; }
  function majBarre() {
    const s = S || nouvellePartie();
    horloge.innerHTML = ICONE_HORLOGE + heure(s.temps);
    horloge.title = `L'heure à tenir : ${heure(LIMITE)}`;
    horloge.classList.toggle('tard', s.temps >= LIMITE);
    pointsEl.textContent = s.points.toLocaleString('fr-FR') + ' pts';
    clesEl.innerHTML = ICONE_CLE + `${nbCles()}/${NB_CLES}`;
    barre.style.width = (s.fait / TOTAL_ETAPES * 100) + '%';
    /* Sur le résultat final, pas d'horloge ni de points de partie : seulement les clés. */
    horloge.style.display = pointsEl.style.display = FINAL ? 'none' : '';
  }
  const bondir = x => { x.classList.remove('bond'); void x.offsetWidth; x.classList.add('bond'); };

  /* ---------- Bulle de dialogue dans le décor ---------- */
  let tBulle = null, tIntro = null;
  const tempsLecture = t => 2500 + (t || '').length * 60;
  function dire(qui, texte, duree) {
    clearTimeout(tBulle);
    bulle.className = 'bulle' + (qui === 'lia' ? '' : ' perso');
    bulle.innerHTML = `<b>${qui === 'lia' ? 'Lia' : prenom()}</b>${remplir(texte)}`;
    requestAnimationFrame(() => bulle.classList.add('vue'));
    /* Jamais moins que le temps de lire la phrase (2,5 s + 60 ms par lettre). */
    if (duree) tBulle = setTimeout(() => bulle.classList.remove('vue'), Math.max(duree, tempsLecture(bulle.textContent)));
  }

  /* ---------- Effets ---------- */
  function flash(bon) {
    scene.classList.remove('flash-ok', 'flash-ko', 'secoue'); void scene.offsetWidth;
    scene.classList.add(bon ? 'flash-ok' : 'flash-ko');
    if (!bon) scene.classList.add('secoue');
  }
  function voler(depuis, vers, texte) {
    if (calme || !depuis || !depuis.isConnected) { bondir(vers); return; }
    const a = depuis.getBoundingClientRect(), b = vers.getBoundingClientRect();
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, dx = b.left + b.width / 2 - x0, dy = b.top + b.height / 2 - y0;
    const s = el('span', 'vol', texte);
    s.style.left = (x0 - 10) + 'px'; s.style.top = (y0 - 14) + 'px';
    fx.appendChild(s);
    const anim = s.animate([
      { transform: 'translate(0,0) scale(1)' },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(1.6)` },
      { transform: `translate(${dx}px, ${dy}px) scale(.6)`, opacity: 0.5 }
    ], { duration: 750, easing: 'cubic-bezier(.5,0,.6,1)' });
    anim.onfinish = () => { s.remove(); bondir(vers); };
  }
  function plus(depuis, texte) {
    if (calme || !depuis) return;
    const a = depuis.getBoundingClientRect();
    const s = el('span', 'plus', texte);
    s.style.left = (a.left + a.width / 2 - 20) + 'px'; s.style.top = (a.top - 10) + 'px';
    fx.appendChild(s); setTimeout(() => s.remove(), 1000);
  }
  function confettis() {
    if (calme) return;
    const couleurs = ['#c79a99', '#a9726f', '#c9a227', '#7d6bb0', '#4f8bb5', '#5f9b6a'];
    for (let i = 0; i < 70; i++) {
      const c = el('i', 'confetti');
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = auHasard(couleurs);
      c.style.animationDuration = (1.8 + Math.random() * 1.6) + 's';
      c.style.animationDelay = (Math.random() * 0.5) + 's';
      fx.appendChild(c); setTimeout(() => c.remove(), 4200);
    }
  }
  function majSerie() {
    if (S.serie >= 2) {
      serieEl.textContent = `Série ×${S.serie}`;
      serieEl.classList.toggle('feu', S.serie >= 4);
      serieEl.classList.remove('vue'); void serieEl.offsetWidth; serieEl.classList.add('vue');
    } else serieEl.classList.remove('vue');
  }

  /* Une réponse donnée : points (multipliés par la série), horloge, son, réaction de Lia. */
  const BRAVO = ['Bien vu.', 'Exactement.', "Oui, c'est ça.", 'Très bien.', 'Parfait.'];
  const RATE = ['Pas cette fois.', "Raté, mais l'explication vaut le détour.", "Presque. On perd une minute et demie, pas plus."];
  function repondre(bon, depuis, compterEtape = true) {
    if (compterEtape) S.fait++;
    if (bon) {
      S.serie++;
      S.meilleureSerie = Math.max(S.meilleureSerie, S.serie);
      const gain = 100 * Math.min(S.serie, 5);
      S.points += gain;
      S.temps += GAGNE_BON;
      SON.jouer('reussi');
      if (S.serie >= 3) SON.jouer('etoile');
      plus(depuis, `+${gain}`);
      voler(depuis, pointsEl, '★');
      dire('lia', S.serie >= 3 ? `Série de ${S.serie} ! Les points comptent ${Math.min(S.serie, 5)} fois.` : auHasard(BRAVO), 2400);
    } else {
      S.serie = 0;
      S.temps += PERTE_FAUX;
      SON.jouer('rate');
      bondir(horloge);
      dire('lia', auHasard(RATE), 2400);
    }
    flash(bon); majSerie(); majBarre();
  }

  /* ---------- Cadre d'une mission ---------- */
  function cadre(num, titre, consigne) {
    zone.innerHTML = '';
    const c = el('div', 'carte');
    c.appendChild(el('p', 'mission', num ? `Mission ${num} sur ${M.missions.length}` : info().sousTitre));
    c.appendChild(el('h2', 'titre', titre));
    if (consigne) c.appendChild(el('p', 'consigne', consigne));
    const corps = el('div');
    c.appendChild(corps);
    zone.appendChild(c);
    if (window.innerWidth <= 820) c.scrollIntoView({ behavior: calme ? 'auto' : 'smooth', block: 'nearest' });
    return corps;
  }
  function compte(total, etats, ici) {
    const d = el('div', 'compte');
    for (let k = 0; k < total; k++) d.appendChild(el('i', etats[k] === true ? 'ok' : etats[k] === false ? 'ko' : (k === ici ? 'ici' : '')));
    return d;
  }
  function boutonSuite(texte, action) {
    const b = el('button', 'gros suite', texte);
    b.type = 'button';
    b.addEventListener('click', action);
    setTimeout(() => b.focus({ preventScroll: true }), 50);
    return b;
  }
  const explication = (bon, texte) => el('div', 'explication', `<strong>${bon ? 'Exact.' : 'Eh non.'}</strong>${texte}`);
  function blocVideos(liste, legende) {
    const d = el('div', 'videos');
    liste.forEach(v => {
      const f = el('figure');
      const vid = el('video');
      vid.src = v.src; vid.poster = v.poster; vid.controls = true; vid.muted = true; vid.loop = true; vid.playsInline = true;
      vid.setAttribute('playsinline', ''); vid.preload = 'metadata';
      f.appendChild(vid);
      f.appendChild(el('figcaption', '', `<b>${v.titre}</b> ${v.texte}`));
      d.appendChild(f);
    });
    if (legende) d.appendChild(el('p', 'legende', legende));
    return d;
  }

  /* ================= Écran d'entrée ================= */
  /* La serrure du coffre-fort : une case par pièce, dorée si la clé est gagnée. */
  function serrure() {
    const d = el('div', 'serrure');
    window.ORDRE_PIECES.filter(p => p !== 'coffre').forEach((p, k) => {
      const a = el('a', 'case-cle' + (SAUV.cles[p] ? ' ok' : ''), `${ICONE_CLE}<small>${nomPiece(p).nom}</small>`);
      a.href = `piece.html?piece=${p}`;
      if (SAUV.cles[p]) a.style.animationDelay = (0.15 + k * 0.18) + 's';
      d.appendChild(a);
    });
    return d;
  }
  let forcer = false;
  function ecranEntree(choisir) {
    S = null; majBarre();
    if (COFFRE && nbCles() < NB_CLES && !forcer) {
      clearInterval(tIntro);
      const corps = cadre(0, 'Le coffre-fort est fermé', null);
      const reste = NB_CLES - nbCles();
      corps.appendChild(el('p', 'consigne', `Il vous manque ${reste} clé${reste > 1 ? 's' : ''}. Chaque pièce de la maison en donne une : touchez une case grise pour y aller.`));
      corps.appendChild(serrure());
      dire('perso', "Pas de clés, pas de coffre. Revenez quand vous aurez fait le tour de la maison.");
      const lien = el('a', 'lien', "Jouer quand même (version d'essai)");
      lien.href = '#'; lien.addEventListener('click', e => { e.preventDefault(); forcer = true; ecranEntree(); });
      corps.appendChild(lien);
      return;
    }
    const corps = cadre(0, info().nom, null);
    if (!COFFRE && (choisir || !SAUV.profil)) {
      corps.appendChild(el('p', 'consigne', "Choisissez l'entreprise qui ressemble le plus à la vôtre :"));
      const grille = el('div', 'profils');
      Object.keys(PROFILS).forEach(k => {
        const b = el('button', 'profil' + (k === profil ? ' actif' : ''), `${PROFILS[k].carte}<small>${PROFILS[k].resume}</small>`);
        b.type = 'button';
        b.addEventListener('click', () => { profil = k; SAUV.profil = k; sauver(); profilAuJeu(k); SON.jouer('pop'); poserDecor(); ecranEntree(true); });
        grille.appendChild(b);
      });
      corps.appendChild(grille);
    } else if (!COFFRE) {
      const ligne = el('p', 'consigne', `Entreprise : ${PROFILS[profil].carte}. `);
      const lien = el('a', '', 'Changer');
      lien.href = '#'; lien.addEventListener('click', e => { e.preventDefault(); ecranEntree(true); });
      ligne.appendChild(lien);
      corps.appendChild(ligne);
    }
    if (COFFRE) {
      /* Les clés tournent dans la serrure, une par une. */
      corps.appendChild(serrure());
      if (nbCles() >= NB_CLES && !calme) window.ORDRE_PIECES.filter(p => p !== 'coffre').forEach((p, k) => setTimeout(() => SON.jouer('pop'), 150 + k * 180));
    }
    corps.appendChild(el('div', 'enjeu', `${ICONE_HORLOGE}<span>${remplir(M.enjeu.texte)}</span>`));
    corps.appendChild(boutonSuite("C'est parti", () => { SAUV.profil = profil; sauver(); demarrer(); }));
    const record = SAUV.records[id];
    corps.appendChild(el('p', 'raccourci', `${record ? `Votre record : ${record.toLocaleString('fr-FR')} points. ` : ''}Environ 3 minutes.`));
    /* Les répliques d'arrivée de la pièce défilent toutes seules dans le décor. */
    const lignes = (P.entree || []).filter(l => selon(l.texte) && !/points roses/.test(selon(l.texte) || ''));
    let i = 0;
    clearInterval(tIntro);
    /* Chaque réplique reste le temps de la lire (selon sa longueur), puis la suivante arrive. */
    const montrer = () => { const t = selon(lignes[i % lignes.length].texte); dire(lignes[i % lignes.length].qui, t); i++; tIntro = setTimeout(montrer, tempsLecture(t)); };
    if (lignes.length) montrer();
  }

  function demarrer() {
    clearInterval(tIntro);
    S = nouvellePartie(); majBarre();
    SON.jouer('pop');
    lancerMission(0);
  }

  function lancerMission(k) {
    if (k >= M.missions.length) { ecranFin(); return; }
    const m = M.missions[k], prep = preparer(M.missions[k]);
    if (m.perso) dire(info().perso && !/^Lia\b/.test(info().perso) ? 'perso' : 'lia', m.perso);
    const corps = cadre(k + 1, m.titre, m.consigne);
    if (prep.avant) corps.appendChild(el('div', 'avant', prep.avant));
    const finir = erreurs => {
      S.reussies[k] = erreurs <= m.etoile;
      const suite = () => {
        if (S.reussies[k]) { SON.jouer('etoile'); dire('lia', 'Mission réussie : une étoile pour vous.', 2600); voler(zone.querySelector('.suite'), pointsEl, '★'); }
        else dire('lia', "Mission terminée, sans l'étoile cette fois. Vous pourrez rejouer pour l'avoir.", 3000);
        setTimeout(() => lancerMission(k + 1), calme ? 0 : 450);
      };
      /* Fin de mission : le texte de missions.js, puis l'"apres" et les vidéos de pieces.js, s'il y en a. */
      const s = prep.s || {};
      if (m.fin || s.apres || s.videosApres) {
        const bloc = el('div', 'explication');
        bloc.innerHTML = (m.fin ? `<strong>${remplir(m.fin)}</strong>` : '') + (s.apres || '');
        corps.appendChild(bloc);
        if (s.videosApres) corps.appendChild(blocVideos(s.videosApres, s.legendeVideos));
        corps.appendChild(boutonSuite(k + 1 < M.missions.length ? 'Mission suivante' : 'Voir le bilan', suite));
      } else suite();
    };
    JEUX[m.type](corps, m, prep, finir);
  }

  /* ================= Les quatre sortes de missions ================= */
  const JEUX = {
    /* Deux ou trois gros boutons (Vrai / Idée reçue, Garder / Écarter, Utile / Inutile / Dépassée).
       Bonne réponse : "premier" (true = 1er bouton, false = 2e, null = tous acceptés) ou "bonne" (numéro du bouton, null = tous). */
    binaire(corps, m, prep, finir) {
      const items = prep.items, etats = [];
      let n = 0, erreurs = 0;
      const zoneJeu = el('div'), monte = m.construire ? el('div', 'prompt-monte', `<small>${remplir(m.construire)}</small>`) : null;
      corps.appendChild(zoneJeu);
      if (monte) corps.appendChild(monte);
      const bonneDe = it => (it.bonne !== undefined ? it.bonne : it.premier === null ? null : it.premier ? 0 : 1);
      const montrer = () => {
        const it = items[n], bonne = bonneDe(it);
        zoneJeu.innerHTML = '';
        zoneJeu.appendChild(compte(items.length, etats, n));
        const aff = el('div', 'affirmation', it.texte);
        zoneJeu.appendChild(aff);
        const noms = m.boutons || prep.boutons;
        const choix = el('div', noms.length === 3 ? 'choix3' : 'choix2');
        const boutons = noms.map((nom, k) => { const b = el('button', k ? 'gros clair' : 'gros', nom); b.type = 'button'; choix.appendChild(b); return b; });
        zoneJeu.appendChild(choix);
        const reponse = k => {
          const b = boutons[k], bon = bonne === null || k === bonne;
          boutons.forEach(x => { x.disabled = true; });
          b.classList.add(bon ? 'bon' : 'faux');
          if (!bon) boutons[bonne].classList.add('bon');
          aff.classList.add(bon ? 'ok' : 'ko');
          etats[n] = bon; if (!bon) erreurs++;
          repondre(bon, b);
          /* Ce qui se construit : les éléments dont la bonne réponse est le 1er bouton (ou choisis au 1er bouton quand tout est accepté). */
          if (monte && (bonne === null ? k === 0 : bonne === 0)) monte.appendChild(el('span', 'brique c-neutre', it.texte));
          zoneJeu.replaceChild(compte(items.length, etats, -1), zoneJeu.firstChild);
          zoneJeu.appendChild(explication(bon, it.e));
          n++;
          zoneJeu.appendChild(boutonSuite(n < items.length ? 'Continuer' : 'Terminer la mission', () => {
            if (n < items.length) montrer();
            else { zoneJeu.innerHTML = ''; finir(erreurs); }
          }));
        };
        boutons.forEach((b, k) => b.addEventListener('click', () => reponse(k)));
      };
      montrer();
    },

    /* Pariez sur le mot de l'IA : les jauges de probabilité se remplissent. */
    pari(corps, m, prep, finir) {
      const ex = prep.items, etats = [];
      let n = 0, erreurs = 0;
      const montrer = () => {
        const e = ex[n];
        const gagnant = e.choix.reduce((a, b) => (b[1] > a[1] ? b : a));
        corps.innerHTML = '';
        corps.appendChild(compte(ex.length, etats, n));
        const phrase = el('div', 'phrase', `${e.debut} <span class="trou">…</span>`);
        corps.appendChild(phrase);
        const paris = el('div', 'paris');
        const boutons = melange(e.choix).map(([mot, pc]) => {
          const b = el('button', 'pari', `<i class="jauge"></i><span>${mot}</span><span class="pc">${pc} %</span>`);
          b.type = 'button'; b.dataset.mot = mot; b.dataset.pc = pc;
          paris.appendChild(b);
          return b;
        });
        corps.appendChild(paris);
        boutons.forEach(b => b.addEventListener('click', () => {
          const bon = b.dataset.mot === gagnant[0];
          boutons.forEach(x => { x.disabled = true; });
          b.classList.add('choisi');
          etats[n] = bon; if (!bon) erreurs++;
          setTimeout(() => {
            boutons.forEach(x => {
              x.classList.add('revele');
              x.querySelector('.jauge').style.width = x.dataset.pc + '%';
              if (x.dataset.mot === gagnant[0]) x.classList.add('gagnant');
            });
          }, calme ? 0 : 150);
          setTimeout(() => {
            const trou = phrase.querySelector('.trou');
            trou.textContent = gagnant[0]; trou.classList.add('ecrit');
            repondre(bon, b);
            corps.replaceChild(compte(ex.length, etats, -1), corps.firstChild);
            corps.appendChild(explication(bon, e.apres));
            n++;
            corps.appendChild(boutonSuite(n < ex.length ? 'Phrase suivante' : 'Terminer la mission', () => {
              if (n < ex.length) montrer();
              else { corps.innerHTML = ''; finir(erreurs); }
            }));
          }, calme ? 0 : 1100);
        }));
      };
      montrer();
    },

    /* Un morceau à la fois, des étiquettes ; chaque étiquette ne sert qu'une fois. */
    etiqueter(corps, m, prep, finir) {
      const cats = prep.cats, items = prep.items;
      /* Couleurs : celle de l'ingrédient du même nom (Format, Contraintes...), sinon une couleur encore libre. */
      const CONNUES = ['role', 'contexte', 'tache', 'format', 'contraintes', 'exemple'];
      const noms = cats.map(c => c.split(' ')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
      const libres = CONNUES.filter(c => !noms.includes(c));
      let l = 0;
      const couleurs = noms.map(n => (CONNUES.includes(n) ? n : libres[l++] || 'neutre'));
      const classe = k => m.couleurs ? 'c-' + couleurs[k] : 'c-neutre';
      let n = 0, erreurs = 0;
      const morceau = el('div', 'morceau'), boutons = el('div', 'etiquettes' + (cats.length === 3 ? ' trois' : cats.length <= 4 ? ' quatre' : ''));
      const monte = el('div', 'prompt-monte', `<small>${remplir(m.construire || '')}</small>`);
      const cases = m.reutiliser ? [] : cats.map(() => { const c = el('div'); monte.appendChild(c); return c; });
      const groupes = [];
      corps.appendChild(morceau); corps.appendChild(boutons); corps.appendChild(monte);
      cats.forEach((cat, k) => {
        const b = el('button', 'etiquette ' + classe(k), cat);
        b.type = 'button';
        b.addEventListener('click', () => {
          if (k === items[n].cat) {
            if (!m.reutiliser) b.disabled = true;
            repondre(true, b);
            const g = items[n].groupe;
            if (m.reutiliser && !groupes[g]) { groupes[g] = el('div', 'demande', `<span class="rubrique">Demande ${g + 1}</span>`); monte.appendChild(groupes[g]); }
            const brique = el('span', 'brique ' + classe(k), `<em>${cat}</em>${items[n].texte}${items[n].effet ? `<small>${items[n].effet}</small>` : ''}`);
            if (m.reutiliser) {
              /* Dans la demande, les morceaux se rangent dans l'ordre des étiquettes, quel que soit l'ordre trouvé. */
              brique.dataset.cat = k;
              const apres = [...groupes[g].querySelectorAll('.brique')].find(x => +x.dataset.cat > k);
              groupes[g].insertBefore(brique, apres || null);
            } else cases[k].appendChild(brique);
            const effet = items[n].effet;
            if (effet) setTimeout(() => dire('lia', effet, 3600), 900);
            n++;
            /* Une demande terminée : Lia l'annonce et le premier morceau de la suivante clignote. */
            const autre = m.reutiliser && n < items.length && items[n].groupe !== g;
            if (autre) setTimeout(() => dire('lia', `Demande ${g + 1} prête ! Au tour de la demande ${items[n].groupe + 1}.`, 3200), 700);
            if (n < items.length) { montrer(); morceau.classList.toggle('nouvelle', autre); }
            else { morceau.remove(); boutons.remove(); finir(erreurs); }
          } else {
            erreurs++;
            b.classList.remove('faux'); void b.offsetWidth; b.classList.add('faux');
            repondre(false, b, false);
            const defs = m.definitions || DEFINITIONS;
            dire('lia', defs[cat] ? `Pas « ${cat} » : ça, c'est ${defs[cat]}. Relisez le morceau.` : `Pas « ${cat} ». Relisez le texte : à qui parle-t-il, et sur quel ton ?`, 3800);
          }
        });
        boutons.appendChild(b);
      });
      const montrer = () => { morceau.innerHTML = (items[n].groupe != null ? `<span class="rubrique">Demande ${items[n].groupe + 1}</span>` : '') + items[n].texte; morceau.style.animation = 'none'; void morceau.offsetWidth; morceau.style.animation = ''; };
      montrer();
    },

    /* Les étapes mélangées : touchez-les dans l'ordre ; la liste se construit, numérotée. */
    ordre(corps, m, prep, finir) {
      const items = prep.items;
      let n = 0, erreurs = 0;
      const liste = el('div', 'ordre');
      const monte = el('div', 'prompt-monte', `<small>${remplir(m.construire || '')}</small>`);
      corps.appendChild(liste); corps.appendChild(monte);
      melange(items.map((t, k) => ({ t, k }))).forEach(({ t, k }) => {
        const b = el('button', 'pari long', `<span>${t}</span>`);
        b.type = 'button';
        b.addEventListener('click', () => {
          if (k === n) {
            b.disabled = true; b.classList.add('bon', 'place');
            repondre(true, b);
            monte.appendChild(el('span', 'brique c-neutre', `<em>${n + 1}.</em>${t}`));
            n++;
            if (n === items.length) { liste.remove(); finir(erreurs); }
          } else {
            erreurs++;
            b.classList.remove('faux'); void b.offsetWidth; b.classList.add('faux');
            setTimeout(() => b.classList.remove('faux'), 600);
            repondre(false, b, false);
            dire('lia', k > n ? "Pas encore : il manque une étape avant celle-ci." : 'Celle-là, elle est déjà passée.', 3000);
          }
        });
        liste.appendChild(b);
      });
    },

    /* Une question, des réponses longues : une touche. */
    qcm(corps, m, prep, finir) {
      const items = prep.items, etats = [];
      let n = 0, erreurs = 0;
      const montrer = () => {
        const it = items[n];
        corps.innerHTML = '';
        if (items.length > 1) corps.appendChild(compte(items.length, etats, n));
        if (it.intro) corps.appendChild(el('div', 'intro-qcm', it.intro));
        corps.appendChild(el('p', 'question', it.q));
        const liste = el('div', 'paris');
        const boutons = it.choix.map((t, k) => {
          const b = el('button', 'pari long', `<span>${t}</span>`);
          b.type = 'button';
          b.addEventListener('click', () => {
            const bon = k === it.bon;
            boutons.forEach(x => { x.disabled = true; });
            b.classList.add(bon ? 'bon' : 'faux');
            if (!bon) boutons[it.bon].classList.add('bon');
            etats[n] = bon; if (!bon) erreurs++;
            repondre(bon, b);
            const pourquoi = it.ex ? it.ex[k] + (bon ? '' : ` <br><b>La bonne réponse :</b> ${it.ex[it.bon]}`) : '';
            corps.appendChild(explication(bon, [pourquoi, it.e].filter(Boolean).join('<br>')));
            n++;
            corps.appendChild(boutonSuite(n < items.length ? 'Question suivante' : 'Terminer la mission', () => {
              if (n < items.length) montrer();
              else { corps.innerHTML = ''; finir(erreurs); }
            }));
          });
          liste.appendChild(b);
          return b;
        });
        corps.appendChild(liste);
      };
      montrer();
    }
  };

  /* ================= Fin de la pièce ================= */
  function ecranFin(effets = true) {
    const aLheure = S.temps < LIMITE;
    const nbEtoiles = S.reussies.filter(Boolean).length + (aLheure ? 1 : 0);
    const nouveauRecord = effets && S.points > (SAUV.records[id] || 0);
    const premiereCle = effets && !COFFRE && !nbCles();
    if (effets) {
      if (nouveauRecord) SAUV.records[id] = S.points;
      if (SAUV.etoiles[id] == null || nbEtoiles > SAUV.etoiles[id]) SAUV.etoiles[id] = nbEtoiles;
      if (COFFRE) SAUV.coffre = true; else SAUV.cles[id] = true;
      sauver();
    }
    majBarre();
    if (effets) { SON.jouer('fanfare'); confettis(); bondir(clesEl); }
    const reste = NB_CLES - nbCles();
    if (COFFRE) dire('lia', "Le coffre-fort est ouvert, et vous avez fait le tour de la maison. Bravo !");
    else dire('lia', premiereCle
      ? `Votre première clé ! Il en faut ${NB_CLES} pour ouvrir le coffre-fort, au fond de la maison.`
      : reste > 0 ? `Une clé de plus. Encore ${reste} et le coffre-fort s'ouvre.` : 'Toutes les clés sont à vous : le coffre-fort vous attend.');
    serieEl.classList.remove('vue');

    const corps = cadre(0, remplir(aLheure ? M.enjeu.reussi : M.enjeu.tard), null);
    const et = el('div', 'etoiles');
    const max = M.missions.length + 1;
    for (let k = 0; k < max; k++) {
      const s = el('span', k < nbEtoiles ? 'on' : '', '★');
      if (k < nbEtoiles) s.style.animationDelay = (0.25 + k * 0.25) + 's';
      et.appendChild(s);
    }
    corps.appendChild(et);
    const detail = M.missions.map((m, k) => `${S.reussies[k] ? '★' : '☆'} ${m.court || m.titre}`).join(' · ');
    corps.appendChild(el('p', 'consigne', `${detail} · ${aLheure ? '★' : '☆'} ${M.enjeu.bonus}${aLheure ? '' : " (moins d'erreurs = plus de temps)"}`));

    const record = SAUV.records[id] || 0;
    const bilan = el('div', 'bilan');
    bilan.appendChild(el('div', '', `<b>${S.points.toLocaleString('fr-FR')}</b><small>points${nouveauRecord ? ' · <span class="record">nouveau record !</span>' : ` · record ${record.toLocaleString('fr-FR')}`}</small>`));
    bilan.appendChild(el('div', '', `<b>×${S.meilleureSerie}</b><small>meilleure série</small>`));
    corps.appendChild(bilan);

    if (COFFRE) {
      const total = window.ORDRE_PIECES.reduce((t, p) => t + (SAUV.records[p] || 0), 0);
      corps.appendChild(el('div', 'cle-gagnee', `${ICONE_CLE}<div><b>Vous avez fait le tour de la boîte à IA</b><br><small>Total de vos records : ${total.toLocaleString('fr-FR')} points sur les 9 pièces.</small></div>`));
    } else corps.appendChild(el('div', 'cle-gagnee', `${ICONE_CLE}<div><b>La clé : ${info().nom.charAt(0).toLowerCase() + info().nom.slice(1)}</b><br><small>${nbCles()} clé${nbCles() > 1 ? 's' : ''} sur ${NB_CLES}. Toutes les clés ouvrent le coffre-fort.</small></div>`));

    if (P.cartes && P.cartes.length) {
      corps.appendChild(el('p', 'consigne', `${P.cartes.length > 1 ? `${P.cartes.length} cartes rejoignent` : 'Une carte rejoint'} votre carnet. Touchez-les pour les retourner.`));
      const grille = el('div', 'cartes-gagnees');
      P.cartes.forEach((c, k) => {
        const carte = el('button', 'carte-carnet', `<div><span class="dos">Carnet</span><span class="face"><small>Carte ${k + 1}</small><b>${selon(c.titre)}</b></span></div>`);
        carte.type = 'button';
        carte.setAttribute('aria-label', `Carte du carnet : ${selon(c.titre)}`);
        carte.addEventListener('click', () => { carte.classList.toggle('retournee'); SON.jouer('carte'); });
        grille.appendChild(carte);
        if (effets && !calme) setTimeout(() => { carte.classList.add('retournee'); SON.jouer('carte'); }, 1600 + k * 700);
        else carte.classList.add('retournee');
      });
      corps.appendChild(grille);
    }

    const actions = el('div', 'actions');
    if (COFFRE) { const f = el('a', 'gros', 'Voir mon résultat final'); f.href = 'piece.html?fin'; actions.appendChild(f); }
    /* Pièce suivante (dans l'ordre du jeu) parmi celles déjà passées en version dynamique. */
    const ordre = window.ORDRE_PIECES, suivante = ordre.slice(ordre.indexOf(id) + 1).concat(ordre.slice(0, ordre.indexOf(id))).find(p => MISSIONS[p] && (p === 'coffre' ? nbCles() >= NB_CLES && !SAUV.coffre : !SAUV.cles[p]));
    if (suivante) {
      const a = el('a', 'gros', suivante === 'coffre' ? 'Ouvrir le coffre-fort' : `Pièce suivante : ${nomPiece(suivante).nom}`);
      a.href = `piece.html?piece=${suivante}`;
      actions.appendChild(a);
    }
    const rejouer = el('button', suivante || COFFRE ? 'gros clair' : 'gros', nouveauRecord ? 'Rejouer pour faire encore mieux' : 'Rejouer pour battre mon record');
    rejouer.type = 'button'; rejouer.addEventListener('click', demarrer);
    actions.appendChild(rejouer);
    if (M.eclair) {
      const eclair = el('button', 'gros clair', `Défi éclair : 30 secondes${SAUV.eclair[id] ? ` (record : ${SAUV.eclair[id]})` : ''}`);
      eclair.type = 'button'; eclair.addEventListener('click', defiEclair);
      actions.appendChild(eclair);
    }
    corps.appendChild(actions);
    const comp = el('a', 'lien', "Retour à la vue d'ensemble de la maison");
    comp.href = 'index.html#vue';
    corps.appendChild(comp);
  }

  /* ================= Résultat final (piece.html?fin) ================= */
  /* Adresse du jeu pour le partage : celle de la page où il est publié (dossier du jeu), quel que soit l'hébergement. */
  const ADRESSE_JEU = /^https?:/.test(location.protocol) ? location.origin + location.pathname.replace(/[^/]*$/, '') : 'https://kleia-solutions.fr/jeu/';
  function ecranFinal() {
    S = null; majBarre();
    const ordre = window.ORDRE_PIECES;
    const maxEt = p => MISSIONS[p] ? MISSIONS[p].missions.length + 1 : 0;
    const total = ordre.reduce((t, p) => t + (SAUV.records[p] || 0), 0);
    /* Le titre se calcule sur les pièces dont les étoiles sont connues (gardées depuis le 13/12), ramenées sur 27 comme dans le jeu actuel. */
    const comptees = ordre.filter(p => SAUV.etoiles[p] != null);
    const etoiles = comptees.reduce((t, p) => t + SAUV.etoiles[p], 0), etoilesMax = comptees.reduce((t, p) => t + maxEt(p), 0);
    /* Le titre n'est donné que si les étoiles de toutes les pièces sont connues (sinon il ne refléterait qu'une partie de la visite). */
    const manquent = ordre.filter(p => MISSIONS[p] && SAUV.etoiles[p] == null).length;
    const niv = etoilesMax && (!manquent || params.has('apercu')) ? window.NIVEAUX.find(x => Math.round(etoiles / etoilesMax * 27) <= x.max) || window.NIVEAUX[window.NIVEAUX.length - 1] : null;

    const corps = cadre(0, niv ? 'Votre bilan' : 'Votre tour de la boîte à IA', null);
    corps.parentNode.querySelector('.mission').textContent = 'Résultat final';
    if (niv) {
      /* Le diplôme se place sous la bulle de Lia, dans la colonne de gauche qui reste à l'écran. */
      const scene = $('#scene'), gauche = el('div', 'colonne-gauche');
      scene.parentNode.insertBefore(gauche, scene);
      gauche.appendChild(scene);
      gauche.appendChild(fabriquerDiplome(niv, total));
    } else corps.appendChild(el('p', 'consigne', `Votre titre s'affichera quand les étoiles des 9 pièces seront comptées : encore ${manquent} pièce${manquent > 1 ? 's' : ''} à jouer ou à rejouer.`));
    dire('lia', niv ? `Félicitations ! Votre niveau : « ${niv.titre.replace(/ !$/, '')} ».` : SAUV.coffre ? 'Voici le bilan de votre visite. Merci d\'être venu·e jusqu\'au bout !' : 'Voici où vous en êtes. Le coffre-fort vous attend encore.');
    if (SAUV.coffre && !calme) { SON.jouer('fanfare'); confettis(); }

    const bilan = el('div', 'bilan trois');
    bilan.appendChild(el('div', '', `<b>${total.toLocaleString('fr-FR')}</b><small>points</small>`));
    bilan.appendChild(el('div', '', `<b>${etoilesMax ? `${etoiles}<span class="sur">/${etoilesMax}</span>` : '–'}</b><small>étoiles</small>`));
    bilan.appendChild(el('div', '', `<b>${nbCles()}<span class="sur">/${NB_CLES}</span></b><small>clés</small>`));
    corps.appendChild(bilan);

    /* Une ligne par pièce : meilleur score, étoiles, lien pour rejouer. */
    corps.appendChild(el('h3', 'sous-titre-fin', 'Pièce par pièce'));
    const liste = el('div', 'pieces-fin');
    ordre.filter(p => MISSIONS[p]).forEach(p => {
      const a = el('a', 'piece-fin');
      a.href = `piece.html?piece=${p}`;
      const n = SAUV.etoiles[p], joue = SAUV.records[p] != null || SAUV.cles[p] || (p === 'coffre' && SAUV.coffre);
      const et = n != null ? Array.from({ length: maxEt(p) }, (_, k) => `<i class="${k < n ? 'on' : ''}">★</i>`).join('') : (joue ? '<small>étoiles non comptées</small>' : '<small>pas encore jouée</small>');
      a.innerHTML = `<span class="nom">${nomPiece(p).nom}</span><span class="et">${et}</span><span class="pts">${joue ? (SAUV.records[p] || 0).toLocaleString('fr-FR') + ' pts' : ''}</span><span class="re">${joue ? 'Rejouer' : 'Jouer'}</span>`;
      liste.appendChild(a);
    });
    corps.appendChild(liste);
    if (comptees.length < ordre.filter(p => SAUV.records[p] != null).length) corps.appendChild(el('p', 'raccourci', 'Les étoiles des pièces jouées avant le 13/12 ne sont pas comptées : rejouez-les pour obtenir votre titre.'));

    /* Le carnet complet : toutes les cartes des pièces terminées, à ouvrir pour copier le prompt. */
    const cartes = [];
    ordre.forEach(p => { if (SAUV.cles[p] || (p === 'coffre' && SAUV.coffre)) (PIECES[p].cartes || []).forEach(c => cartes.push([p, c])); });
    corps.appendChild(el('h3', 'sous-titre-fin', `Votre carnet : ${cartes.length} carte${cartes.length > 1 ? 's' : ''}`));
    corps.appendChild(el('p', 'consigne', 'Ouvrez une carte pour copier son prompt, prêt à coller dans ChatGPT, Claude ou Gemini.'));
    if (cartes.length) {
      const pdf = el('button', 'gros', 'Enregistrer mon carnet en PDF'); pdf.type = 'button';
      pdf.addEventListener('click', () => imprimer(cartes, niv, total));
      corps.appendChild(pdf);
      corps.appendChild(el('p', 'raccourci', 'La fenêtre d\'impression s\'ouvre : choisissez "Enregistrer en PDF".'));
    }
    const carnet = el('div', 'carnet-fin');
    cartes.forEach(([p, c]) => {
      const d = el('details', 'carte-fin');
      d.appendChild(el('summary', '', `<small>${nomPiece(p).nom}</small>${selon(c.titre)}`));
      d.appendChild(contenuCarte(c, true));
      carnet.appendChild(d);
    });
    corps.appendChild(carnet);

    /* Partager mon score : un texte prêt à coller. */
    corps.appendChild(el('h3', 'sous-titre-fin', 'Partager mon score'));
    const texte = `J'ai fait le tour de La boîte à IA : ${total.toLocaleString('fr-FR')} points, ${nbCles()} clés sur ${NB_CLES}${niv ? `, et le titre « ${niv.titre.replace(/ !$/, '')} »` : ''}. Un jeu pour apprendre à travailler avec l'IA, pièce par pièce. À vous de jouer : ${ADRESSE_JEU}`;
    const zoneTexte = el('p', 'texte-partage'); zoneTexte.textContent = texte;
    corps.appendChild(zoneTexte);
    const actions = el('div', 'actions');
    const note = el('p', 'raccourci');
    if (niv) {
      /* L'image du diplôme, partagée avec le message. */
      const apercu = el('img', 'apercu-diplome'); apercu.alt = `Diplôme de la boîte à IA : ${niv.titre}`;
      corps.insertBefore(apercu, zoneTexte);
      let fichier = null, url = '';
      imageDiplome(niv, total).then(canvas => {
        url = canvas.toDataURL('image/png'); apercu.src = url;
        canvas.toBlob(b => { fichier = new File([b], 'diplome-boite-a-ia.png', { type: 'image/png' }); });
      });
      const telecharger = () => { const a = el('a'); a.href = url; a.download = 'diplome-boite-a-ia.png'; document.body.appendChild(a); a.click(); a.remove(); };
      const bPart = el('button', 'gros', 'Partager mon diplôme'); bPart.type = 'button';
      bPart.addEventListener('click', () => {
        /* Téléphone : le panneau de partage (WhatsApp, LinkedIn...) avec l'image. Ordinateur : texte copié + image enregistrée. */
        if (fichier && matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [fichier] })) {
          navigator.share({ files: [fichier], title: 'La boîte à IA', text: texte }).catch(() => {});
        } else {
          /* Pas de partage d'image possible ici (ordinateur) : le texte est copié et l'image enregistrée. */
          (navigator.clipboard ? navigator.clipboard.writeText(texte) : Promise.reject()).catch(() => {});
          telecharger();
          note.textContent = "Le texte est copié et l'image du diplôme enregistrée dans vos téléchargements : collez le texte dans votre publication, puis ajoutez l'image.";
        }
      });
      actions.appendChild(bPart);
      const bImg = el('button', 'gros clair', "Télécharger l'image"); bImg.type = 'button';
      bImg.addEventListener('click', telecharger);
      actions.appendChild(bImg);
    }
    const bCopier = el('button', niv ? 'gros clair' : 'gros', 'Copier le texte'); bCopier.type = 'button';
    bCopier.addEventListener('click', () => copier(texte, bCopier, 'Texte copié !'));
    actions.appendChild(bCopier);
    if (!niv && navigator.share) {
      const bPart = el('button', 'gros clair', 'Partager…'); bPart.type = 'button';
      bPart.addEventListener('click', () => navigator.share({ title: 'La boîte à IA', text: texte }).catch(() => {}));
      actions.appendChild(bPart);
    }
    corps.appendChild(actions);
    corps.appendChild(note);
  }

  /* L'image du diplôme (1200 x 630, le format des images de publication LinkedIn), dessinée dans le navigateur. */
  async function imageDiplome(niv, total) {
    try { await Promise.all(['800 80px "DM Sans"', '700 26px "DM Sans"', '400 30px "DM Sans"'].map(f => document.fonts.load(f))); } catch (e) { /* police de secours */ }
    const W = 1200, H = 630, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d'), POL = '"DM Sans","Segoe UI",sans-serif';
    const OR = '#c9a227', PRUNE = '#272030', MAUVE = '#6f6376';
    const fond = x.createLinearGradient(0, 0, W, H); fond.addColorStop(0, '#fffaf0'); fond.addColorStop(1, '#f7edcf');
    x.fillStyle = fond; x.fillRect(0, 0, W, H);
    const cadreArrondi = (m, r, ep) => { x.lineWidth = ep; x.strokeStyle = OR; x.beginPath(); x.roundRect(m, m, W - 2 * m, H - 2 * m, r); x.stroke(); };
    cadreArrondi(22, 26, 4); cadreArrondi(34, 18, 1.5);
    const centre = (t, y, police, coul, espace) => { x.font = police; x.fillStyle = coul; x.textAlign = 'center'; if ('letterSpacing' in x) x.letterSpacing = espace || '0px'; x.fillText(t, W / 2, y); if ('letterSpacing' in x) x.letterSpacing = '0px'; };
    centre('DIPLÔME DE LA BOÎTE À IA', 96, `800 24px ${POL}`, OR, '6px');
    /* Médaille */
    const mx = W / 2, my = 160;
    x.fillStyle = '#a5706f'; x.beginPath(); x.moveTo(mx - 16, my + 26); x.lineTo(mx - 30, my + 82); x.lineTo(mx - 10, my + 70); x.lineTo(mx + 2, my + 86); x.lineTo(mx + 6, my + 30); x.fill();
    x.fillStyle = '#c79a99'; x.beginPath(); x.moveTo(mx + 16, my + 26); x.lineTo(mx + 30, my + 82); x.lineTo(mx + 10, my + 70); x.lineTo(mx - 2, my + 86); x.lineTo(mx - 6, my + 30); x.fill();
    x.fillStyle = OR; x.beginPath(); x.arc(mx, my, 44, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#e6c65a'; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(mx, my, 34, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 22, a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(mx + r * Math.cos(a), my + r * Math.sin(a)); }
    x.fill();
    const rang = window.NIVEAUX.indexOf(niv);
    centre(`Niveau atteint : ${rang + 1} sur ${window.NIVEAUX.length}`, 290, `700 24px ${POL}`, MAUVE);
    /* Titre : aussi grand que possible sur la largeur. */
    let taille = 86; x.font = `800 ${taille}px ${POL}`;
    while (x.measureText(niv.titre).width > 1000 && taille > 40) { taille -= 2; x.font = `800 ${taille}px ${POL}`; }
    centre(niv.titre, 376, `800 ${taille}px ${POL}`, PRUNE);
    centre(niv.texte, 428, `italic 400 28px ${POL}`, PRUNE);
    /* Échelle des 5 niveaux */
    x.font = `700 19px ${POL}`;
    const noms = window.NIVEAUX.map(n => n.titre.replace(/ !$/, '')), larg = noms.map(t => x.measureText(t).width + 30), gap = 10;
    let px = (W - larg.reduce((a, b) => a + b, 0) - gap * (noms.length - 1)) / 2;
    noms.forEach((t, k) => {
      x.beginPath(); x.roundRect(px, 470, larg[k], 38, 19);
      if (k === rang) { x.fillStyle = OR; x.fill(); } else { x.fillStyle = '#fff'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = k < rang ? OR : '#e2dcd6'; x.stroke(); }
      x.fillStyle = k === rang ? '#fff' : k < rang ? OR : '#b9b0bd'; x.textAlign = 'center'; x.fillText(t, px + larg[k] / 2, 496);
      px += larg[k] + gap;
    });
    const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    centre(`${nbCles()} clés sur ${NB_CLES} · ${total.toLocaleString('fr-FR')} points · délivré le ${date}`, 560, `500 20px ${POL}`, MAUVE);
    return c;
  }
  /* Le diplôme : le niveau atteint, mis en valeur, avec l'échelle des 5 niveaux. */
  const MEDAILLE = '<svg viewBox="0 0 64 80" aria-hidden="true"><path d="M20 44 12 78l14-8 8 10 4-34z" fill="#a5706f"/><path d="M44 44l8 34-14-8-8 10-4-34z" fill="#c79a99"/><circle cx="32" cy="30" r="26" fill="#c9a227"/><circle cx="32" cy="30" r="20" fill="#e6c65a" stroke="#fff" stroke-width="2"/><path d="m32 16 4.1 8.6 9.4 1.2-6.9 6.5 1.8 9.3L32 37l-8.4 4.6 1.8-9.3-6.9-6.5 9.4-1.2z" fill="#fff"/></svg>';
  function fabriquerDiplome(niv, total) {
    const d = el('div', 'diplome');
    const rang = window.NIVEAUX.indexOf(niv);
    const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    d.innerHTML = `<p class="d-entete">Diplôme de la boîte à IA</p>
      <div class="d-medaille">${MEDAILLE}</div>
      <p class="d-niveau">Niveau atteint : ${rang + 1} sur ${window.NIVEAUX.length}</p>
      <h3 class="d-titre">${niv.titre}</h3>
      <p class="d-texte">${niv.texte}</p>
      <ol class="d-echelle">${window.NIVEAUX.map((n, k) => `<li class="${k < rang ? 'passe' : k === rang ? 'atteint' : ''}">${n.titre.replace(/ !$/, '')}</li>`).join('')}</ol>
      <p class="d-pied">${nbCles()} clés sur ${NB_CLES} · ${total.toLocaleString('fr-FR')} points · délivré le ${date}</p>`;
    return d;
  }
  /* Le contenu d'une carte du carnet, complet comme dans le jeu actuel. */
  function contenuCarte(c, avecBouton) {
    const f = document.createDocumentFragment();
    const para = (titre, t) => { const p = el('p', '', `<b>${titre}</b> `); p.appendChild(document.createTextNode(t)); f.appendChild(p); };
    if (c.aFaire) para('À faire :', selon(c.aFaire));
    if (c.questions) {
      f.appendChild(el('p', '', `<b>${c.titreQuestions || 'Les questions'} :</b>`));
      const ol = el('ol', 'questions-carte');
      selon(c.questions).forEach(q => { const li = el('li'); li.textContent = q; ol.appendChild(li); });
      f.appendChild(ol);
    }
    if (c.prompt) {
      f.appendChild(el('p', '', `<b>${c.titrePrompt || 'À copier'} :</b>`));
      const pre = el('pre'); pre.textContent = selon(c.prompt); f.appendChild(pre);
      if (avecBouton) {
        const b = el('button', 'copier', 'Copier le prompt'); b.type = 'button';
        b.addEventListener('click', () => copier(selon(c.prompt), b, 'Prompt copié !'));
        f.appendChild(b);
      }
    }
    if (c.plus) f.appendChild(el('p', '', selon(c.plus)));
    if (c.voir) para('Vous devez voir :', selon(c.voir));
    if (c.limite) para('La limite :', selon(c.limite));
    return f;
  }
  /* Enregistrer en PDF : une zone faite pour l'impression (diplôme en première page, puis les cartes). */
  function imprimer(cartes, niv, total) {
    let z = document.getElementById('impression');
    if (!z) { z = el('div'); z.id = 'impression'; document.body.appendChild(z); }
    z.innerHTML = '';
    if (niv) z.appendChild(fabriquerDiplome(niv, total));
    z.appendChild(el('h1', '', 'Mon carnet de la boîte à IA'));
    z.appendChild(el('p', 'intro', `${cartes.length} carte${cartes.length > 1 ? 's' : ''} à garder près de votre clavier.`));
    cartes.forEach(([p, c]) => {
      const d = el('div', 'carte-imp');
      d.appendChild(el('p', 'origine', nomPiece(p).nom));
      d.appendChild(el('h3', '', selon(c.titre)));
      d.appendChild(contenuCarte(c, false));
      z.appendChild(d);
    });
    window.print();
  }
  /* Copie dans le presse-papiers ; le bouton dit que c'est fait. */
  function copier(t, b, ok) {
    const avant = b.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(
      () => { b.textContent = ok; SON.jouer('pop'); setTimeout(() => { b.textContent = avant; }, 2000); },
      () => { b.textContent = 'Sélectionnez le texte pour le copier'; });
  }

  /* ================= Défi éclair : des paires mot / définition, en 30 secondes ================= */
  function defiEclair() {
    const DUREE = 30;
    const s = etape(M.eclair), paires = selon(s.paires), mots = paires.map(p => p[0]);
    let file = [], score = 0, serie = 0, fin = Date.now() + DUREE * 1000, tId = null, fini = false;
    dire('lia', 'Le plus de bonnes réponses possible en 30 secondes !', 3000);
    const corps = cadre(0, 'Défi éclair', 'Quel mot correspond à cette définition ? Une erreur coûte 3 secondes.');
    const chrono = el('div', 'chrono', '<i></i>'), jauge = chrono.firstChild;
    const scoreEl = el('p', 'compte', '');
    const def = el('div', 'definition');
    const choix = el('div', 'choix4');
    corps.appendChild(chrono); corps.appendChild(scoreEl); corps.appendChild(def); corps.appendChild(choix);
    const majScore = () => { scoreEl.textContent = `${score} bonne${score > 1 ? 's' : ''} réponse${score > 1 ? 's' : ''}${serie >= 3 ? ` · série ×${serie}` : ''}`; };
    const suivante = () => {
      if (!file.length) file = melange(paires);
      const [mot, definition] = file.pop();
      def.textContent = definition;
      choix.innerHTML = '';
      melange([mot].concat(melange(mots.filter(x => x !== mot)).slice(0, 3))).forEach(x => {
        const b = el('button', 'gros clair', x);
        b.type = 'button';
        b.addEventListener('click', () => {
          if (fini) return;
          if (x === mot) { score++; serie++; SON.jouer('pop'); plus(b, '+1'); suivante(); }
          else { serie = 0; fin -= 3000; SON.jouer('rate'); b.classList.add('faux'); b.disabled = true; flash(false); }
          majScore();
        });
        choix.appendChild(b);
      });
    };
    const terminer = () => {
      fini = true; clearInterval(tId);
      const record = score > (SAUV.eclair[id] || 0);
      if (record) { SAUV.eclair[id] = score; sauver(); confettis(); }
      SON.jouer(record ? 'fanfare' : 'reussi');
      corps.innerHTML = '';
      corps.appendChild(el('div', 'bilan', `<div><b>${score}</b><small>bonnes réponses</small></div><div><b>${SAUV.eclair[id]}</b><small>${record ? '<span class="record">nouveau record !</span>' : 'votre record'}</small></div>`));
      if (s.apres) corps.appendChild(el('p', 'consigne', s.apres));
      const actions = el('div', 'actions');
      const re = el('button', 'gros', 'Encore une fois'); re.type = 'button'; re.addEventListener('click', defiEclair);
      const retour = el('button', 'gros clair', 'Retour au bilan'); retour.type = 'button'; retour.addEventListener('click', () => (S ? ecranFin(false) : ecranEntree()));
      actions.appendChild(re); actions.appendChild(retour);
      corps.appendChild(actions);
      setTimeout(() => re.focus({ preventScroll: true }), 50);
    };
    const tic = () => {
      const reste = Math.max(0, fin - Date.now());
      jauge.style.width = (reste / (DUREE * 1000) * 100) + '%';
      if (reste <= 0) terminer();
    };
    majScore(); suivante();
    tId = setInterval(tic, 100);
  }

  /* ---------- Son ---------- */
  const bSon = $('#boutonSon');
  const majSon = () => {
    const on = SON.actif();
    bSon.innerHTML = on ? ICONE_SON : ICONE_MUET;
    bSon.setAttribute('aria-pressed', String(on));
    bSon.setAttribute('aria-label', on ? 'Couper le son' : 'Remettre le son');
    bSon.title = on ? 'Couper le son' : 'Remettre le son';
  };
  bSon.addEventListener('click', () => { SON.basculer(); majSon(); });

  /* ---------- Départ ---------- */
  majSon();
  poserDecor();
  if (FINAL) ecranFinal(); else ecranEntree();
})();
