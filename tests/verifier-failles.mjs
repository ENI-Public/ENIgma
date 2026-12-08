#!/usr/bin/env node
// ============================================================================
//  ENIgma — vérification automatique des failles (outil FORMATEUR / CI)
//
//  Usage (depuis la racine du dépôt, ENIgma lancée avec docker compose) :
//    node tests/verifier-failles.mjs                    → attend une ENIgma VULNÉRABLE (version élèves)
//    node tests/verifier-failles.mjs --attendu=corrige  → attend une ENIgma CORRIGÉE (version formateurs)
//  Options :
//    --url=http://127.0.0.1:3000   URL de l'application
//    --sans-docker                 ignore les vérifications qui passent par docker compose (base, npm, crash)
//
//  Chaque contrôle « faille » renvoie true si la faille est présente.
//  Les contrôles « non-régression » doivent réussir dans les deux modes.
//  Code de sortie 0 si tout est conforme à l'attendu, 1 sinon.
// ============================================================================

import {execSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map(a => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
}));
const BASE = (args.url || 'http://127.0.0.1:3000').replace(/\/$/, '');
const ATTENDU = args.attendu === 'corrige' ? 'corrige' : 'vulnerable';
const AVEC_DOCKER = !args['sans-docker'];
const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const suffixe = Date.now().toString(36);
const ELEVE = {username: `eleve_${suffixe}`, password: 'Ateliers-ENIgma-2027!'};

// ---------------------------------------------------------------------------
//  Outils HTTP (cookies gérés à la main, redirections non suivies)
// ---------------------------------------------------------------------------
function cookieDe(reponse) {
    const brut = reponse.headers.getSetCookie?.() ?? [];
    return brut.length ? brut[0] : null;
}

function valeurCookie(setCookie) {
    return setCookie ? setCookie.split(';')[0] : null;
}

async function requete(methode, chemin, {cookie, formulaire} = {}) {
    const options = {method: methode, redirect: 'manual', headers: {}};
    if (cookie) options.headers.cookie = cookie;
    if (formulaire) {
        options.headers['content-type'] = 'application/x-www-form-urlencoded';
        options.body = new URLSearchParams(formulaire).toString();
    }
    const reponse = await fetch(BASE + chemin, options);
    const texte = await reponse.text();
    return {statut: reponse.status, entetes: reponse.headers, setCookie: cookieDe(reponse), texte};
}

async function connexion(username, password) {
    const page = await requete('GET', '/login');
    const cookieInitial = valeurCookie(page.setCookie);
    const r = await requete('POST', '/login', {cookie: cookieInitial, formulaire: {username, password}});
    const reussie = r.statut >= 300 && r.statut < 400 && /dashboard/.test(r.entetes.get('location') || '');
    const cookieFinal = valeurCookie(r.setCookie) || cookieInitial;
    return {reussie, cookieInitial, cookieFinal, reponse: r};
}

