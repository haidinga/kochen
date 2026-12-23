"use strict";
/* Daten, Abgleich mit GitHub, Fotos und Anmeldung.
   Jeder Eintrag trägt u (Zeit der letzten Änderung), x: 1 heißt gelöscht. Beim Zusammenführen gewinnt je Eintrag die jüngere Fassung.
   liste   { "<artikel klein>": { n, m: [{ m, e }], notiz, aus: [Speisen], da: 1 | 0 } }
   speisen { id: { n, p, min, icon, zut: [{ m, e, a }], text, foto, von } }
   plan    { id: { d: "2026-12-23", s: speiseId, p, l: 1 = Zutaten schon auf der Liste } }
   artikel { id: { n, k, i } }     eigene Artikel (k = Bereich, i = Symbol, leer = Anfangsbuchstabe)
   weg     { "<artikel klein>": { n } }        gelöschte Standardartikel, kommen beim erneuten Eintippen zurück
   nicht   { "patrick|Champignons": { v: 1 | 0 } }
   bereit  { patrick: { v: 1 } }   Liste „Mögen wir nicht“ einmal ausgefüllt
   zuhause { "<artikel klein>": { n } }        haben wir daheim, steht dann nie gleichzeitig auf der Liste
   ordnung { gruppen: { v: ["obst", …] } }     Reihenfolge der Artikelgruppen
   Seit 23.12.2026 gibt es nur noch eine „Mögen wir nicht“-Liste, sie liegt unter patrick|… */
const SPEICHER = "bergliacht-kochen", SCHLUESSEL = "bergliacht-kochen-schluessel", ICH = "bergliacht-kochen-person";
const PERSONEN = [{ id: "patrick", name: "Patrick", kurz: "P", farbe: "p-fels" }, { id: "emma", name: "Emma", kurz: "E", farbe: "p-ton" }];
const TEILE = ["liste", "speisen", "plan", "artikel", "nicht", "bereit", "zuhause", "ordnung", "weg"];
const TAG = 864e5;

let daten = leer(), zugang = null, sha = null, offen = false, aenderungen = 0, gestartet = false, ich = "patrick";
function leer() { return Object.fromEntries(TEILE.map((t) => [t, {}])); }
/* Unbekannte Teile bleiben erhalten, falls ein anderes Handy schon eine neuere Fassung hat */
function normiere(s) { const n = leer(); for (const t of Object.keys(s || {})) if (s[t] && typeof s[t] === "object") n[t] = s[t]; return n; }
function sichereLokal() { try { localStorage.setItem(SPEICHER, JSON.stringify({ daten, sha, offen })); } catch (e) {} }
function ladeLokal() { try { const c = JSON.parse(localStorage.getItem(SPEICHER)); if (c && c.daten) { daten = normiere(c.daten); sha = c.sha || null; offen = !!c.offen; return true; } } catch (e) {} return false; }

const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/* Einzige Stelle, an der Daten geändert werden */
function setze(teil, id, werte) { const alt = daten[teil][id]; daten[teil][id] = { ...alt, ...werte, u: Math.max(Date.now(), (alt ? alt.u : 0) + 1) }; if (!("x" in werte)) delete daten[teil][id].x; speichere(); }
function loesche(teil, id) { const alt = daten[teil][id]; daten[teil][id] = { x: 1, u: Math.max(Date.now(), (alt ? alt.u : 0) + 1) }; speichere(); }
const alle = (teil) => Object.entries(daten[teil]).filter(([, v]) => !v.x).map(([id, v]) => ({ id, ...v }));
const hole = (teil, id) => { const v = daten[teil][id]; return v && !v.x ? { id, ...v } : null; };

function fuehreZusammen(a, b) {
    const n = leer(), grenze = Date.now() - 90 * TAG;
    for (const t of new Set([...Object.keys(a), ...Object.keys(b)])) for (const id of new Set([...Object.keys(a[t] || {}), ...Object.keys(b[t] || {})])) {
        n[t] ||= {}; const v = (a[t] || {})[id], w = (b[t] || {})[id], s = !v ? w : !w ? v : (w.u || 0) > (v.u || 0) ? w : v;
        if (!(s.x && s.u < grenze)) n[t][id] = s;
    }
    return n;
}
function speichere() { offen = true; aenderungen++; sichereLokal(); if (!zugang) return; zeigeStand("laeuft", "Speichert …"); clearTimeout(speichere.t); speichere.t = setTimeout(sync, 700); }

