// Synchronisation en direct entre téléphones via Firebase Firestore.
// Chaque gare est un document : equipes/{code d'équipe}/gares/{chatelet|monceau}
// La dernière modification enregistrée fait foi pour une gare entière.
import { FIREBASE_CONFIG } from './firebase-config.js?v=3';

const A = window.FaisceauApp;
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const ls = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
};
const hm = ms => new Date(ms).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' });

let team = ls.get('faisceauTeam') || '';
A.team = () => team;

const configured = FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.apiKey !== 'A_REMPLIR';
if (!configured) {
  A.syncStatus('off', 'Synchronisation pas encore configurée : les données restent sur ce téléphone.');
} else {
  start().catch(e => A.syncStatus('err', 'Synchronisation indisponible (' + (e.code || e.message) + '). Les données restent sur ce téléphone.'));
}

async function start() {
  A.syncStatus('wait', 'Connexion…');
  const [{ initializeApp }, { getAuth, signInAnonymously }, fs] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')
  ]);
  const app = initializeApp(FIREBASE_CONFIG);
  let db;
  try { db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
  catch (e) { db = fs.getFirestore(app); }
  await signInAnonymously(getAuth(app));

  let clientId = ls.get('faisceauClient');
  if (!clientId) { clientId = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); ls.set('faisceauClient', clientId); }

  const lastJson = {};      // dernier état envoyé ou reçu, par gare (évite les allers-retours inutiles)
  const timers = {};
  const info = {};          // { site: {who, rev, offline} }
  let unsubs = [];

  const ref = site => fs.doc(db, 'equipes', team.replace(/-/g, ''), 'gares', site);

  function showStatus() {
    if (!team) { A.syncStatus('off', 'Pas de code d\'équipe : les données restent sur ce téléphone.'); return; }
    const vals = Object.values(info);
    const offline = vals.some(v => v.offline);
    const latest = vals.filter(v => v.rev).sort((a, b) => b.rev - a.rev)[0];
    const by = latest ? ` · dernière modif. ${latest.who ? 'par ' + latest.who + ' ' : ''}à ${hm(latest.rev)}` : '';
    if (offline) A.syncStatus('wait', 'Hors ligne : les modifications partiront au retour du réseau' + by);
    else A.syncStatus('ok', 'Synchronisé avec l\'équipe ' + team + by);
  }

  function push(site) {
    if (!team) return;
    const state = JSON.parse(JSON.stringify(A.getState(site)));
    const json = JSON.stringify(state);
    if (json === lastJson[site]) return;
    lastJson[site] = json;
    const rev = Date.now();
    info[site] = { ...(info[site] || {}), who: A.userName(), rev };
    fs.setDoc(ref(site), { state, by: clientId, who: A.userName(), rev, at: fs.serverTimestamp() })
      .catch(e => A.syncStatus('err', 'Envoi refusé (' + e.code + '). Vérifie le code d\'équipe et les règles Firestore.'));
    showStatus();
  }

  function listen() {
    unsubs.forEach(u => u()); unsubs = [];
    Object.keys(info).forEach(k => delete info[k]);
    if (!team) { showStatus(); return; }
    A.syncStatus('wait', 'Connexion à l\'équipe ' + team + '…');
    for (const site of A.sites()) {
      unsubs.push(fs.onSnapshot(ref(site), { includeMetadataChanges: true }, snap => {
        const md = snap.metadata;
        info[site] = { ...(info[site] || {}), offline: md.fromCache };
        if (!snap.exists()) {
          // première fois pour cette équipe : on envoie la situation de ce téléphone
          if (!md.fromCache) { delete lastJson[site]; push(site); }
          showStatus(); return;
        }
        if (md.hasPendingWrites) { showStatus(); return; }
        const d = snap.data();
        info[site] = { ...info[site], who: d.who, rev: d.rev };
        const json = JSON.stringify(d.state);
        if (json !== lastJson[site]) { lastJson[site] = json; A.applyRemote(site, d.state, d); }
        showStatus();
      }, err => A.syncStatus('err', 'Erreur de synchronisation (' + err.code + ').')));
    }
  }

  A.onLocalChange = site => { if (!team) return; clearTimeout(timers[site]); timers[site] = setTimeout(() => push(site), 700); };
  A.joinTeam = code => { team = code; ls.set('faisceauTeam', code); Object.keys(lastJson).forEach(k => delete lastJson[k]); listen(); };
  A.leaveTeam = () => { team = ''; ls.set('faisceauTeam', null); listen(); };
  addEventListener('online', showStatus); addEventListener('offline', showStatus);
  listen();
}
