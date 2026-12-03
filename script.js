/* =====================================================================
   PORTFOLIO 2026 — HERMANN GBOHO
   Script unique, partagé par toutes les pages du site.
   ===================================================================== */
(() => {
    const $ = (sel, el = document) => el.querySelector(sel);
    const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
    const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const avecSouris = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const racine = document.documentElement;

    /* ---------------------------------------------------------------
       A. Mode jour / nuit
          Le choix est gardé dans le navigateur du visiteur (localStorage).
          Un petit script dans le <head> l'applique avant l'affichage
          pour éviter un flash de la mauvaise couleur.
    --------------------------------------------------------------- */
    const boutonTheme = $('#theme-bascule');
    const metaCouleur = $('meta[name="theme-color"]');
    const themeActuel = () => (racine.getAttribute('data-theme') === 'clair' ? 'clair' : 'sombre');
    const majBoutonTheme = () => {
        const clair = themeActuel() === 'clair';
        if (metaCouleur) metaCouleur.setAttribute('content', clair ? '#F8F8F8' : '#000000');
        if (!boutonTheme) return;
        boutonTheme.setAttribute('aria-label', clair ? 'Passer en mode nuit' : 'Passer en mode jour');
        boutonTheme.title = clair ? 'Mode nuit' : 'Mode jour';
    };
    const appliquerTheme = (theme) => {
        // Le temps du changement, on coupe les petites transitions de couleur pour un passage net
        racine.classList.add('sans-transition');
        if (theme === 'clair') racine.setAttribute('data-theme', 'clair');
        else racine.removeAttribute('data-theme');
        requestAnimationFrame(() => requestAnimationFrame(() => racine.classList.remove('sans-transition')));
        try { localStorage.setItem('hg-theme', theme); } catch (e) { /* navigation privée : tant pis */ }
        majBoutonTheme();
    };
    majBoutonTheme();
    if (boutonTheme) {
        boutonTheme.addEventListener('click', () => {
            const suivant = themeActuel() === 'clair' ? 'sombre' : 'clair';
            // Navigateurs récents : la nouvelle couleur s'ouvre en cercle depuis le bouton
            if (!document.startViewTransition || mouvementReduit) { appliquerTheme(suivant); return; }
            const r = boutonTheme.getBoundingClientRect();
            const x = r.left + r.width / 2;
            const y = r.top + r.height / 2;
            const rayon = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
            const transition = document.startViewTransition(() => appliquerTheme(suivant));
            transition.ready.then(() => {
                racine.animate(
                    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rayon}px at ${x}px ${y}px)`] },
                    { duration: 650, easing: 'cubic-bezier(.16, 1, .3, 1)', pseudoElement: '::view-transition-new(root)' }
                );
            }).catch(() => {});
        });
    }

    /* ---------------------------------------------------------------
       B. Curseur personnalisé (ordinateur avec souris uniquement)
          Un point qui suit la souris + un anneau qui le rattrape en douceur.
          - lien ou bouton            → l'anneau grossit
          - élément avec data-curseur → disque orange avec le mot indiqué
          - fond orange               → le curseur passe au noir
          - photo                     → grand anneau blanc, comme une lampe
          - champ de saisie, vidéo    → curseur normal du système
    --------------------------------------------------------------- */
    let boiteCurseur = null;
    if (avecSouris && !mouvementReduit) {
        boiteCurseur = document.createElement('div');
        boiteCurseur.className = 'curseur';
        boiteCurseur.setAttribute('aria-hidden', 'true');
        boiteCurseur.innerHTML = '<div class="curseur-anneau"><span></span></div><div class="curseur-point"></div>';
        document.body.append(boiteCurseur);
        racine.classList.add('curseur-actif');

        const point = $('.curseur-point', boiteCurseur);
        const anneau = $('.curseur-anneau', boiteCurseur);
        const mot = $('span', anneau);
        const ZONES_ORANGE = '.a-propos, .appel, .projet-panneau, .bandeau, .menu.active, .pastille-mail, .suite, .bouton-plein, .filtre[aria-pressed="true"], .hero-annee';
        const LIENS = 'a, button, label, summary, [role="button"]';
        const SAISIE = 'input, textarea, select, video';
        const PHOTOS = '.portrait, .contact-portrait';
        let x = 0, y = 0, ax = 0, ay = 0, enCours = false;

        const placer = (el, px, py) => { el.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%)`; };
        const suivre = () => {
            ax += (x - ax) * 0.2;
            ay += (y - ay) * 0.2;
            placer(anneau, ax, ay);
            if (Math.abs(x - ax) + Math.abs(y - ay) > 0.1) requestAnimationFrame(suivre);
            else enCours = false;
        };
        document.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            x = e.clientX; y = e.clientY;
            placer(point, x, y);
            if (!boiteCurseur.classList.contains('visible')) { ax = x; ay = y; boiteCurseur.classList.add('visible'); }
            if (!enCours) { enCours = true; requestAnimationFrame(suivre); }
        }, { passive: true });
        const analyser = (cible) => {
            if (!(cible instanceof Element)) return;
            const saisie = cible.closest(SAISIE);
            const libelle = saisie ? null : cible.closest('[data-curseur]');
            const lien = saisie || libelle ? null : cible.closest(LIENS);
            boiteCurseur.classList.toggle('sur-saisie', Boolean(saisie));
            boiteCurseur.classList.toggle('sur-libelle', Boolean(libelle));
            boiteCurseur.classList.toggle('sur-lien', Boolean(lien));
            const photo = cible.closest(PHOTOS);
            boiteCurseur.classList.toggle('sur-photo', Boolean(photo));
            boiteCurseur.classList.toggle('sur-orange', !photo && Boolean(cible.closest(ZONES_ORANGE)));
            if (libelle) mot.textContent = libelle.dataset.curseur;
        };
        document.addEventListener('mouseover', (e) => analyser(e.target));
        // Pendant le défilement la page bouge sous la souris : on revérifie ce qu'il y a dessous
        let verifPrevue = false;
        window.addEventListener('scroll', () => {
            if (verifPrevue || !boiteCurseur.classList.contains('visible')) return;
            verifPrevue = true;
            requestAnimationFrame(() => { verifPrevue = false; analyser(document.elementFromPoint(x, y)); });
        }, { passive: true });
        document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) boiteCurseur.classList.remove('visible'); });
        document.addEventListener('pointerdown', () => boiteCurseur.classList.add('appui'));
        document.addEventListener('pointerup', () => boiteCurseur.classList.remove('appui'));
    }

    /* ---------------------------------------------------------------
       1. Menu mobile (bouton hamburger)
    --------------------------------------------------------------- */
    const menuHamburger = $('#menu_humberger');
    const menu = $('#menu');
    if (menuHamburger && menu) {
        const ouvrir = (ouvert) => {
            menu.classList.toggle('active', ouvert);
            menuHamburger.classList.toggle('active', ouvert);
            document.body.classList.toggle('menu-ouvert', ouvert);
            menuHamburger.setAttribute('aria-expanded', String(ouvert));
            menuHamburger.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
        };
        menuHamburger.addEventListener('click', () => ouvrir(!menu.classList.contains('active')));
        $$('a', menu).forEach((lien) => lien.addEventListener('click', () => ouvrir(false)));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && menu.classList.contains('active')) { ouvrir(false); menuHamburger.focus(); }
        });
    }

    /* ---------------------------------------------------------------
       2. Barre de navigation : fond noir dès qu'on fait défiler
    --------------------------------------------------------------- */
    const navbar = $('#nav-bar');
    const majNavbar = () => navbar && navbar.classList.toggle('active', window.scrollY > 40);
    window.addEventListener('scroll', majNavbar, { passive: true });
    majNavbar();

    /* ---------------------------------------------------------------
       3. Compteurs animés (section À propos)
    --------------------------------------------------------------- */
    const compteurs = $$('[data-compteur]');
    if (compteurs.length && 'IntersectionObserver' in window && !mouvementReduit) {
        const animer = (el) => {
            const cible = Number(el.dataset.compteur);
            const suffixe = el.dataset.suffixe || '';
            const debut = performance.now();
            const duree = 1600;
            const etape = (t) => {
                const p = Math.min(1, (t - debut) / duree);
                el.textContent = Math.round(cible * (1 - Math.pow(1 - p, 3))) + suffixe;
                if (p < 1) requestAnimationFrame(etape);
            };
            requestAnimationFrame(etape);
        };
        const observateur = new IntersectionObserver((entrees) => {
            entrees.forEach((entree) => {
                if (entree.isIntersecting) { animer(entree.target); observateur.unobserve(entree.target); }
            });
        }, { threshold: 0.6 });
        compteurs.forEach((el) => { el.textContent = '0' + (el.dataset.suffixe || ''); observateur.observe(el); });
    }

    /* ---------------------------------------------------------------
       4. Filtres de la grille de projets (accueil)
    --------------------------------------------------------------- */
    const filtres = $$('.filtre');
    const cartes = $$('.carte');
    const compte = $('#compte-projets');
    filtres.forEach((bouton) => {
        bouton.addEventListener('click', () => {
            const categorie = bouton.dataset.filtre;
            filtres.forEach((f) => f.setAttribute('aria-pressed', String(f === bouton)));
            let visibles = 0;
            cartes.forEach((carte) => {
                const garder = categorie === 'tous' || carte.dataset.cat === categorie;
                carte.hidden = !garder;
                if (garder) visibles += 1;
            });
            if (compte) compte.textContent = visibles + (visibles > 1 ? ' projets' : ' projet');
        });
    });

    /* ---------------------------------------------------------------
       5. Visionneuse d'images (pages projet)
    --------------------------------------------------------------- */
    const visionneuse = $('#visionneuse');
    if (visionneuse && typeof visionneuse.showModal === 'function') {
        const vignettes = $$('.galerie-item button');
        const image = $('img', visionneuse);
        const legende = $('figcaption', visionneuse);
        let index = 0;
        const afficher = (i) => {
            index = (i + vignettes.length) % vignettes.length;
            const v = vignettes[index];
            image.src = v.dataset.src;
            image.alt = v.dataset.legende;
            legende.textContent = `${v.dataset.legende} — ${index + 1} / ${vignettes.length}`;
        };
        vignettes.forEach((v, i) => v.addEventListener('click', () => {
            afficher(i);
            visionneuse.showModal();
            if (boiteCurseur) visionneuse.append(boiteCurseur);   // sinon le curseur resterait caché derrière
        }));
        $('.v-prec', visionneuse).addEventListener('click', () => afficher(index - 1));
        $('.v-suiv', visionneuse).addEventListener('click', () => afficher(index + 1));
        $('.v-fermer', visionneuse).addEventListener('click', () => visionneuse.close());
        visionneuse.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') afficher(index - 1);
            if (e.key === 'ArrowRight') afficher(index + 1);
        });
        // Un clic à côté de l'image ferme la visionneuse
        visionneuse.addEventListener('click', (e) => {
            if (e.target === visionneuse || e.target.tagName === 'FIGURE') visionneuse.close();
        });
        visionneuse.addEventListener('close', () => {
            if (boiteCurseur) document.body.append(boiteCurseur);
            if (vignettes[index]) vignettes[index].focus();
        });
        if (vignettes.length < 2) { $('.v-prec', visionneuse).hidden = true; $('.v-suiv', visionneuse).hidden = true; }
    }

    /* ---------------------------------------------------------------
       6. Formulaire de contact : envoi au serveur PHP (api/message.php)
          Le message est enregistré dans la base et apparaît dans l'espace Admin.
    --------------------------------------------------------------- */
    const formulaire = $('#formulaire-contact');
    if (formulaire) {
        const note = $('#formulaire-note');
        const bouton = $('button[type="submit"]', formulaire);
        const EMAIL_SECOURS = 'hermanngboho8@gmail.com';
        const REGLES = {
            nom: (v) => (v.length >= 2 ? '' : 'Indiquez votre nom.'),
            email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Indiquez une adresse email valide.'),
            message: (v) => (v.length >= 10 ? '' : 'Votre message doit contenir au moins 10 caractères.'),
        };

        const afficherNote = (texte, type) => {
            note.textContent = texte;
            note.classList.toggle('alerte', type === 'erreur');
            note.classList.toggle('succes', type === 'succes');
        };
        const marquerChamp = (nom, erreur) => {
            const champ = formulaire.elements[nom];
            const zone = $('#erreur-' + nom);
            champ.closest('.champ').classList.toggle('erreur', Boolean(erreur));
            champ.setAttribute('aria-invalid', String(Boolean(erreur)));
            if (zone) zone.textContent = erreur || '';
            if (erreur) champ.setAttribute('aria-describedby', 'erreur-' + nom);
        };
        const secours = () => {
            note.innerHTML = '';
            note.append("L'envoi n'a pas abouti. Écrivez-moi directement à ");
            const lien = document.createElement('a');
            lien.href = 'mailto:' + EMAIL_SECOURS;
            lien.textContent = EMAIL_SECOURS;
            note.append(lien, '.');
            note.classList.add('alerte');
        };

        // Retour d'un envoi sans JavaScript (contact.html?envoye=1 ou ?erreur=…)
        const params = new URLSearchParams(window.location.search);
        if (params.has('envoye')) afficherNote('Merci, votre message est bien envoyé. Je vous réponds par email au plus vite.', 'succes');
        if (params.has('erreur')) afficherNote(params.get('erreur'), 'erreur');

        formulaire.addEventListener('submit', async (e) => {
            e.preventDefault();
            let premierInvalide = null;
            Object.entries(REGLES).forEach(([nom, regle]) => {
                const erreur = regle(formulaire.elements[nom].value.trim());
                marquerChamp(nom, erreur);
                if (erreur && !premierInvalide) premierInvalide = formulaire.elements[nom];
            });
            if (premierInvalide) {
                afficherNote('Vérifiez les champs en rouge.', 'erreur');
                premierInvalide.focus();
                return;
            }

            bouton.disabled = true;
            bouton.textContent = 'Envoi en cours…';
            afficherNote('', '');
            try {
                const reponse = await fetch(formulaire.action, {
                    method: 'POST',
                    body: new FormData(formulaire),
                    headers: { Accept: 'application/json' },
                });
                const donnees = await reponse.json();
                if (donnees.ok) {
                    formulaire.reset();
                    afficherNote(donnees.message, 'succes');
                } else {
                    Object.entries(donnees.erreurs || {}).forEach(([nom, texte]) => marquerChamp(nom, texte));
                    afficherNote(donnees.message, 'erreur');
                }
            } catch (erreur) {
                // Site ouvert sans serveur PHP (fichier local, hébergement statique…)
                secours();
            } finally {
                bouton.disabled = false;
                bouton.textContent = 'Envoyer le message';
            }
        });
    }

    /* ---------------------------------------------------------------
       7. Hero : « PORTFOLIO 2026 » change de couleur sous le curseur
          Chaque lettre reçoit une valeur --p entre 0 et 1 selon sa distance
          au curseur ; le CSS s'en sert pour mélanger blanc (ou noir) et orange.
          Au toucher ou au clic, une vague orange traverse le mot.
    --------------------------------------------------------------- */
    const heroMot = $('.hero-mot');
    if (heroMot) {
        const hero = heroMot.closest('.hero');
        const lettres = $$('.lettres span', heroMot);
        // L'animation d'entrée des lettres dure environ 1,6 s : ensuite elles deviennent interactives
        setTimeout(() => hero.classList.add('hero-pret'), mouvementReduit ? 0 : 1700);

        if (avecSouris) {
            let boites = [];
            let mx = -1e4, my = -1e4, prevu = false;
            const mesurer = () => { boites = lettres.map((l) => l.getBoundingClientRect()); };
            const colorer = () => {
                prevu = false;
                if (!boites.length) mesurer();
                const rayon = (boites[0] ? boites[0].height : 120) * 1.25;
                lettres.forEach((lettre, i) => {
                    const b = boites[i];
                    const d = Math.hypot(mx - (b.left + b.width / 2), (my - (b.top + b.height / 2)) * 1.3);
                    let p = Math.min(1, Math.max(0, (1 - d / rayon - 0.15) / 0.55));
                    p = p * p * (3 - 2 * p);   // adoucit le passage entre couleur de base et orange
                    lettre.style.setProperty('--p', p.toFixed(3));
                });
            };
            hero.addEventListener('pointermove', (e) => {
                if (e.pointerType !== 'mouse' || !hero.classList.contains('hero-pret')) return;
                mx = e.clientX; my = e.clientY;
                if (!prevu) { prevu = true; requestAnimationFrame(colorer); }
            }, { passive: true });
            hero.addEventListener('pointerleave', () => { mx = -1e4; my = -1e4; requestAnimationFrame(colorer); });
            const oublier = () => { boites = []; };
            window.addEventListener('scroll', oublier, { passive: true });
            window.addEventListener('resize', oublier);
        }

        heroMot.addEventListener('click', () => {
            if (!hero.classList.contains('hero-pret')) return;
            heroMot.classList.remove('vague');
            void heroMot.offsetWidth;          // relance l'animation même si on clique vite
            heroMot.classList.add('vague');
        });
        heroMot.addEventListener('animationend', (e) => {
            if (e.animationName === 'vague' && e.target === lettres[lettres.length - 1]) heroMot.classList.remove('vague');
        });
    }

    /* ---------------------------------------------------------------
       8. Photo : la lumière suit le curseur
          Le CSS assombrit la photo au repos et l'éclaire au survol ;
          ici on déplace le halo (--lx, --ly) sous la souris.
    --------------------------------------------------------------- */
    $$('.portrait, .contact-portrait').forEach((figure) => {
        const photo = $('img', figure);
        if (!photo) return;
        figure.addEventListener('pointermove', (e) => {
            const b = photo.getBoundingClientRect();
            figure.style.setProperty('--lx', (((e.clientX - b.left) / b.width) * 100).toFixed(1) + '%');
            figure.style.setProperty('--ly', (((e.clientY - b.top) / b.height) * 100).toFixed(1) + '%');
        }, { passive: true });
    });

    /* ---------------------------------------------------------------
       9. Année du pied de page
    --------------------------------------------------------------- */
    $$('[data-annee]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