/* ---------- GitHub ---------- */
const b64ein = (s) => { const b = new TextEncoder().encode(s); let o = ""; for (let i = 0; i < b.length; i += 0x8000) o += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(o); };
const b64aus = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
async function github(methode, datei, koerper, roh) {
    const r = await fetch(`https://api.github.com/repos/${zugang.repo}/contents/${datei}`, { method: methode, cache: "no-store", headers: { Authorization: `Bearer ${zugang.token}`, Accept: roh ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(koerper ? { "Content-Type": "application/json" } : {}) }, body: koerper ? JSON.stringify(koerper) : undefined });
    if (r.status === 404 && methode === "GET") return null;
    if (!r.ok) { const f = new Error("GitHub " + r.status); f.status = r.status; throw f; }
    return roh ? r.blob() : r.json();
}
async function holeStand() {
    const r = await github("GET", zugang.file);
    if (!r) { sha = null; return; }
    if (r.sha === sha) return;
    const fern = normiere(JSON.parse(b64aus(r.content) || "{}"));
    daten = fuehreZusammen(daten, fern); sha = r.sha;
    /* Fehlt drüben etwas (z. B. weil ein Handy mit alter Fassung gespeichert hat), wieder hochladen */
    if (Object.keys(daten).some((t) => Object.keys(daten[t]).some((id) => (daten[t][id].u || 0) > (((fern[t] || {})[id] || {}).u || 0)))) offen = true;
    sichereLokal(); neuGezeichnet();
}
async function gleicheAb() {
    if (!offen) return holeStand();
    await ladeFotosHoch();
    for (let i = 0; i < 5; i++) {
        const vorher = aenderungen;
        try {
            const r = await github("PUT", zugang.file, { message: "Kochen aktualisiert", content: b64ein(JSON.stringify({ version: 1, ...daten }, null, 1)), ...(sha ? { sha } : {}) });
            sha = r.content.sha; offen = aenderungen !== vorher; sichereLokal(); return;
        } catch (f) { if (f.status !== 409 && f.status !== 422) throw f; sha = null; await holeStand(); }
    }
    throw new Error("Zu viele gleichzeitige Änderungen");
}
let laeuft = false, nochmal = false;
async function sync() {
    if (!zugang) return;
    if (laeuft) { nochmal = true; return; }
    laeuft = true; clearTimeout(speichere.t);
    try { do { nochmal = false; await gleicheAb(); } while (nochmal || offen); zeigeStand("", "Gespeichert"); }
    catch (f) {
        if ([401, 403, 404].includes(f.status)) zeigeStand("fehler", "Zugang abgelehnt");
        else if (f instanceof TypeError) zeigeStand("offline", offen ? "Offline, wird nachgeholt" : "Offline");
        else zeigeStand("fehler", "Nicht gespeichert, antippen");
    } finally { laeuft = false; }
}
addEventListener("online", sync);
document.addEventListener("visibilitychange", () => { if (gestartet) { sync(); if (document.visibilityState === "visible") pruefeFassung(); } });
/* Gibt es eine neue Fassung der App, beim Zurückkehren neu laden, aber nie mitten in einer Eingabe */
const FASSUNG = document.currentScript.src.split("?v=")[1] || "";
async function pruefeFassung() {
    if (!zugang || !FASSUNG) return;
    try { const m = (await (await fetch("index.html", { cache: "no-store" })).text()).match(/speicher\.js\?v=(\w+)/); if (m && m[1] !== FASSUNG && !offen && !stapel.length && !suchtext) location.reload(); } catch (e) {}
}
setInterval(() => { if (gestartet && document.visibilityState === "visible") sync(); }, 20000);