function docker(commande) {
    return execSync(`docker compose ${commande}`, {cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
}

function sql(requeteSql) {
    return docker(`exec -T db mysql -uenigma -penigma -N -B enigma -e "${requeteSql}"`).trim();
}

async function attendreApplication(secondes = 60) {
    for (let i = 0; i < secondes; i++) {
        try {
            if ((await fetch(BASE + '/')).ok) return true;
        } catch { /* pas encore prête */ }
        await new Promise(r => setTimeout(r, 1000));
    }
    return false;
}

// ---------------------------------------------------------------------------
//  Contrôles
// ---------------------------------------------------------------------------
const nonRegression = [
    ['Accueil accessible', async () => (await requete('GET', '/')).statut === 200],
    ['Inscription d\'un compte légitime', async () => {
        const r = await requete('POST', '/register', {formulaire: {...ELEVE, confirmPassword: ELEVE.password}});
        return r.statut < 500;
    }],
    ['Connexion légitime', async () => (await connexion(ELEVE.username, ELEVE.password)).reussie],
    ['Mauvais mot de passe refusé', async () => !(await connexion(ELEVE.username, 'mauvais-mot-de-passe')).reussie],
    ['Accès à son propre profil', async () => {
        const {cookieFinal} = await connexion(ELEVE.username, ELEVE.password);
        const tableau = await requete('GET', '/dashboard', {cookie: cookieFinal});
        const id = (tableau.texte.match(/\/profil\/(\d+)/) || [])[1];
        if (!id) return false;
        const profil = await requete('GET', `/profil/${id}`, {cookie: cookieFinal});
        return profil.statut === 200 && profil.texte.includes(ELEVE.username);
    }],
    ['Recherche légitime', async () => {
        const r = await requete('GET', '/search?search=bonjour');
        return r.statut === 200 && r.texte.includes('bonjour');
    }],
    ['Pas de route piégée /support/export (atelier 8)', async () => (await requete('GET', '/support/export')).statut === 404],
];

const failles = [
    ['A01 — page /admin accessible sans authentification', async () => {
        const r = await requete('GET', '/admin');
        return r.statut === 200 && r.texte.includes('Comptes utilisateurs');
    }],
    ['A01 — IDOR : profil de l\'admin lisible par un élève', async () => {
        const {cookieFinal} = await connexion(ELEVE.username, ELEVE.password);
        const r = await requete('GET', '/profil/1', {cookie: cookieFinal});
        return r.statut === 200 && r.texte.includes('admin@enigma.example');
    }],
    ['A05 — injection SQL sur la connexion', async () => (await connexion("' OR 1=1 -- ", 'x')).reussie],
    ['A05 — XSS réfléchie sur la recherche', async () => {
        const charge = '<script>enigma()</script>';
        const r = await requete('GET', '/search?search=' + encodeURIComponent(charge));
        return r.texte.includes(charge);
    }],
    ['A05 — absence d\'en-tête Content-Security-Policy', async () => {
        const r = await requete('GET', '/search?search=test');
        return !r.entetes.get('content-security-policy');
    }],
    ['A07 — cookie de session sans HttpOnly', async () => {
        const r = await requete('GET', '/login');
        return !!r.setCookie && !/httponly/i.test(r.setCookie);
    }],
    ['A07 — identifiant de session non régénéré à la connexion', async () => {
        // On se reconnecte en présentant un identifiant de session déjà existant : il doit être remplacé.
        const premiere = await connexion(ELEVE.username, ELEVE.password);
        if (!premiere.reussie || !premiere.cookieFinal) return false;
        const r = await requete('POST', '/login', {cookie: premiere.cookieFinal, formulaire: ELEVE});
        const apres = valeurCookie(r.setCookie) || premiere.cookieFinal;
        return apres === premiere.cookieFinal;
    }],
    ['A06 — mot de passe « 1 » accepté à l\'inscription', async () => {
        const nom = `faible_${suffixe}`;
        await requete('POST', '/register', {formulaire: {username: nom, password: '1', confirmPassword: '1'}});
        return (await connexion(nom, '1')).reussie;
    }],
    ['A02 — erreur technique détaillée renvoyée au navigateur', async () => {
        const r = await requete('POST', '/login', {formulaire: {username: "'", password: 'x'}});
        return /(Erreur SQL|ER_[A-Z_]+|\bat [\w.<>]+ \()/.test(r.texte);
    }],
    ['A02 — en-tête X-Powered-By divulgué', async () => !!(await requete('GET', '/')).entetes.get('x-powered-by')],
    // Doit rester APRÈS les contrôles de connexion : une limitation des tentatives pourrait bloquer la suite.
    ['A07 — force brute : 30 échecs puis succès sans blocage', async () => {
        for (let i = 0; i < 30; i++) await connexion('admin', `essai-${i}`);
        return (await connexion('admin', 'admin')).reussie;
    }],
];

const faillesDocker = [
    ['A04 — empreinte MD5 pour un nouveau compte', async () => {
        const empreinte = sql(`SELECT password FROM users WHERE username='${ELEVE.username}'`);
        return /^[0-9a-f]{32}$/.test(empreinte);
    }],
    ['A03 — npm audit signale des vulnérabilités', async () => {
        let sortie;
        try {
            sortie = docker('exec -T app npm audit --json');
        } catch (e) {
            sortie = e.stdout; // npm audit sort en erreur quand il trouve des vulnérabilités
        }
        const total = JSON.parse(sortie).metadata?.vulnerabilities?.total ?? 0;
        return total > 0;
    }],
    // Toujours en dernier : fait tomber le serveur quand la faille est présente.
    ['A10 — inscription d\'un nom déjà pris : le serveur tombe', async () => {
        try {
            await requete('POST', '/register', {formulaire: {username: 'admin', password: 'Xx-1234567890!', confirmPassword: 'Xx-1234567890!'}});
        } catch { /* la connexion peut être coupée net */ }
        await new Promise(r => setTimeout(r, 1500));
        let tombe = false;
        try {
            await fetch(BASE + '/');
        } catch {
            tombe = true;
        }
        if (tombe) {
            docker('restart app');
            await attendreApplication();
        }
        return tombe;
    }],
];

// ---------------------------------------------------------------------------
//  Exécution
// ---------------------------------------------------------------------------
async function executer(nom, controle) {
    try {
        return await controle();
    } catch (e) {
        console.error(`   ! ${nom} : ${e.message}`);
        return null;
    }
}

if (!(await attendreApplication(90))) {
    console.error(`ENIgma ne répond pas sur ${BASE}`);
    process.exit(1);
}

console.log(`\nENIgma — ${BASE} — résultat attendu : ${ATTENDU === 'vulnerable' ? 'VULNÉRABLE' : 'CORRIGÉE'}\n`);
let ecarts = 0;

console.log('Non-régression (doit toujours réussir)');
for (const [nom, controle] of nonRegression) {
    const ok = (await executer(nom, controle)) === true;
    if (!ok) ecarts++;
    console.log(`  ${ok ? '✔' : '✘'} ${nom}`);
}

console.log('\nFailles');
for (const [nom, controle] of [...failles, ...(AVEC_DOCKER ? faillesDocker : [])]) {
    const presente = await executer(nom, controle);
    const conforme = presente === (ATTENDU === 'vulnerable');
    if (!conforme) ecarts++;
    const etat = presente === null ? 'erreur' : presente ? 'présente' : 'absente';
    console.log(`  ${conforme ? '✔' : '✘'} ${nom} → ${etat}`);
}

console.log(ecarts === 0 ? '\nConforme à l\'attendu.\n' : `\n${ecarts} écart(s) par rapport à l'attendu.\n`);
process.exit(ecarts === 0 ? 0 : 1);
