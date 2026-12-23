"use strict";
/* ==========================================================
   Ansagen: ein gesprochener Satz wird in einzelne Artikel zerlegt.
   Apple sperrt die eingebaute Spracherkennung in Apps vom Home-Bildschirm (WebKit-Fehler 225298).
   Dort wird über das Mikrofon der iPhone-Tastatur ins Textfeld diktiert, sonst hört die App selbst zu.
========================================================== */
const ZAHLWORT = { ein: 1, eine: 1, einen: 1, einem: 1, einer: 1, eins: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, "fünf": 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, "zwölf": 12, "fünfzehn": 15, zwanzig: 20, "dreißig": 30, "fünfzig": 50, hundert: 100, zweihundert: 200, "zweihundertfünfzig": 250, dreihundert: 300, "fünfhundert": 500, halb: .5, halbe: .5, halben: .5, halber: .5, halbes: .5, viertel: .25, dreiviertel: .75, eineinhalb: 1.5, anderthalb: 1.5, zweieinhalb: 2.5 };
const MASSWORT = { mal: ["Stk", 1], kilo: ["g", 1000], kilogramm: ["g", 1000], deka: ["g", 10], dekagramm: ["g", 10], milliliter: ["ml", 1], deziliter: ["ml", 100], "stücke": ["Stk", 1], packerl: ["Pkg", 1], "päckchen": ["Pkg", 1], pack: ["Pkg", 1], packl: ["Pkg", 1], "bünde": ["Bund", 1], dosen: ["Dose", 1] };
const mass = (k) => MASSWORT[k] || UMRECHNEN[k];
/* Gebinde ohne eigene Einheit kommen als Notiz mit, z. B. „2 Flaschen“ */
const GEBINDE = /^(flaschen?|becher|gl(as|äser)|sackerl|säcke?|beutel|kisten?|tafeln?|stangen?|tuben?|netze?|rollen?|schachteln?|kartons?|tassen?|laibe?)$/;
const FUELLWORT = new Set("er wir ich du ihr brauche brauchen braucht bräuchte bräuchten benötige benötigen möchte möchten will wollen hätte hätten gerne gern noch bitte dann auch außerdem dazu von vom der die das den dem des etwas paar äh ähm hm also ja okay so mal nehmen kaufen einkaufen setze setz schreib füge hinzu auf liste einkaufsliste für uns fehlt fehlen heute morgen".split(" "));
const TRENNER = new Set(["und", "sowie", "plus", "oder"]);

function findeGesagt(w) {
    const t = w.join(" "), g = findeGenau(t) || (w.length > 1 && findeGenau(w.join(""))); if (g) return g; if (w.length < 2) return null;
    const passt = [...artikel.values()].filter((a) => { const s = [...a.such, ...kl(a.n).split(" ")]; return w.every((x) => s.includes(x)); }); return passt.length === 1 ? passt[0] : null;
}
/* „zwei Liter Milch Brot und Eier“ wird zu [{ n: "Milch", m: [2000 ml] }, { n: "Brot" }, { n: "Eier" }] */
function zerlegeSprache(text) {
    const erg = new Map(), roh = text.replace(/(\d)[.,](\d)/g, "$1·$2").replace(/(\d)([a-zäöü])/gi, "$1 $2").split(/[\s]+|(?=[,;.!?])|(?<=[,;.!?])/).filter(Boolean).map((x) => x.replace("·", ","));
    let menge = null, notiz = [], rest = [];
    const dazu = (n, gesagt, neu) => { const k = kl(n), e = erg.get(k) || { n, gesagt, neu, m: [], notiz: "" }; if (menge && menge.g) notiz.unshift(`${komma(menge.m)} ${menge.g}`); else if (menge) e.m = addiere(e.m, [{ m: menge.m * (menge.f || 1), e: menge.e || "Stk" }]); e.notiz = [...new Set([...e.notiz.split(", ").filter(Boolean), ...notiz])].join(", "); erg.set(k, e); menge = null; notiz = []; };
    const schluss = () => { if (rest.length) { const t = rest.join(" "); rest = []; dazu(t[0].toUpperCase() + t.slice(1), kl(t), true); } };
    for (let i = 0; i < roh.length;) {
        const w = roh[i], k = w.toLowerCase();
        if (/^[,;.!?]$/.test(w) || TRENNER.has(k)) { schluss(); menge = null; notiz = []; i++; continue; }
        /* längsten bekannten Artikel ab hier suchen */
        let g = null, l = 0; const z = ZAHLWORT[k] ?? zahlAus(/^[\d,/½¼¾]+$/.test(k) ? k : "");
        if (!z) for (l = Math.min(4, roh.length - i); l > 0; l--) { const s = roh.slice(i, i + l).map((x) => x.toLowerCase()); if (s.some((x) => /^[,;.!?]$/.test(x)) || l === 1 && (FUELLWORT.has(k) || mass(k) && menge)) continue; if (g = findeGesagt(s)) break; }
        if (g) { schluss(); dazu(g.n, kl(g.n), false); i += l; continue; }
        if (z) { schluss(); menge = menge && !menge.e && !menge.g && z < 1 ? { m: menge.m === 1 ? z : menge.m * z } : { m: z }; i++; continue; }
        if (menge && !menge.e && !menge.g && !rest.length) { if (mass(k)) { [menge.e, menge.f] = mass(k); i++; continue; } if (GEBINDE.test(k)) { menge.g = w; i++; continue; } }
        if (/^bio$/.test(k)) { schluss(); notiz.push("Bio"); i++; continue; }
        if (FUELLWORT.has(k)) { i++; continue; }
        rest.push(w); i++;
    }
    schluss(); return [...erg.values()];
}