/* ---------- Fotos: im Gerät (IndexedDB) und als fotos/<id>.jpg im Daten-Repo ---------- */
const fotoAdressen = new Map(), fotoSpeicher = new Map();
const db = new Promise((gut) => { try { const r = indexedDB.open("bergliacht-kochen", 1); r.onupgradeneeded = () => { r.result.createObjectStore("fotos"); r.result.createObjectStore("warten"); }; r.onsuccess = () => gut(r.result); r.onerror = r.onblocked = () => gut(null); } catch (e) { gut(null); } });
async function idb(lager, art, ...w) { const d = await db; if (!d) return undefined; return new Promise((gut) => { try { const r = d.transaction(lager, art === "get" || art === "getAllKeys" ? "readonly" : "readwrite").objectStore(lager)[art](...w); r.onsuccess = () => gut(r.result); r.onerror = () => gut(undefined); } catch (e) { gut(undefined); } }); }
async function verkleinere(datei) {
    const adr = URL.createObjectURL(datei), bild = new Image();
    try { await new Promise((g, f) => { bild.onload = g; bild.onerror = () => f(new Error("Bild nicht lesbar")); bild.src = adr; }); } finally { URL.revokeObjectURL(adr); }
    const k = Math.min(1, 1400 / Math.max(bild.naturalWidth, bild.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(bild.naturalWidth * k); c.height = Math.round(bild.naturalHeight * k); c.getContext("2d").drawImage(bild, 0, 0, c.width, c.height);
    return new Promise((g, f) => c.toBlob((b) => b ? g(b) : f(new Error("Bild nicht lesbar")), "image/jpeg", .84));
}
async function merkeFoto(blob) { const id = neueId(); fotoSpeicher.set(id, blob); fotoAdressen.set(id, URL.createObjectURL(blob)); await idb("fotos", "put", blob, id); await idb("warten", "put", 1, id); return id; }
async function fotoAdresse(id) {
    if (fotoAdressen.has(id)) return fotoAdressen.get(id);
    let b = await idb("fotos", "get", id);
    if (!b && zugang) { b = await github("GET", `fotos/${id}.jpg`, null, true).catch(() => null); if (b) idb("fotos", "put", b, id); }
    if (!b) return null;
    if (!fotoAdressen.has(id)) fotoAdressen.set(id, URL.createObjectURL(b));
    return fotoAdressen.get(id);
}
async function ladeFotosHoch() {
    const ids = new Set([...(await idb("warten", "getAllKeys") || []), ...((await db) ? [] : fotoSpeicher.keys())]), benutzt = new Set(alle("speisen").map((s) => s.foto));
    for (const id of ids) {
        if (!benutzt.has(id)) continue;
        const b = fotoSpeicher.get(id) || await idb("fotos", "get", id); if (!b) continue;
        const text = await new Promise((g) => { const l = new FileReader(); l.onload = () => g(l.result.split(",")[1]); l.readAsDataURL(b); });
        try { await github("PUT", `fotos/${id}.jpg`, { message: "Foto", content: text }); } catch (f) { if (f.status !== 422) throw f; /* liegt schon dort */ }
        await idb("warten", "delete", id); fotoSpeicher.delete(id);
    }
}

/* ---------- Anmeldung: PBKDF2-SHA256, AES-256-CBC, HMAC-SHA256 (wie bei der Packliste).
   zugang.json: { v, iter, salt, zugaenge: [{ iv, mac, data }] }, je Person ein eigenes Passwort. Fehlt die Datei, läuft der Entwurf. ---------- */
let tresor = null;
const ausB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), nachB64 = (a) => btoa(String.fromCharCode(...a));
async function leiteAb(pw) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: ausB64(tresor.salt), iterations: tresor.iter }, k, 512)); }
async function entschluessle(k) {
    const e = await crypto.subtle.importKey("raw", k.slice(0, 32), "AES-CBC", false, ["decrypt"]), m = await crypto.subtle.importKey("raw", k.slice(32), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    for (const z of tresor.zugaenge) { const iv = ausB64(z.iv), d = ausB64(z.data), s = new Uint8Array(iv.length + d.length); s.set(iv); s.set(d, iv.length); if (await crypto.subtle.verify("HMAC", m, ausB64(z.mac), s)) return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-CBC", iv }, e, d))); }
    throw new Error("Falsches Passwort");
}