const HOERT = window.SpeechRecognition || window.webkitSpeechRecognition;
const iosApp = () => navigator.standalone === true;
function zeigeAnsage() {
    let geht = !!HOERT && !iosApp(), ohr = null, an = false, vorher = "";
    const wahl = new Map(), e = oeffne("", { ganz: true, name: "Einkauf ansagen", zu: () => { an = false; if (ohr) ohr.abort(); if (window.visualViewport) visualViewport.removeEventListener("resize", passe); } });
    e.b.innerHTML = `${kopfzeile("Einkauf ansagen")}<div class="ansage"><div class="ansage__feld"><textarea class="feld" id="ansage-text" rows="3" aria-label="Gesprochener Text" placeholder="z. B. zwei Liter Milch, Brot, sechs Eier und Butter"></textarea><button class="rund btn--voll" data-a="ansage-hoeren" aria-label="Mikrofon">${sym("ui_mic")}</button></div><p class="hinweis" id="ansage-hinweis" role="status"></p></div><div class="bogen__inhalt" id="ansage-liste"></div><div class="bogen__fuss"><button class="btn btn--voll" data-a="ansage-ok" disabled>Auf die Liste</button></div>`;
    const feld = $("#ansage-text", e.b), hinweis = (t) => { $("#ansage-hinweis", e.b).textContent = t; }, knopf = $("[data-a=ansage-hoeren]", e.b);
    /* Der Knopf unten bleibt über der Tastatur */
    const passe = () => { e.b.style.height = visualViewport.height + "px"; e.b.style.bottom = "auto"; e.b.style.top = visualViewport.offsetTop + "px"; };
    if (window.visualViewport) visualViewport.addEventListener("resize", passe);
    e.posten = () => zerlegeSprache(feld.value).map((p) => ({ ...p, ...(wahl.get(p.gesagt) || {}) })); e.wahl = wahl;
    e.liste = () => {
        const l = e.posten(), n = l.filter((p) => !p.aus).length;
        $("#ansage-liste", e.b).innerHTML = l.map((p) => {
            const a = art(p.n), t = listenText(p), vor = p.neu && !p.ersetzt ? sucheArtikel(p.gesagt).slice(0, 4) : [];
            return `<button class="haken" data-a="ansage-an" data-n="${esc(p.gesagt)}" aria-pressed="${!p.aus}">${a.icon ? sym(a.icon) : sym("ui_plus")}<span>${esc(p.n)}<small> ${esc(t)}</small>${p.neu && !p.ersetzt && !artikel.has(kl(p.n)) ? "<br><small>Neuer eigener Artikel</small>" : daheim(p.n) ? "<br><small>Steht unter Zuhause</small>" : ""}</span><em>${sym("ui_check")}</em></button>${vor.length ? `<div class="chips chips--um ansage__statt" role="group" aria-label="Stattdessen">${vor.map((v) => `<button class="chip" data-a="ansage-statt" data-n="${esc(p.gesagt)}" data-id="${esc(v.n)}">${esc(v.n)}</button>`).join("")}</div>` : ""}`;
        }).join("");
        const b = $("[data-a=ansage-ok]", e.b); b.disabled = !n; b.textContent = n ? `${n} Artikel auf die Liste` : "Auf die Liste";
    };
    const tastatur = () => { geht = false; an = false; knopf.hidden = true; feld.classList.add("allein"); hinweis("Tippe unten auf der Tastatur auf das Mikrofon und sprich. Fehlt es, schalte in den iPhone-Einstellungen unter Allgemein, Tastatur die Diktierfunktion ein."); feld.focus({ preventScroll: true }); };
    const zeige = () => { knopf.setAttribute("aria-pressed", an); hinweis(an ? "Ich höre zu …" : "Tippe auf das Mikrofon, um weiterzusprechen."); };
    const hoere = () => {
        ohr = new HOERT(); const o = ohr; o.lang = "de-AT"; o.interimResults = true; o.continuous = false; vorher = feld.value.trim(); let lebt = false, gehoert = false;
        const wacht = setTimeout(() => { if (!lebt && ohr === o) { o.abort(); tastatur(); } }, 5000);
        o.onstart = o.onaudiostart = () => { lebt = true; };
        o.onresult = (ev) => { if (ohr !== o || !an && !gehoert) return; lebt = gehoert = true; const t = [...ev.results].map((r) => r[0].transcript).join(" ").trim(); feld.value = [vorher, t].filter(Boolean).join(", "); e.liste(); };
        o.onerror = (ev) => { lebt = true; clearTimeout(wacht); if (ev.error === "not-allowed") { an = false; zeige(); hinweis("Das Mikrofon ist für diese Seite nicht erlaubt. Du kannst auch über die Tastatur diktieren."); } else if (["service-not-allowed", "language-not-supported", "network", "audio-capture"].includes(ev.error)) tastatur(); else if (ev.error === "no-speech") an = false; };
        o.onend = () => { clearTimeout(wacht); if (ohr !== o || !geht) return; if (an && gehoert) hoere(); else if (an || $("#ansage-hinweis", e.b).textContent === "Ich höre zu …") { an = false; zeige(); } };
        try { o.start(); } catch (f) { clearTimeout(wacht); tastatur(); }
    };
    e.hoeren = () => { if (an) { an = false; ohr.stop(); zeige(); } else { an = true; zeige(); hoere(); } };
    feld.addEventListener("input", () => { if (an) { an = false; ohr.abort(); zeige(); } if (!geht && feld.value.trim()) hinweis(""); e.liste(); });
    if (geht) e.hoeren(); else tastatur();
}
