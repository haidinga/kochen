"use strict";
const $ = (s, w = document) => w.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sym = (id, k = "i") => `<svg class="${k}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;
const kl = (s) => s.trim().toLowerCase();
const person = (id) => PERSONEN.find((p) => p.id === id);

/* ---------- Artikel ---------- */
let artikel = new Map(), SPEISEN_VON = new Map();
function baueArtikel() {
    artikel = new Map();
    for (const k of KATEGORIEN) for (const z of k.artikel.trim().split("\n").filter(Boolean)) {
        const [, m, rest] = z.match(/^([*-]*)(.*)$/), [n, icon, such = ""] = rest.split("|");
        if (hole("weg", kl(n))) continue;
        artikel.set(kl(n), { n, icon, such: such.split(" ").filter(Boolean), k: k.id, grund: m.includes("*"), nichtWaehlbar: m.includes("-") });
    }
    for (const a of alle("artikel")) artikel.set(kl(a.n), { n: a.n, icon: a.i || "", such: [], k: a.k, eigenId: a.id });
}
/* Alle Symbole der Standardartikel und Bereiche, zur Auswahl für eigene Artikel */
function symbolWahl() {
    return symbolWahl.l ||= [...new Set(KATEGORIEN.flatMap((k) => [k.icon, ...k.artikel.trim().split("\n").filter(Boolean).map((z) => z.replace(/^[*-]*/, "").split("|")[1])]))].filter((i) => i && document.getElementById(i));
}
const gruppen = () => { const o = (hole("ordnung", "gruppen") || {}).v || [], r = (k) => { const i = o.indexOf(k.id); return i < 0 ? 99 : i; }; return [...KATEGORIEN].sort((a, b) => r(a) - r(b) || KATEGORIEN.indexOf(a) - KATEGORIEN.indexOf(b)); };
const nachGruppen = (l) => gruppen().map((k) => [k, l.filter((e) => kat(art(e.n).k).id === k.id).sort((a, b) => a.n.localeCompare(b.n, "de"))]).filter(([, x]) => x.length);
const daheim = (n) => !!hole("zuhause", kl(art(n).n));
const kat = (id) => KATEGORIEN.find((k) => k.id === id) || KATEGORIEN[KATEGORIEN.length - 1];
const art = (n) => artikel.get(kl(n)) || { n, icon: "", such: [], k: "eigene" };
function sorgeFuerArtikel(n) { n = n.trim(); if (hole("weg", kl(n))) { loesche("weg", kl(n)); baueArtikel(); } if (!artikel.has(kl(n))) { setze("artikel", neueId(), { n, k: "eigene" }); baueArtikel(); } return art(n).n; }
function sucheArtikel(t) {
    t = kl(t); if (!t) return [];
    const rang = (a) => { const n = kl(a.n); return n === t ? 0 : a.such.includes(t) ? 1 : n.startsWith(t) ? 2 : a.such.some((s) => s.startsWith(t)) ? 3 : n.includes(t) ? 4 : 9; };
    return [...artikel.values()].map((a) => [rang(a), a]).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0] || a[1].n.localeCompare(b[1].n, "de")).map(([, a]) => a);
}

/* Treffer für die Eingabetaste: gleicher Name, eindeutiges Suchwort oder nur Einzahl statt Mehrzahl („Zwiebel“, „Kartoffel“) */
const zahl = (a, b) => a.length > b.length ? zahl(b, a) : b.startsWith(a) && /^(n|en|e|er|s)?$/.test(b.slice(a.length));
function findeGenau(n) {
    const k = kl(n), t = sucheArtikel(n), eins = (l) => l.length === 1 ? l[0] : null;
    return t.find((a) => kl(a.n) === k) || eins(t.filter((a) => a.such.includes(k))) || (k.length > 1 && (t.find((a) => zahl(kl(a.n), k)) || eins(t.filter((a) => a.such.some((x) => zahl(x, k)))) || [...artikel.values()].find((a) => zahl(kl(a.n), k)))) || null;
}

/* ---------- Mengen ---------- */
const EINHEITEN = ["", "g", "ml", "Stk", "EL", "TL", "Prise", "Zehe", "Bund", "Pkg", "Dose", "Scheiben"];
const UMRECHNEN = { kg: ["g", 1000], dag: ["g", 10], dkg: ["g", 10], g: ["g", 1], gramm: ["g", 1], l: ["ml", 1000], liter: ["ml", 1000], dl: ["ml", 100], ml: ["ml", 1], stk: ["Stk", 1], "stück": ["Stk", 1], x: ["Stk", 1], pkg: ["Pkg", 1], packung: ["Pkg", 1], packungen: ["Pkg", 1], bund: ["Bund", 1], dose: ["Dose", 1], dosen: ["Dose", 1], el: ["EL", 1], tl: ["TL", 1], prise: ["Prise", 1], zehe: ["Zehe", 1], zehen: ["Zehe", 1], scheiben: ["Scheiben", 1], scheibe: ["Scheiben", 1] };
const zahlAus = (s) => { s = String(s).trim().replace(",", "."); const b = s.match(/^(\d+)\/(\d+)$/); const n = b ? b[1] / b[2] : ({ "½": .5, "¼": .25, "¾": .75 }[s] ?? parseFloat(s)); return Number.isFinite(n) && n > 0 ? n : null; };
const MENGE = "(\\d+(?:[.,/]\\d+)?|[½¼¾])";
function liesMenge(t) { const m = t.trim().match(new RegExp(`^${MENGE}\\s*([a-zäöü]+)?\\.?$`, "i")); if (!m) return null; const e = UMRECHNEN[(m[2] || "stk").toLowerCase()]; return e && zahlAus(m[1]) ? { m: zahlAus(m[1]) * e[1], e: e[0] } : null; }
/* „2 kg Erdäpfel“ zerlegen */
function liesEingabe(t) { const m = t.trim().match(new RegExp(`^${MENGE}\\s*(?:(${Object.keys(UMRECHNEN).join("|")})\\.?\\s+|\\s)\\s*(.+)$`, "i")); if (!m) return { n: t.trim(), m: [] }; const e = UMRECHNEN[(m[2] || "stk").toLowerCase()]; return { n: m[3].trim(), m: [{ m: zahlAus(m[1]) * e[1], e: e[0] }] }; }
const komma = (n) => { const g = Math.floor(n), r = Math.round((n - g) * 100) / 100; const b = { .25: "¼", .5: "½", .75: "¾", .33: "⅓", .67: "⅔" }[r]; return b ? (g || "") + b : String(Math.round(n * 10) / 10).replace(".", ","); };
function mengeText(m, e) { if (!m) return ""; if (e === "g" || e === "ml") { const gross = e === "g" ? "kg" : "l"; if (m >= 1000) return String(Math.round(m / 10) / 100).replace(".", ",") + " " + gross; return Math.round(m) + " " + e; } if (e === "Zehe" && m > 1) e = "Zehen"; if (e === "Dose" && m > 1) e = "Dosen"; return komma(m) + (e ? " " + e : ""); }
/* Auf der Einkaufsliste nur ganze Stück */
const listenMenge = (e) => (e.m || []).map((x) => mengeText(["Stk", "Bund", "Pkg", "Dose", "Scheiben"].includes(x.e) ? Math.ceil(x.m - .01) : x.m, x.e)).join(" + ");
const listenText = (e) => [listenMenge(e), e.notiz].filter(Boolean).join(", ");
function addiere(a, b) { const n = (a || []).map((x) => ({ ...x })); for (const y of b || []) { const x = n.find((z) => z.e === y.e); if (x) x.m += y.m; else n.push({ ...y }); } return n; }

/* ---------- Speisen ---------- */
const liesZutaten = (z) => z.split("; ").map((t) => { const m = t.match(/^([\d.]+) (\S+) (.+)$/); return m ? { m: +m[1], e: m[2] === "Zehen" ? "Zehe" : m[2], a: m[3] } : { m: null, e: "", a: t }; });
const VORSCHLAEGE = REZEPTE.map((r) => ({ id: "v:" + r.id, n: r.n, p: 2, min: r.min, icon: r.icon, art: r.art, suess: !!r.s, zut: liesZutaten(r.z), text: r.t.join("\n"), von: r.id, vorschlag: true }));
const speise = (id) => id && id.startsWith("v:") ? VORSCHLAEGE.find((v) => v.id === id) : hole("speisen", id);
const uebernommen = (v) => alle("speisen").find((s) => s.von === v.von);
function uebernimmVorschlag(v) { const da = uebernommen(v); if (da) return da.id; const id = neueId(); setze("speisen", id, { n: v.n, p: 2, min: v.min, icon: v.icon, zut: v.zut, text: v.text, von: v.von, foto: null }); return id; }
const FARBEN = ["p-sand", "p-salbei", "p-ton", "p-fels"];
const farbe = (s) => FARBEN[[...(s.n || "x")].reduce((a, c) => a + c.codePointAt(0), 0) % 4];
const NICHT = "patrick"; /* unter diesem Namen liegt die gemeinsame Liste */
const magNicht = (n) => { const e = daten.nicht[NICHT + "|" + art(n).n]; return !!(e && e.v && !e.x); };
const nichtListe = () => alle("nicht").filter((e) => e.v && e.id.startsWith(NICHT + "|")).map((e) => e.id.split("|")[1]).sort((a, b) => a.localeCompare(b, "de"));
const HOEHEN = `<svg class="hoehen" viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M-10 ${150 + i * 17}C30 ${128 + i * 15} 48 ${92 + i * 20} 84 ${98 + i * 19}S128 ${146 + i * 15} 158 ${118 + i * 18}s40-14 60-${8 - i}"/>`).join("")}</svg>`;
const bildInhalt = (s, klasse) => s.foto ? `<img data-foto="${esc(s.foto)}" alt="">` : `${HOEHEN}${sym(s.icon || "ui_pot", klasse)}`;
const speiseKachel = (s, a, gross) => `<button class="speise ${farbe(s)} ${s.foto ? "mit-foto" : ""} ${gross ? "speise--gross" : ""}" data-a="${a}" data-id="${esc(s.id)}">${bildInhalt(s, "i motiv")}<span class="speise__text"><b lang="de">${esc(s.n)}</b>${s.min ? `<small>${sym("ui_clock")}${dauer(s.min)}</small>` : ""}</span></button>`;
const dauer = (m) => m < 90 ? `${m} Min.` : `${String(Math.round(m / 30) / 2).replace(".", ",")} Std.`;
async function ladeBilder(w = document) { for (const b of w.querySelectorAll("img[data-foto]:not([src])")) { const u = await fotoAdresse(b.dataset.foto); if (u) b.src = u; } }

/* ---------- Tage ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const heute = () => iso(new Date());
const plus = (s, n) => { const [j, m, t] = s.split("-").map(Number); return iso(new Date(j, m - 1, t + n)); };
const alsDatum = (s) => { const [j, m, t] = s.split("-").map(Number); return new Date(j, m - 1, t); };
const montag = (s) => plus(s, -((alsDatum(s).getDay() + 6) % 7));
const WT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const lang = (s) => alsDatum(s).toLocaleDateString("de-AT", { weekday: "long", day: "numeric", month: "long" });

/* ==========================================================
   Ansichten
========================================================== */
let ansicht = "einkauf", gefaltet = "", suchtext = "", woche = montag(heute()), filter = "alle", misch = Math.floor(Date.now() / TAG), speiseSuche = "";
const REITER = [["einkauf", "Einkauf", "ui_basket"], ["zuhause", "Zuhause", "ui_home"], ["speisen", "Speisen", "ui_book"], ["woche", "Woche", "ui_week"], ["ideen", "Vorschläge", "ui_idea"]];
const aufListe = () => alle("liste").filter((e) => e.da);
function kopf() {
    const n = aufListe().length, sp = alle("speisen").length, heim = alle("zuhause").length;
    const [t, u] = { einkauf: ["Einkaufsliste", n ? `${n} Artikel offen` : "Nichts offen"], zuhause: ["Zuhause", heim ? `${heim} Artikel daheim` : "Was ist schon da?"], speisen: ["Unsere Speisen", sp === 1 ? "1 Speise" : `${sp} Speisen`], woche: ["Wochenplan", "Was gibt es wann?"], ideen: ["Vorschläge", "Neue Gerichte, die euch schmecken"] }[ansicht];
    $("#titel").textContent = t; $("#untertitel").textContent = u;
    $("#nav").innerHTML = REITER.map(([id, name, i]) => `<button data-a="reiter" data-id="${id}" ${id === ansicht ? 'aria-current="page"' : ""}>${sym(i)}${name}${id === "einkauf" && n ? `<b>${n}</b>` : ""}</button>`).join("");
    const p = person(ich); $("#ich").innerHTML = `<span class="kreis ${p.farbe}">${p.kurz}</span>`;
}
function zeichne() {
    kopf(); const w = $("#ansicht");
    if (ansicht === "einkauf") {
        if (!$("#suche")) w.innerHTML = `<form class="suche" id="suchform"><div class="suche__feld">${sym("ui_search")}<input class="feld" id="suche" placeholder="Was braucht ihr?" aria-label="Artikel suchen oder hinzufügen" autocomplete="off" enterkeyhint="done"><button type="button" class="rund" data-a="suche-leeren" aria-label="Suche leeren" hidden>${sym("ui_x")}</button><button type="button" class="rund ansagen" data-a="ansage" aria-label="Einkauf ansagen">${sym("ui_mic")}</button></div></form><div id="liste"></div>`;
        zeichneListe();
    } else if (ansicht === "zuhause") {
        if (!$("#heimsuche")) w.innerHTML = `<form class="suche" id="heimform"><div class="suche__feld">${sym("ui_search")}<input class="feld" id="heimsuche" placeholder="Was habt ihr daheim?" aria-label="Artikel für Zuhause suchen" autocomplete="off" enterkeyhint="done"><button type="button" class="rund" data-a="heim-leeren" aria-label="Suche leeren" hidden>${sym("ui_x")}</button></div></form><div id="heim"></div>`;
        zeichneHeim();
    } else if (ansicht === "speisen") {
        if (!$("#speise-suche")) w.innerHTML = `<div class="suche"><div class="zeile"><div class="suche__feld" style="flex:1">${sym("ui_search")}<input class="feld" id="speise-suche" placeholder="Speise oder Zutat suchen" aria-label="Speisen suchen" autocomplete="off"></div><button class="rund btn--voll" style="width:3.25rem;height:3.25rem;border-radius:1.1rem" data-a="speise-neu" aria-label="Neue Speise">${sym("ui_plus")}</button></div></div><div id="speisen"></div>`, $("#speise-suche").value = speiseSuche;
        zeichneSpeisen();
    } else w.innerHTML = ansicht === "woche" ? wocheHtml() : ideenHtml();
    ladeBilder(w);
}
/* Nach einem Abgleich: nur neu zeichnen, was der andere geändert haben kann, offene Eingaben bleiben */
function neuGezeichnet() { if (!gestartet) return; baueArtikel(); zeichne(); }

const zeichen = (a) => a.icon ? sym(a.icon) : `<i>${esc([...a.n][0].toUpperCase())}</i>`;
function kachel(n, e) {
    const a = art(n), an = e && e.da, t = e ? listenText(e) : "";
    return `<div class="kachel ${an ? "" : "kachel--aus"} ${kat(a.k).farbe}"><button class="kachel__an" lang="de" data-a="${an ? "abhaken" : "drauf"}" data-n="${esc(a.n)}" aria-label="${esc(a.n)}${t && an ? ", " + esc(t) : ""}, ${an ? "abhaken" : "auf die Liste"}">${zeichen(a)}<b>${esc(a.n)}</b>${an && t ? `<small>${esc(t)}</small>` : !an && daheim(a.n) ? "<small>daheim</small>" : ""}</button>${an || a.eigenId ? `<button class="kachel__mehr" data-a="artikel" data-n="${esc(a.n)}" aria-label="${esc(a.n)}: ${an ? "Menge und Notiz" : "bearbeiten"}">${sym("ui_dots")}</button>` : ""}</div>`;
}
function zeichneListe() {
    const z = $("#liste"); $("[data-a=suche-leeren]").hidden = !suchtext; $("[data-a=ansage]").hidden = !!suchtext;
    if (suchtext.trim()) {
        const s = liesEingabe(suchtext), tr = sucheArtikel(s.n).slice(0, 12), genau = tr.some((a) => kl(a.n) === kl(s.n));
        z.innerHTML = `${s.m.length ? `<p class="gruppe">Menge: ${esc(listenMenge(s))}</p>` : ""}<div class="kacheln">${tr.map((a) => kachel(a.n, hole("liste", kl(a.n)))).join("")}</div>${genau || !s.n ? "" : `<button class="btn btn--linie btn--breit" style="margin-top:.9rem" data-a="eigener">${sym("ui_plus")}<span>„${esc(s.n)}“ als eigenen Artikel</span></button>`}`;
        return;
    }
    const da = aufListe(), nachKat = nachGruppen(da);
    const zuletzt = alle("liste").filter((e) => !e.da).sort((a, b) => b.u - a.u).slice(0, 9);
    z.innerHTML = (da.length ? nachKat.map(([k, l]) => `<h2 class="gruppe">${k.name}</h2><div class="kacheln">${l.map((e) => kachel(e.n, e)).join("")}</div>`).join("")
        : `<div class="leer">${sym("ui_basket")}<h2>Alles eingekauft</h2><p>Tippe unten Artikel an oder übernimm die Zutaten aus dem Wochenplan.</p></div>`)
        + (zuletzt.length ? `<h2 class="gruppe" style="margin-top:1.8rem">Zuletzt abgehakt</h2><div class="kacheln">${zuletzt.map((e) => kachel(e.n, e)).join("")}</div>` : "")
        + `<div class="gruppe" style="margin-top:1.8rem"><h2>Alle Artikel</h2><button class="btn btn--text" data-a="ordnung">${sym("ui_sort")}Reihenfolge</button></div>` + gruppen().map((k) => {
            const auf = gefaltet === k.id, l = auf ? [...artikel.values()].filter((a) => a.k === k.id) : [];
            return `<section class="falt"><button data-a="falten" data-id="${k.id}" aria-expanded="${auf}">${sym(k.icon)}${k.name}${sym("ui_down")}</button>${auf ? `<div class="kacheln">${l.map((a) => kachel(a.n, hole("liste", kl(a.n)))).join("")}</div>${k.id === "eigene" && !l.length ? `<p class="hinweis" style="margin-bottom:1rem">Noch keine. Schreib oben einfach den Namen ins Suchfeld.</p>` : ""}` : ""}</section>`;
        }).join("");
}
function zeichneHeim() {
    const z = $("#heim"), t = suchtext.trim(); $("[data-a=heim-leeren]").hidden = !suchtext;
    const k = (n, a, da) => { const x = art(n); return `<div class="kachel ${da ? "" : "kachel--aus"} ${kat(x.k).farbe}"><button class="kachel__an" lang="de" data-a="${a}" data-n="${esc(x.n)}" aria-label="${esc(x.n)}${da ? ", ist daheim" : ", nach Zuhause"}">${zeichen(x)}<b>${esc(x.n)}</b>${da && t ? "<small>daheim</small>" : ""}</button></div>`; };
    if (t) { const n = liesEingabe(t).n, tr = sucheArtikel(n).slice(0, 12), genau = tr.some((a) => kl(a.n) === kl(n)); z.innerHTML = `<div class="kacheln">${tr.map((a) => k(a.n, daheim(a.n) ? "heim-artikel" : "heim-dazu", daheim(a.n))).join("")}</div>${genau || !n ? "" : `<button class="btn btn--linie btn--breit" style="margin-top:.9rem" data-a="heim-dazu" data-n="${esc(n)}">${sym("ui_plus")}<span>„${esc(n)}“ als eigenen Artikel</span></button>`}`; return; }
    const l = alle("zuhause");
    z.innerHTML = (l.length ? nachGruppen(l).map(([g, x]) => `<h2 class="gruppe">${g.name}</h2><div class="kacheln">${x.map((e) => k(e.n, "heim-artikel", true)).join("")}</div>`).join("") : `<div class="leer">${sym("ui_home")}<h2>Noch nichts eingetragen</h2><p>Trag oben ein, was ihr daheim habt. Was du auf der Einkaufsliste abhakst, kommt von selbst dazu.</p></div>`)
        + `<h2 class="gruppe" style="margin-top:1.8rem">Artikel hinzufügen</h2>` + gruppen().map((g) => { const auf = gefaltet === g.id, x = auf ? [...artikel.values()].filter((a) => a.k === g.id) : []; return `<section class="falt"><button data-a="falten" data-id="${g.id}" aria-expanded="${auf}">${sym(g.icon)}${g.name}${sym("ui_down")}</button>${auf ? `<div class="kacheln">${x.map((a) => k(a.n, daheim(a.n) ? "heim-artikel" : "heim-dazu", daheim(a.n))).join("")}</div>` : ""}</section>`; }).join("");
}
const speiseBox = (s) => `<div class="speise-box">${speiseKachel(s, "speise")}<button class="rund stern" data-a="favorit" data-id="${s.id}" aria-pressed="${!!s.fav}" aria-label="${esc(s.n)}: Favorit">${sym("ui_star")}</button><button class="rund mehr" data-a="speise-menue" data-id="${s.id}" aria-label="${esc(s.n)}: bearbeiten oder löschen">${sym("ui_dots")}</button></div>`;
const favZuerst = (a, b) => (b.fav || 0) - (a.fav || 0) || a.n.localeCompare(b.n, "de");
function zeichneSpeisen() {
    const t = kl(speiseSuche), l = alle("speisen").filter((s) => !t || kl(s.n).includes(t) || s.zut.some((z) => kl(z.a).includes(t))).sort((a, b) => a.n.localeCompare(b.n, "de"));
    const f = l.filter((s) => s.fav), r = l.filter((s) => !s.fav), gitter = (x) => `<div class="speisen">${x.map(speiseBox).join("")}</div>`;
    $("#speisen").innerHTML = l.length ? (f.length ? `<h2 class="gruppe">Favoriten</h2>${gitter(f)}` : "") + (r.length ? (f.length ? `<h2 class="gruppe" style="margin-top:1.6rem">Weitere Speisen</h2>` : "") + gitter(r) : "")
        : t ? `<div class="leer"><h2>Nichts gefunden</h2><p>Keine Speise passt zu „${esc(speiseSuche)}“.</p></div>`
        : `<div class="leer">${sym("ui_book")}<h2>Noch keine Speisen</h2><p>Leg euer erstes Rezept an oder übernimm eines aus den Vorschlägen.</p><button class="btn btn--voll" data-a="speise-neu">${sym("ui_plus")}Speise anlegen</button><button class="btn btn--text" data-a="reiter" data-id="ideen">Vorschläge ansehen</button></div>`;
    ladeBilder($("#speisen"));
}
const amTag = (d) => alle("plan").filter((p) => p.d === d && speise(p.s)).sort((a, b) => a.id < b.id ? -1 : 1);
function wocheHtml() {
    const tage = [0, 1, 2, 3, 4, 5, 6].map((i) => plus(woche, i)), h = heute(), offenePlaene = tage.filter((d) => d >= h).flatMap(amTag).filter((p) => !p.l), geplant = tage.flatMap(amTag).length;
    const diff = Math.round((alsDatum(woche) - alsDatum(montag(h))) / TAG / 7), kurz = (d) => alsDatum(d).toLocaleDateString("de-AT", { day: "numeric", month: "short" });
    return `<div class="woche"><button class="rund" data-a="woche" data-n="-7" aria-label="Woche zurück">${sym("ui_left")}</button><h2>${{ 0: "Diese Woche", 1: "Nächste Woche", "-1": "Letzte Woche" }[diff] || "Woche"}<small>${kurz(tage[0])} bis ${kurz(tage[6])}</small></h2><button class="rund" data-a="woche" data-n="7" aria-label="Woche vor">${sym("ui_right")}</button></div>`
        + tage.map((d) => { const l = amTag(d); return `<section class="tag ${d < h ? "vorbei" : d === h ? "heute" : ""}"><div class="tag__datum">${WT[alsDatum(d).getDay()]}<b>${alsDatum(d).getDate()}</b></div><div>${l.map((p) => { const s = speise(p.s); return `<div class="wisch"><button class="wisch__weg" data-a="plan-weg" data-id="${p.id}" tabindex="-1" aria-label="${esc(s.n)} aus dem Plan löschen">${sym("ui_trash")}<span>Löschen</span></button><button class="plan" data-a="plan" data-id="${p.id}"><span class="bild ${farbe(s)}">${s.foto ? `<img data-foto="${esc(s.foto)}" alt="">` : sym(s.icon || "ui_pot")}</span><span><b>${esc(s.n)}</b><small>${p.p} ${p.p === 1 ? "Person" : "Personen"}${p.l ? ", Zutaten auf der Liste" : ""}</small></span></button></div>`; }).join("") || `<span class="tag__leer">Noch nichts geplant</span>`}</div><button class="rund" data-a="plan-neu" data-d="${d}" aria-label="Speise für ${esc(lang(d))} wählen">${sym("ui_plus")}</button></section>`; }).join("")
        + `<div class="fuss"><button class="btn btn--voll btn--breit" data-a="woche-liste" ${offenePlaene.length ? "" : "disabled"}>${sym("ui_basket")}Zutaten auf die Einkaufsliste</button>${geplant && !offenePlaene.length ? `<p class="hinweis">Für die geplanten Speisen ab heute steht alles schon auf der Liste.</p>` : ""}</div>`;
}
const FILTER = [["alle", "Alle"], ["schnell", "Bis 30 Min."], ["veggie", "Ohne Fleisch"], ["fleisch", "Mit Fleisch"], ["fisch", "Fisch"], ["suess", "Süß"]];
function ideenHtml() {
    if (!hole("bereit", NICHT)) return `<div class="leer">${sym("ui_filter")}<h2>Was mögt ihr nicht?</h2><p>Hakt zuerst Zutaten ab, die ihr nicht mögt. Gerichte damit werden nicht vorgeschlagen.</p><button class="btn btn--voll btn--breit" data-a="nicht">Liste ausfüllen</button><button class="btn btn--text" data-a="bereit">Überspringen, wir mögen alles</button></div>`;
    const passt = VORSCHLAEGE.filter((v) => !v.zut.some((z) => magNicht(z.a))), weg = VORSCHLAEGE.length - passt.length;
    const zufall = (v) => { let h = misch * 2654435761 >>> 0; for (const c of v.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
    const l = passt.filter((v) => !uebernommen(v)).filter((v) => filter === "alle" || (filter === "schnell" ? v.min <= 30 : filter === "suess" ? v.suess : filter === "veggie" ? v.art === "veggie" && !v.suess : v.art === filter)).sort((a, b) => zufall(a) - zufall(b));
    const nein = nichtListe();
    return `<button class="haken" style="margin:.35rem 0 .6rem" data-a="nicht">${sym("ui_filter")}<span>${nein.length ? `Ohne ${esc(nein.slice(0, 3).join(", "))}${nein.length > 3 ? ` und ${nein.length - 3} weitere` : ""}` : "Keine Zutat ausgeschlossen"}${weg ? `<br><small>${weg} ${weg === 1 ? "Gericht passt" : "Gerichte passen"} deshalb nicht</small>` : ""}</span>${sym("ui_right")}</button>
        <div class="chips">${FILTER.map(([id, n]) => `<button class="chip" data-a="filter" data-id="${id}" aria-pressed="${filter === id}">${n}</button>`).join("")}</div>
        ${l.length ? speiseKachel(l[0], "speise", true) + `<div class="speisen">${l.slice(1).map((v) => speiseKachel(v, "speise")).join("")}</div><div class="fuss"><button class="btn btn--linie btn--breit" data-a="mischen">${sym("ui_shuffle")}Neu mischen</button></div>` : `<div class="leer"><h2>Hier ist nichts mehr übrig</h2><p>Alle passenden Gerichte sind schon bei euren Speisen, oder die Auswahl ist zu eng.</p></div>`}`;
}

/* ==========================================================
   Bögen: Stapel offener Dialoge
========================================================== */
const stapel = [];
function oeffne(html, { ganz = false, name = "", neu, klein, ...rest } = {}) {
    $("#meldung").classList.remove("auf");
    const s = document.createElement("div"); s.className = "schleier"; const b = document.createElement("section");
    b.className = "bogen" + (ganz ? " ganz" : klein ? " klein" : ""); if (klein) s.classList.add("hell"); b.tabIndex = -1; b.setAttribute("role", "dialog"); b.setAttribute("aria-modal", "true"); b.setAttribute("aria-label", name);
    $("#boegen").append(s, b); const e = { s, b, zurueck: document.activeElement, neu, ...rest }; stapel.push(e); b.innerHTML = html; ladeBilder(b); if (klein) stelleHin(b, klein);
    s.addEventListener("click", () => { if (!e.fest) schliesse(); }); document.body.classList.add("fest"); b.offsetWidth; s.classList.add("auf"); b.classList.add("auf"); b.focus({ preventScroll: true }); return e;
}
/* Kleines Fenster neben dem gedrückten Element, immer ganz im Bild */
function stelleHin(b, r) { const x = Math.max(12, Math.min(r.left + r.width / 2 - b.offsetWidth / 2, innerWidth - b.offsetWidth - 12)), y = Math.max(80, Math.min(r.top + r.height * .3, innerHeight - b.offsetHeight - 110)); b.style.left = x + "px"; b.style.top = y + "px"; }
function schliesse(alleZu) { do { const e = stapel.pop(); if (!e) break; e.s.classList.remove("auf"); e.b.classList.remove("auf"); setTimeout(() => { e.s.remove(); e.b.remove(); }, 300); if (e.zu) e.zu(); if (e.zurueck && e.zurueck.isConnected) e.zurueck.focus({ preventScroll: true }); } while (alleZu && stapel.length); if (!stapel.length) document.body.classList.remove("fest"); }
const oben = () => stapel[stapel.length - 1];
function erneuere() { const e = oben(); if (!e || !e.neu) return; const y = $(".bogen__inhalt", e.b)?.scrollTop; e.b.innerHTML = e.neu(); if (y) $(".bogen__inhalt", e.b).scrollTop = y; ladeBilder(e.b); }
const kopfzeile = (t, u) => `<div class="bogen__kopf"><div><h2>${esc(t)}</h2>${u ? `<p>${esc(u)}</p>` : ""}</div><button class="rund" data-a="zu" aria-label="Schließen">${sym("ui_x")}</button></div>`;
function frage(titel, text, knopf, tun) { const e = oeffne(`${kopfzeile(titel)}<div class="bogen__inhalt"><p>${esc(text)}</p></div><div class="bogen__fuss"><button class="btn btn--linie" data-a="zu">Abbrechen</button><button class="btn btn--rot" data-ja>${esc(knopf)}</button></div>`, { name: titel }); $("[data-ja]", e.b).onclick = () => { schliesse(); tun(); }; }
const waehleMenge = (n, aktion) => `<div class="zahl"><button class="rund" data-a="${aktion}" data-n="-1" aria-label="Eine Person weniger">${sym("ui_minus")}</button><span>${n} ${n === 1 ? "Person" : "Personen"}</span><button class="rund" data-a="${aktion}" data-n="1" aria-label="Eine Person mehr">${sym("ui_plus")}</button></div>`;

/* Speise ansehen */
function zeigeSpeise(id, plan) {
    let s = speise(id); if (!s) return; const e = oeffne("", { ganz: true, name: s.n, personen: plan ? plan.p : s.p || 2, speiseId: id, planId: plan && plan.id });
    e.neu = () => {
        s = speise(e.speiseId); if (!s) return ""; const f = e.personen / (s.p || 2), schon = s.vorschlag && uebernommen(s);
        const nein = [...new Set(s.zut.filter((z) => magNicht(z.a)).map((z) => art(z.a).n))];
        return `<div class="schweb"><button class="rund" data-a="zu" aria-label="Zurück">${sym("ui_left")}</button>${s.vorschlag ? "" : `<span class="zeile"><button class="rund stern" data-a="favorit" data-id="${s.id}" aria-pressed="${!!s.fav}" aria-label="Favorit">${sym("ui_star")}</button><button class="rund" data-a="speise-bearbeiten" data-id="${s.id}" aria-label="Bearbeiten">${sym("ui_edit")}</button></span>`}</div>
        <div class="bogen__inhalt detail"><div class="titelbild ${farbe(s)}">${s.foto ? `<img data-foto="${esc(s.foto)}" alt="${esc(s.n)}">` : HOEHEN + sym(s.icon || "ui_pot", "i motiv")}</div>
        <h2 class="name" lang="de">${esc(s.n)}</h2><p class="meta">${s.min ? `<span>${sym("ui_clock")}${dauer(s.min)}</span>` : ""}${e.planId ? `<span>${sym("ui_week")}${esc(lang(hole("plan", e.planId)?.d || heute()))}</span>` : ""}</p>
        ${nein.length ? `<p class="hinweis" style="margin-top:.9rem">Mögt ihr nicht: ${esc(nein.join(", "))}</p>` : ""}
        <div class="abschnitt"><h3>Zutaten</h3>${waehleMenge(e.personen, "personen")}</div>
        ${s.zut.length ? `<ul class="zutaten">${s.zut.map((z) => `<li><span>${esc(mengeText(z.m && z.m * f, z.e))}</span><span>${esc(z.a)}</span></li>`).join("")}</ul>` : `<p class="hinweis">Noch keine Zutaten eingetragen.</p>`}
        ${s.text ? `<div class="abschnitt"><h3>Zubereitung</h3></div><ol class="schritte">${s.text.split(/\n+/).map((t) => t.replace(/^\s*(\d+[.)]|[-•])\s*/, "").trim()).filter(Boolean).map((t) => `<li><span>${esc(t)}</span></li>`).join("")}</ol>` : ""}
        ${s.vorschlag ? `<div class="fuss"><button class="btn btn--linie btn--breit" data-a="uebernehmen" ${schon ? "disabled" : ""}>${sym(schon ? "ui_check" : "ui_book")}${schon ? "Bei euren Speisen" : "Zu unseren Speisen"}</button></div>` : ""}
        ${e.planId ? `<div class="fuss"><button class="btn btn--text rot" data-a="plan-weg" data-id="${e.planId}">Aus dem Wochenplan nehmen</button></div>` : ""}${s.vorschlag || e.planId ? "" : `<div class="fuss"><button class="btn btn--text rot" data-a="speise-weg" data-id="${s.id}">${sym("ui_trash")}Speise löschen</button></div>`}</div>
        <div class="bogen__fuss">${e.planId ? "" : `<button class="btn btn--linie" data-a="tag-waehlen">${sym("ui_week")}Einplanen</button>`}<button class="btn btn--voll" data-a="speise-liste" ${s.zut.length ? "" : "disabled"}>${sym("ui_basket")}Auf die Liste</button></div>`;
    }; erneuere();
}

/* Zutaten prüfen und auf die Liste setzen */
function pruefeZutaten(posten, danach) {
    const m = new Map();
    for (const { s, p } of posten) for (const z of s.zut) { const a = art(z.a), k = kl(a.n), e = m.get(k) || { n: a.n, a, m: [], aus: new Set() }; if (z.m && !["EL", "TL", "Prise", "Zehe"].includes(z.e)) e.m = addiere(e.m, [{ m: z.m * p / (s.p || 2), e: z.e || "Stk" }]); e.aus.add(s.n); m.set(k, e); }
    const l = [...m.values()].map((e) => ({ ...e, heim: daheim(e.n) })).map((e) => ({ ...e, an: !e.a.grund && !e.heim })), rg = gruppen(), rf = (e) => rg.indexOf(kat(e.a.k)); l.sort((a, b) => rf(a) - rf(b) || a.n.localeCompare(b.n, "de"));
    const zeile = (e) => `<button class="haken" data-a="zutat-an" data-i="${l.indexOf(e)}" aria-pressed="${e.an}">${e.a.icon ? sym(e.a.icon) : ""}<span>${esc(e.n)}<small> ${esc(listenMenge(e))}</small></span><em>${sym("ui_check")}</em></button>`;
    oeffne("", { name: "Zutaten auswählen", zutaten: l, danach, neu: () => { const a = l.filter((e) => !e.a.grund && !e.heim), h = l.filter((e) => e.heim), b = l.filter((e) => e.a.grund && !e.heim), n = l.filter((e) => e.an).length; return `${kopfzeile("Was fehlt daheim?", posten.length === 1 ? posten[0].s.n : `${posten.length} Speisen`)}<div class="bogen__inhalt">${a.map(zeile).join("") || `<p class="hinweis">Alles, was ihr einkaufen müsstet, ist schon daheim.</p>`}${h.length ? `<h3 class="titel">Zuhause vorhanden</h3>${h.map(zeile).join("")}` : ""}${b.length ? `<h3 class="titel">Meistens daheim</h3>${b.map(zeile).join("")}` : ""}</div><div class="bogen__fuss"><button class="btn btn--voll" data-a="zutaten-ok">${n ? `${n} Artikel auf die Liste` : "Alles da, nichts nötig"}</button></div>`; } }); erneuere();
}
/* Nach Zuhause: steht dann nicht mehr auf der Einkaufsliste */
function nachHause(n) { n = sorgeFuerArtikel(n); const k = kl(n), e = hole("liste", k); setze("zuhause", k, { n }); if (e && e.da) setze("liste", k, { da: 0 }); }
function aufDieListe(n, m = [], notiz = "", aus = []) {
    n = sorgeFuerArtikel(n); const k = kl(n), alt = hole("liste", k), da = alt && alt.da;
    setze("liste", k, { n, m: addiere(da ? alt.m : [], m), notiz: da ? alt.notiz || notiz : notiz, aus: [...new Set([...(da ? alt.aus || [] : []), ...aus])], da: 1 });
    if (daheim(n)) loesche("zuhause", k);
}

/* Artikel: Menge und Notiz */
function zeigeArtikel(n, neu) {
    const k = kl(n), e = hole("liste", k), a = art(n), auf = !!(e && e.da);
    if (!auf && !artikel.has(k)) return;
    const symbole = a.eigenId ? `<label class="titel">Symbol</label><div class="symbole"><button class="symbolwahl" data-a="symbol-wahl" data-i="" aria-pressed="${!a.icon}" aria-label="Anfangsbuchstabe"><i>${esc([...a.n][0].toUpperCase())}</i></button>${symbolWahl().map((i) => `<button class="symbolwahl" data-a="symbol-wahl" data-i="${i}" aria-pressed="${i === a.icon}" aria-label="${i}">${sym(i)}</button>`).join("")}</div>` : "";
    const b = oeffne(`${kopfzeile(a.n, neu ? "Neuer eigener Artikel, steht auf der Liste" : a.eigenId ? "Eigener Artikel" : kat(a.k).name)}<div class="bogen__inhalt">`
        + (auf ? `<label class="titel" for="art-menge">Menge oder Notiz</label><input class="feld" id="art-menge" value="${esc(listenText(e))}" placeholder="z. B. 500 g, Bio" autocomplete="off" enterkeyhint="done"><div class="chips chips--um" style="margin-top:.7rem">${["1 Stk", "2 Stk", "250 g", "500 g", "1 kg", "1 l", "1 Pkg", "Bio", "Aktion"].map((t) => `<button class="chip" data-a="menge-chip" data-n="${t}">${t}</button>`).join("")}</div>${e.aus && e.aus.length ? `<p class="hinweis" style="margin-top:1rem">Für ${esc(e.aus.join(", "))}</p>` : ""}` : "")
        + (a.eigenId ? `<label class="titel" for="art-kat">Bereich</label><select class="feld" id="art-kat">${gruppen().map((c) => `<option value="${c.id}" ${c.id === a.k ? "selected" : ""}>${c.name}</option>`).join("")}</select>${symbole}` : "")
        + `<button class="btn btn--text rot" style="margin-top:1rem" data-a="artikel-weg" data-n="${esc(a.n)}">${sym("ui_trash")}Artikel ganz löschen</button><p class="hinweis">${a.eigenId ? "Verschwindet aus „Eigene Artikel“, von der Einkaufsliste und aus „Zuhause“." : "Verschwindet aus „Alle Artikel“. Zurückholen in den Einstellungen oder einfach wieder eintippen."}</p></div>`
        + `<div class="bogen__fuss">${auf ? `<button class="btn btn--linie" style="color:var(--rot)" data-a="liste-weg" data-n="${esc(a.n)}">${sym("ui_trash")}Nicht kaufen</button>` : `<button class="btn btn--linie" data-a="drauf-zu" data-n="${esc(a.n)}">${sym("ui_basket")}Auf die Liste</button>`}<button class="btn btn--voll" data-a="artikel-ok" data-n="${esc(a.n)}">Fertig</button></div>`, { name: a.n });
    const f = $("#art-menge", b.b); if (f) f.addEventListener("keydown", (ev) => { if (ev.key === "Enter") $("[data-a=artikel-ok]", b.b).click(); });
}
function liesMengenfeld(t) { const m = [], r = []; for (const x of t.split(/\s*(?:\+|,(?=\s|$))\s*/)) { const g = liesMenge(x); if (g) m.push(g); else if (x.trim()) r.push(x.trim()); } return { m: addiere([], m), notiz: r.join(", ") }; }

/* Speise anlegen und bearbeiten */
function bearbeite(id) {
    const s = id ? hole("speisen", id) : null, w = s ? JSON.parse(JSON.stringify(s)) : { n: "", p: 2, min: 30, zut: [], text: "", foto: null };
    if (!w.zut.length) w.zut.push({ m: null, e: "g", a: "" }); const start = JSON.stringify(w);
    const zut = (z, i) => `<div class="zut"><input class="feld" data-z="m" data-i="${i}" inputmode="decimal" placeholder="Zahl" aria-label="Menge" value="${z.m ? String(Math.round(z.m * 100) / 100).replace(".", ",") : ""}"><select class="feld" data-z="e" data-i="${i}" aria-label="Einheit">${EINHEITEN.map((e) => `<option value="${e}" ${e === z.e ? "selected" : ""}>${e || "–"}</option>`).join("")}</select><input class="feld" data-z="a" data-i="${i}" placeholder="Zutat" aria-label="Zutat" autocomplete="off" value="${esc(z.a)}"><button class="rund" data-a="zut-weg" data-i="${i}" aria-label="Zutat entfernen">${sym("ui_x")}</button></div><div class="vorschlagsliste" data-treffer="${i}" hidden></div>`;
    const e = oeffne("", { ganz: true, name: "Speise bearbeiten", w, speiseId: id, start });
    e.neu = () => `${kopfzeile(id ? "Speise bearbeiten" : "Neue Speise")}<div class="bogen__inhalt">
        <div class="fotofeld">${w.foto ? `<img data-foto="${esc(w.foto)}" alt="">` : `${sym("ui_cam")}<span>Foto hinzufügen</span>`}<input type="file" id="sp-foto" accept="image/*" aria-label="Foto wählen"></div>${w.foto ? `<button class="btn btn--text rot" data-a="foto-weg">Foto entfernen</button>` : ""}
        <label class="titel" for="sp-name">Name</label><input class="feld" id="sp-name" value="${esc(w.n)}" placeholder="z. B. Omas Gulasch" maxlength="70" autocomplete="off">
        <div class="zeile" style="align-items:flex-end;justify-content:space-between"><div><span class="titel">Rezept für</span>${waehleMenge(w.p, "sp-personen")}</div><div style="width:7.5rem"><label class="titel" for="sp-min">Minuten</label><input class="feld" id="sp-min" inputmode="numeric" value="${w.min || ""}"></div></div>
        <span class="titel">Zutaten</span><div id="sp-zut">${w.zut.map(zut).join("")}</div><button class="btn btn--linie btn--breit" data-a="zut-neu">${sym("ui_plus")}Zutat</button>
        <label class="titel" for="sp-text">Rezept</label><textarea class="feld" id="sp-text" placeholder="Jeden Schritt in eine eigene Zeile schreiben">${esc(w.text)}</textarea>
        ${id ? `<button class="btn btn--text rot" style="margin-top:.8rem" data-a="speise-weg" data-id="${id}">Speise löschen</button>` : ""}</div><div class="bogen__fuss"><button class="btn btn--voll" data-a="speise-ok">Speichern</button></div>`;
    erneuere();
}
function speichereSpeise(e) {
    const w = e.w, n = w.n.trim(); if (!n) { meldung("Bitte gib der Speise einen Namen."); $("#sp-name").focus(); return; }
    const zut = w.zut.filter((z) => z.a.trim()).map((z) => ({ m: z.m, e: z.m ? z.e : "", a: sorgeFuerArtikel(z.a) }));
    const id = e.speiseId || neueId(); setze("speisen", id, { n, p: w.p, min: w.min || null, icon: w.icon || "", zut, text: w.text.trim(), foto: w.foto || null, von: w.von || "" });
    schliesse(); if (oben() && oben().speiseId === id) { oben().personen = w.p; erneuere(); } zeichne(); meldung(`${n} gespeichert`);
}

/* Speise für einen Tag wählen */
function waehleSpeise(d) {
    const e = oeffne("", { name: "Speise wählen", tag: d, q: "" });
    const liste = () => { const t = kl(e.q), z = (s) => `<button class="haken" data-a="einplanen" data-id="${esc(s.id)}"><span class="bild ${farbe(s)}" style="flex:none">${s.foto ? `<img data-foto="${esc(s.foto)}" alt="">` : sym(s.icon || "ui_pot")}</span><span>${esc(s.n)}${s.min ? `<br><small>${dauer(s.min)}</small>` : ""}</span>${sym("ui_plus")}</button>`;
        const a = alle("speisen").filter((s) => !t || kl(s.n).includes(t)).sort(favZuerst), b = VORSCHLAEGE.filter((v) => !uebernommen(v) && (!t || kl(v.n).includes(t)) && !v.zut.some((q) => magNicht(q.a)));
        return (a.length ? `<h3 class="titel" style="margin-top:0">Unsere Speisen</h3>${a.map(z).join("")}` : "") + (b.length ? `<h3 class="titel">Vorschläge</h3>${b.map(z).join("")}` : "") || `<p class="hinweis">Nichts gefunden.</p>`; };
    e.b.innerHTML = `${kopfzeile("Was gibt es?", lang(d))}<div style="padding:.3rem 1.25rem .6rem"><input class="feld" id="wahl-suche" placeholder="Suchen" aria-label="Speise suchen" autocomplete="off"></div><div class="bogen__inhalt" id="wahl-liste" style="min-height:55dvh">${liste()}</div>`; ladeBilder(e.b);
    $("#wahl-suche", e.b).addEventListener("input", (ev) => { e.q = ev.target.value; $("#wahl-liste", e.b).innerHTML = liste(); ladeBilder(e.b); });
}
function waehleTag(id, personen) { const h = heute(); oeffne(`${kopfzeile("Wann gibt es das?", speise(id).n)}<div class="bogen__inhalt">${[...Array(14)].map((_, i) => plus(h, i)).map((d, i) => `<button class="haken" data-a="einplanen" data-id="${esc(id)}" data-d="${d}" data-p="${personen}"><span>${i === 0 ? "Heute, " : i === 1 ? "Morgen, " : ""}${esc(lang(d))}${amTag(d).length ? `<br><small>${esc(amTag(d).map((p) => speise(p.s).n).join(", "))}</small>` : ""}</span>${sym("ui_plus")}</button>`).join("")}</div>`, { name: "Tag wählen" }); }

/* Mögen wir nicht */
function zeigeNicht() {
    const e = oeffne("", { ganz: true, name: "Mögen wir nicht", q: "", zu: () => { zeichne(); } });
    const liste = () => { const t = kl(e.q); return KATEGORIEN.map((k) => { const l = [...artikel.values()].filter((a) => a.k === k.id && !a.nichtWaehlbar && (!t || kl(a.n).includes(t) || a.such.some((s) => s.startsWith(t)))); return l.length ? `<h3 class="titel">${k.name}</h3>${l.map((a) => `<button class="haken nein" data-a="nicht-an" data-n="${esc(a.n)}" aria-pressed="${magNicht(a.n)}">${a.icon ? sym(a.icon) : ""}<span>${esc(a.n)}</span><em>${sym("ui_x")}</em></button>`).join("")}` : ""; }).join("") || `<p class="hinweis">Nichts gefunden.</p>`; };
    e.liste = () => { $("#nicht-liste", e.b).innerHTML = liste(); };
    e.zeichne = () => { const n = nichtListe().length; e.b.innerHTML = `${kopfzeile("Mögen wir nicht", "Abgehakte Zutaten kommen in den Vorschlägen nicht vor")}<div style="padding:.4rem 1.25rem .6rem;display:grid;gap:.6rem"><input class="feld" id="nicht-suche" placeholder="Zutat suchen" aria-label="Zutat suchen" autocomplete="off" value="${esc(e.q)}"></div><div class="bogen__inhalt" id="nicht-liste">${liste()}</div><div class="bogen__fuss"><button class="btn btn--voll" data-a="nicht-ok">Fertig<span id="nicht-n">${n ? ` (${n})` : ""}</span></button></div>`; $("#nicht-suche", e.b).addEventListener("input", (ev) => { e.q = ev.target.value; e.liste(); }); };
    e.zeichne();
}
/* Reihenfolge der Artikelgruppen: am Griff ziehen oder mit den Pfeilen */
function zeigeOrdnung() {
    const e = oeffne("", { name: "Reihenfolge", zu: () => zeichne() });
    e.neu = () => `${kopfzeile("Reihenfolge", "Zieh die Gruppen so, wie die Abteilungen in eurem Geschäft kommen")}<div class="bogen__inhalt"><div id="ordnung">${gruppen().map((k, i, l) => `<div class="gruppenzeile" data-g="${k.id}"><span class="griff">${sym("ui_grip")}</span>${sym(k.icon)}<span>${k.name}</span><button class="rund" data-a="gruppe-um" data-id="${k.id}" data-n="-1" aria-label="${k.name} nach oben" ${i ? "" : "disabled"}>${sym("ui_up")}</button><button class="rund" data-a="gruppe-um" data-id="${k.id}" data-n="1" aria-label="${k.name} nach unten" ${i < l.length - 1 ? "" : "disabled"}>${sym("ui_down")}</button></div>`).join("")}</div><button class="btn btn--text" data-a="ordnung-standard">Standard wiederherstellen</button></div><div class="bogen__fuss"><button class="btn btn--voll" data-a="zu">Fertig</button></div>`;
    erneuere();
}
function verschiebe(id, n) { const l = gruppen().map((k) => k.id), i = l.indexOf(id), j = i + n; if (j < 0 || j >= l.length) return; l.splice(j, 0, l.splice(i, 1)[0]); setze("ordnung", "gruppen", { v: l }); erneuere(); }
document.addEventListener("pointerdown", (ev) => {
    const g = ev.target.closest(".griff"); if (!g) return; ev.preventDefault(); const z = g.parentElement, w = z.parentElement; z.classList.add("zieht"); g.setPointerCapture(ev.pointerId);
    const mitte = (x) => { const b = x.getBoundingClientRect(); return b.top + b.height / 2; };
    const zieh = (m) => { const r = w.closest(".bogen__inhalt"), k = r.getBoundingClientRect(); if (m.clientY > k.bottom - 40) r.scrollTop += 10; else if (m.clientY < k.top + 40) r.scrollTop -= 10; 
        /* Immer nur die Nachbarn umsetzen: wird die gezogene Zeile selbst umgehängt, verliert der Browser den Finger */
        for (let x; (x = z.previousElementSibling) && m.clientY < mitte(x);) w.insertBefore(x, z.nextSibling);
        for (let x; (x = z.nextElementSibling) && m.clientY > mitte(x);) w.insertBefore(x, z);
    };
    const ende = () => { g.removeEventListener("pointermove", zieh); z.classList.remove("zieht"); setze("ordnung", "gruppen", { v: [...w.children].map((x) => x.dataset.g) }); erneuere(); };
    g.addEventListener("pointermove", zieh); g.addEventListener("pointerup", ende, { once: true }); g.addEventListener("pointercancel", ende, { once: true });
});
/* Hell und dunkel, gemerkt je Gerät wie in der Kontrollbasis */
const MODUS = "bergliacht-kochen-modus", istDunkel = () => document.documentElement.dataset.mode === "dark";
function setzeModus(dunkel) {
    if (dunkel) document.documentElement.dataset.mode = "dark"; else delete document.documentElement.dataset.mode;
    try { localStorage.setItem(MODUS, dunkel ? "dark" : "light"); } catch (e) {}
    $("meta[name=theme-color]").content = dunkel ? "#09090B" : "#2c2620"; $("#modus").setAttribute("aria-pressed", dunkel); const r = $("#modus-regler"); if (r) r.checked = dunkel;
}
function zeigeEinstellungen() {
    oeffne(`${kopfzeile(person(ich).name, zugang ? "Angemeldet" : "Entwurf, gespeichert nur auf diesem Gerät")}<div class="bogen__inhalt"><label class="haken">${sym("ui_moon")}<span>Dunkler Modus<br><small>Nur auf diesem Handy</small></span><input class="regler" type="checkbox" role="switch" id="modus-regler" ${istDunkel() ? "checked" : ""}></label><button class="haken" data-a="nicht">${sym("ui_filter")}<span>Mögen wir nicht<br><small>${nichtListe().length || "Keine"} ${nichtListe().length === 1 ? "Zutat" : "Zutaten"}</small></span>${sym("ui_right")}</button><button class="haken" data-a="ordnung">${sym("ui_sort")}<span>Reihenfolge der Artikelgruppen<br><small>So wie die Abteilungen in eurem Geschäft</small></span>${sym("ui_right")}</button>${alle("weg").length ? `<button class="haken" data-a="weg-liste">${sym("ui_trash")}<span>Gelöschte Artikel<br><small>${alle("weg").length} ${alle("weg").length === 1 ? "Artikel" : "Artikel"}, antippen zum Zurückholen</small></span>${sym("ui_right")}</button>` : ""}<button class="haken" data-a="abmelden">${sym("ui_logout")}<span>${zugang ? "Abmelden" : "Person wechseln"}</span></button>${zugang ? "" : `<button class="haken" data-a="entwurf-neu">${sym("ui_trash")}<span>Entwurf zurücksetzen<br><small>Beispieldaten neu laden</small></span></button>`}</div>`, { name: "Einstellungen" });
}

/* Meldung mit Rückgängig */
let meldungT; function meldung(t, zurueck) { const m = $("#meldung"), b = $("button", m); $("span", m).textContent = t; b.hidden = !zurueck; b.onclick = () => { m.classList.remove("auf"); zurueck(); }; m.classList.add("auf"); clearTimeout(meldungT); meldungT = setTimeout(() => m.classList.remove("auf"), zurueck ? 5000 : 2600); }
const sichere = (teil, id) => { const v = daten[teil][id] ? { ...daten[teil][id] } : null; return () => { if (v) { const { u, ...r } = v; daten[teil][id] = { u }; setze(teil, id, r); } else loesche(teil, id); baueArtikel(); zeichne(); }; };
function zeigeStand(k, t) { const s = $("#stand"); s.className = "stand" + (k ? " is-" + k : ""); s.textContent = t; }

/* ==========================================================
   Aktionen
========================================================== */
const TUN = {
    reiter(b) { ansicht = b.dataset.id; suchtext = ""; $("#ansicht").innerHTML = ""; zeichne(); scrollTo(0, 0); },
    sync() { if (zugang) { zeigeStand("laeuft", "Lädt …"); sync(); } },
    zu() { const e = oben(); if (e.w && JSON.stringify(e.w) !== e.start) return frage("Änderungen verwerfen?", "Die Speise ist noch nicht gespeichert.", "Verwerfen", () => schliesse()); schliesse(); },
    einstellungen: zeigeEinstellungen, modus() { setzeModus(!istDunkel()); },
    falten(b) { gefaltet = gefaltet === b.dataset.id ? "" : b.dataset.id; ansicht === "zuhause" ? zeichneHeim() : zeichneListe(); },
    "suche-leeren"() { suchtext = ""; $("#suche").value = ""; zeichneListe(); $("#suche").focus(); },
    drauf(b) { const war = daheim(b.dataset.n), k = kl(b.dataset.n), z1 = sichere("liste", k), z2 = sichere("zuhause", k), s = suchtext ? liesEingabe(suchtext) : { m: [] }; aufDieListe(b.dataset.n, s.m); if (suchtext) { suchtext = ""; $("#suche").value = ""; } kopf(); zeichneListe(); if (war) meldung(`${b.dataset.n} war als daheim eingetragen`, () => { z1(); z2(); }); },
    eigener() { const s = liesEingabe(suchtext); aufDieListe(s.n, s.m); suchtext = ""; $("#suche").value = ""; kopf(); zeichneListe(); zeigeArtikel(art(s.n).n, true); },
    abhaken(b) { const n = b.dataset.n, k = kl(n), z1 = sichere("liste", k), z2 = sichere("zuhause", k), z = () => { z1(); z2(); }; nachHause(n); b.parentElement.classList.add("weg"); setTimeout(() => { kopf(); if (ansicht === "einkauf") zeichneListe(); }, 200); meldung(`${n} ist jetzt zuhause`, z); },
    "liste-weg"(b) { const n = b.dataset.n, z = sichere("liste", kl(n)); loesche("liste", kl(n)); schliesse(); zeichne(); meldung(`${n} gelöscht`, z); },
    "heim-leeren"() { suchtext = ""; $("#heimsuche").value = ""; zeichneHeim(); $("#heimsuche").focus(); },
    "heim-dazu"(b) { const n = b.dataset.n, auf = (hole("liste", kl(n)) || {}).da; nachHause(n); suchtext = ""; $("#heimsuche").value = ""; kopf(); zeichneHeim(); if (auf) meldung(`${art(n).n} ist von der Einkaufsliste genommen`); },
    "heim-artikel"(b) { const n = b.dataset.n; oeffne(`${kopfzeile(n, "Ist zuhause")}<div class="bogen__inhalt"><button class="haken" data-a="heim-kaufen" data-n="${esc(n)}">${sym("ui_basket")}<span>Aufgebraucht, auf die Einkaufsliste</span></button><button class="haken" data-a="heim-weg" data-n="${esc(n)}">${sym("ui_trash")}<span>Nur aus Zuhause entfernen</span></button></div>`, { name: n }); },
    "heim-kaufen"(b) { aufDieListe(b.dataset.n); schliesse(); zeichne(); meldung(`${b.dataset.n} steht auf der Einkaufsliste`); },
    "heim-weg"(b) { const n = b.dataset.n, z = sichere("zuhause", kl(n)); loesche("zuhause", kl(n)); schliesse(); zeichne(); meldung(`${n} entfernt`, z); },
    ordnung: zeigeOrdnung,
    "gruppe-um"(b) { verschiebe(b.dataset.id, +b.dataset.n); const x = $(`[data-a="gruppe-um"][data-id="${b.dataset.id}"][data-n="${b.dataset.n}"]`, oben().b); if (x) x.focus(); },
    "ordnung-standard"() { loesche("ordnung", "gruppen"); erneuere(); },
    favorit(b) { const s = hole("speisen", b.dataset.id); setze("speisen", s.id, { fav: s.fav ? 0 : 1 }); if (oben() && oben().neu) erneuere(); zeichne(); meldung(s.fav ? `${s.n} ist kein Favorit mehr` : `${s.n} ist jetzt ein Favorit`); },
    "speise-menue"(b) { const s = hole("speisen", b.dataset.id); oeffne(`<h2 lang="de">${esc(s.n)}</h2><button class="haken" data-a="menue-bearbeiten" data-id="${s.id}">${sym("ui_edit")}<span>Bearbeiten</span></button><button class="haken rot" data-a="speise-direkt-weg" data-id="${s.id}">${sym("ui_trash")}<span>Löschen</span></button>`, { name: s.n, klein: b.closest(".speise-box").getBoundingClientRect() }); },
    "speise-direkt-weg"(b) { const id = b.dataset.id, s = hole("speisen", id), weg = [["speisen", id], ...alle("plan").filter((p) => p.s === id).map((p) => ["plan", p.id])], z = weg.map(([t, i]) => sichere(t, i)); for (const [t, i] of weg) loesche(t, i); schliesse(); zeichne(); meldung(`${s.n} gelöscht`, () => z.forEach((f) => f())); },
    ansage: zeigeAnsage, "ansage-hoeren"() { oben().hoeren(); },
    "ansage-an"(b) { const e = oben(), w = e.wahl.get(b.dataset.n) || {}; e.wahl.set(b.dataset.n, { ...w, aus: !w.aus }); e.liste(); },
    "ansage-statt"(b) { const e = oben(); e.wahl.set(b.dataset.n, { n: b.dataset.id, ersetzt: true }); e.liste(); },
    "ansage-ok"() { const l = oben().posten().filter((p) => !p.aus); for (const p of l) aufDieListe(p.n, p.m, p.notiz); schliesse(); zeichne(); meldung(l.length === 1 ? `${l[0].n} steht auf der Einkaufsliste` : `${l.length} Artikel auf die Einkaufsliste gesetzt`); },
    "menue-bearbeiten"(b) { schliesse(); bearbeite(b.dataset.id); },
    artikel(b) { zeigeArtikel(b.dataset.n); },
    "menge-chip"(b) { const f = $("#art-menge"), alt = liesMengenfeld(f.value), neu = liesMengenfeld(b.dataset.n); f.value = listenText(neu.m.length ? { m: neu.m, notiz: alt.notiz } : { m: alt.m, notiz: [...new Set([...alt.notiz.split(", ").filter(Boolean), neu.notiz])].join(", ") }); },
    "artikel-ok"(b) {
        const a = art(b.dataset.n), bo = oben().b, k = $("#art-kat", bo), s = $("[data-a=symbol-wahl][aria-pressed=true]", bo), f = $("#art-menge", bo), e = hole("liste", kl(a.n));
        if (a.eigenId) { const w = {}; if (k && k.value !== a.k) w.k = k.value; if (s && s.dataset.i !== a.icon) w.i = s.dataset.i; if (Object.keys(w).length) { setze("artikel", a.eigenId, w); baueArtikel(); } }
        if (f && e && f.value !== listenText(e)) setze("liste", kl(a.n), liesMengenfeld(f.value));
        schliesse(); zeichne();
    },
    "symbol-wahl"(b) { for (const x of b.parentElement.children) x.setAttribute("aria-pressed", x === b); },
    "drauf-zu"(b) { schliesse(); TUN.drauf(b); },
    /* Ganz löschen: eigene Artikel verschwinden, Standardartikel werden ausgeblendet (Einstellungen → Gelöschte Artikel) */
    "artikel-weg"(b) {
        const a = art(b.dataset.n), k = kl(a.n), zurueck = [a.eigenId ? sichere("artikel", a.eigenId) : sichere("weg", k), sichere("liste", k), sichere("zuhause", k)];
        if (a.eigenId) loesche("artikel", a.eigenId); else setze("weg", k, { n: a.n });
        if (daten.liste[k] && !daten.liste[k].x) loesche("liste", k); if (daheim(a.n)) loesche("zuhause", k);
        baueArtikel(); schliesse(); zeichne(); meldung(`${a.n} gelöscht`, () => zurueck.forEach((f) => f()));
    },
    "weg-liste"() { schliesse(); oeffne("", { name: "Gelöschte Artikel", neu: () => { const l = alle("weg").sort((a, b) => a.n.localeCompare(b.n, "de")); return `${kopfzeile("Gelöschte Artikel", "Antippen holt einen Artikel zurück")}<div class="bogen__inhalt">${l.map((w) => `<button class="haken" data-a="weg-zurueck" data-id="${esc(w.id)}" data-n="${esc(w.n)}">${sym("ui_plus")}<span>${esc(w.n)}</span></button>`).join("") || `<p class="hinweis">Keine gelöschten Artikel.</p>`}</div>`; } }); erneuere(); },
    "weg-zurueck"(b) { loesche("weg", b.dataset.id); baueArtikel(); zeichne(); erneuere(); meldung(`${b.dataset.n} ist wieder da`); },
    "eigen-weg"(b) { const { id, n } = b.dataset; frage(`${n} löschen?`, "Der Artikel verschwindet aus der Liste und aus „Eigene Artikel“.", "Löschen", () => { loesche("artikel", id); loesche("liste", kl(n)); if (daheim(n)) loesche("zuhause", kl(n)); baueArtikel(); schliesse(); zeichne(); }); },
    speise(b) { zeigeSpeise(b.dataset.id); }, "speise-neu"() { bearbeite(null); }, "speise-bearbeiten"(b) { bearbeite(b.dataset.id); },
    personen(b) { oben().personen = Math.min(20, Math.max(1, oben().personen + +b.dataset.n)); if (oben().planId) { setze("plan", oben().planId, { p: oben().personen }); zeichne(); } erneuere(); },
    "sp-personen"(b) { const w = oben().w; w.p = Math.min(20, Math.max(1, w.p + +b.dataset.n)); erneuere(); },
    "zut-neu"() { const w = oben().w; w.zut.push({ m: null, e: "g", a: "" }); erneuere(); $(`[data-z=m][data-i="${w.zut.length - 1}"]`, oben().b).focus(); },
    "zut-weg"(b) { oben().w.zut.splice(+b.dataset.i, 1); erneuere(); },
    "zut-wahl"(b) { const w = oben().w; w.zut[+b.dataset.i].a = b.dataset.n; erneuere(); },
    "foto-weg"() { oben().w.foto = null; erneuere(); }, "speise-ok"() { speichereSpeise(oben()); },
    "speise-weg"(b) { const id = b.dataset.id, s = hole("speisen", id); frage(`${s.n} löschen?`, "Rezept und Foto sind dann weg, auch aus dem Wochenplan.", "Löschen", () => { for (const p of alle("plan")) if (p.s === id) loesche("plan", p.id); loesche("speisen", id); schliesse(true); zeichne(); }); },
    uebernehmen() { const e = oben(), v = speise(e.speiseId); uebernimmVorschlag(v); erneuere(); zeichne(); meldung(`${v.n} ist jetzt bei euren Speisen`); },
    "tag-waehlen"() { waehleTag(oben().speiseId, oben().personen); },
    "speise-liste"() { const e = oben(), s = speise(e.speiseId); pruefeZutaten([{ s, p: e.personen }], () => { if (e.planId) setze("plan", e.planId, { l: 1 }); }); },
    "zutat-an"(b) { const z = oben().zutaten[+b.dataset.i]; z.an = !z.an; erneuere(); },
    "zutaten-ok"() { const e = oben(), l = e.zutaten.filter((z) => z.an); for (const z of l) aufDieListe(z.n, z.m, "", [...z.aus]); e.danach(); schliesse(); if (oben()) erneuere(); zeichne(); meldung(`${l.length} Artikel auf der Einkaufsliste`); },
    woche(b) { woche = plus(woche, +b.dataset.n); zeichne(); }, "plan-neu"(b) { waehleSpeise(b.dataset.d); },
    plan(b) { const p = hole("plan", b.dataset.id); zeigeSpeise(p.s, p); },
    "plan-weg"(b) { const z = sichere("plan", b.dataset.id); loesche("plan", b.dataset.id); schliesse(true); zeichne(); meldung("Aus dem Plan genommen", z); },
    einplanen(b) { let id = b.dataset.id; const d = b.dataset.d || oben().tag, s = speise(id); if (s.vorschlag) id = uebernimmVorschlag(s); setze("plan", neueId(), { d, s: id, p: +b.dataset.p || 2, l: 0 }); schliesse(); if (oben() && oben().neu) erneuere(); zeichne(); meldung(`${s.n} am ${alsDatum(d).toLocaleDateString("de-AT", { weekday: "long" })}`); },
    "woche-liste"() { const l = [0, 1, 2, 3, 4, 5, 6].map((i) => plus(woche, i)).filter((d) => d >= heute()).flatMap(amTag).filter((p) => !p.l); pruefeZutaten(l.map((p) => ({ s: speise(p.s), p: p.p })), () => { for (const p of l) setze("plan", p.id, { l: 1 }); }); },
    filter(b) { const x = $(".chips").scrollLeft; filter = b.dataset.id; zeichne(); $(".chips").scrollLeft = x; }, mischen() { misch++; zeichne(); scrollTo({ top: 0, behavior: "smooth" }); },
    bereit() { setze("bereit", NICHT, { v: 1 }); zeichne(); }, nicht() { zeigeNicht(); },
    "nicht-an"(b) { const an = !magNicht(b.dataset.n); setze("nicht", NICHT + "|" + b.dataset.n, { v: an ? 1 : 0 }); b.setAttribute("aria-pressed", an); const n = nichtListe().length; $("#nicht-n").textContent = n ? ` (${n})` : ""; },
    "nicht-ok"() { setze("bereit", NICHT, { v: 1 }); schliesse(); if (oben()) schliesse(true); zeichne(); },
    abmelden() { const raus = () => { try { localStorage.removeItem(SCHLUESSEL); if (zugang) localStorage.removeItem(SPEICHER); localStorage.removeItem(ICH); } catch (e) {} if (zugang) location.reload(); else { schliesse(true); gestartet = false; anmeldung(); } }; if (zugang && offen) frage("Trotzdem abmelden?", "Die letzten Änderungen sind noch nicht hochgeladen und gehen verloren.", "Abmelden", raus); else raus(); },
    "entwurf-neu"() { daten = leer(); beispiel(); baueArtikel(); schliesse(true); zeichne(); meldung("Beispieldaten geladen"); },
    ich(b) { try { localStorage.setItem(ICH, b.dataset.id); } catch (e) {} starte(null, b.dataset.id); },
};
document.addEventListener("click", (ev) => { if (Date.now() < gehalten) { ev.preventDefault(); return; } const b = ev.target.closest("[data-a]"); if (b && !b.disabled && TUN[b.dataset.a]) TUN[b.dataset.a](b); });
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && stapel.length) TUN.zu(); });
document.addEventListener("submit", (ev) => { if (ev.target.id === "heimform") { ev.preventDefault(); const n = liesEingabe(suchtext).n; if (!n) return; const g = findeGenau(n); TUN["heim-dazu"]({ dataset: { n: g ? g.n : n } }); return; } if (ev.target.id !== "suchform") return; ev.preventDefault(); const s = liesEingabe(suchtext); if (!s.n) return; const g = findeGenau(s.n); if (g) { aufDieListe(g.n, s.m); suchtext = ""; $("#suche").value = ""; kopf(); zeichneListe(); } else TUN.eigener(); });
document.addEventListener("input", (ev) => {
    const f = ev.target, e = oben();
    if (f.id === "suche") { suchtext = f.value; zeichneListe(); } else if (f.id === "heimsuche") { suchtext = f.value; zeichneHeim(); } else if (f.id === "speise-suche") { speiseSuche = f.value; zeichneSpeisen(); }
    else if (e && e.w) {
        if (f.id === "sp-name") e.w.n = f.value; else if (f.id === "sp-min") e.w.min = parseInt(f.value, 10) || null; else if (f.id === "sp-text") e.w.text = f.value;
        else if (f.dataset.z) { const i = +f.dataset.i, z = e.w.zut[i]; if (f.dataset.z === "m") z.m = zahlAus(f.value); else if (f.dataset.z === "e") z.e = f.value; else { z.a = f.value; const l = $(`[data-treffer="${i}"]`, e.b), t = sucheArtikel(f.value).slice(0, 5); l.hidden = !t.length || t.some((a) => kl(a.n) === kl(f.value)); l.innerHTML = t.map((a) => `<button data-a="zut-wahl" data-i="${i}" data-n="${esc(a.n)}">${esc(a.n)}</button>`).join(""); } }
    }
});
document.addEventListener("change", async (ev) => { if (ev.target.id === "modus-regler") return setzeModus(ev.target.checked); if (ev.target.id !== "sp-foto" || !ev.target.files[0]) return; const e = oben(); try { e.w.foto = await merkeFoto(await verkleinere(ev.target.files[0])); if (oben() === e) erneuere(); } catch (f) { meldung("Dieses Bild lässt sich nicht öffnen."); } });
/* Lange drücken: Artikel öffnet Menge und Notiz, Speise das kleine Fenster. Der Klick beim Loslassen zählt danach nicht */
let haltT, gehalten = 0;
addEventListener("pointerdown", (ev) => {
    const b = ev.target.closest("[data-a=abhaken], .kachel [data-a=drauf], .speise-box [data-a=speise]"); clearTimeout(haltT); if (gehalten === Infinity) gehalten = 0; if (!b) return; const x = ev.clientX, y = ev.clientY;
    haltT = setTimeout(() => { gehalten = Infinity; if (b.dataset.a === "speise") TUN["speise-menue"](b); else zeigeArtikel(b.dataset.n); }, 480);
    b.onpointermove = (m) => { if (Math.hypot(m.clientX - x, m.clientY - y) > 10) clearTimeout(haltT); };
});
for (const t of ["pointerup", "pointercancel", "scroll"]) addEventListener(t, (ev) => { clearTimeout(haltT); if (gehalten === Infinity && ev.type !== "scroll") gehalten = Date.now() + 350; }, true);
document.addEventListener("contextmenu", (ev) => { if (ev.target.closest(".kachel, .speise-box, .wisch")) ev.preventDefault(); });
/* Wochenplan: nach links wischen zeigt „Löschen“, weit wischen löscht sofort */
let offenerWisch = null; const zuWisch = () => { if (offenerWisch) { offenerWisch.style.transform = ""; offenerWisch.parentElement.classList.remove("offen"); offenerWisch = null; } };
document.addEventListener("pointerdown", (ev) => {
    if (offenerWisch && !ev.target.closest(".wisch__weg") && !offenerWisch.contains(ev.target)) zuWisch();
    const p = ev.target.closest(".wisch .plan"); if (!p || ev.button) return; const w = p.parentElement, x = ev.clientX, y = ev.clientY, breit = w.offsetWidth, start = p === offenerWisch ? -88 : 0; let dx = null;
    const zieh = (m) => { const a = m.clientX - x, b = m.clientY - y; if (dx === null) { if (Math.abs(a) < 8 || Math.abs(a) < Math.abs(b)) return; p.setPointerCapture(ev.pointerId); p.classList.add("zieht"); w.classList.add("offen"); } dx = Math.min(0, start + a); p.style.transform = `translateX(${dx}px)`; w.classList.toggle("weit", -dx > breit * .55); };
    const ende = (m) => {
        p.removeEventListener("pointermove", zieh); p.removeEventListener("pointerup", ende); p.removeEventListener("pointercancel", ende); p.classList.remove("zieht");
        if (dx === null) { if (start && m.type === "pointerup") { gehalten = Date.now() + 350; zuWisch(); } return; } gehalten = Date.now() + 350;
        if (m.type === "pointerup" && -dx > breit * .55) { p.style.transform = "translateX(-105%)"; offenerWisch = null; setTimeout(() => TUN["plan-weg"]($(".wisch__weg", w)), 180); }
        else if (-dx > 44) { p.style.transform = "translateX(-88px)"; offenerWisch = p; } else { offenerWisch = p; zuWisch(); }
    };
    p.addEventListener("pointermove", zieh); p.addEventListener("pointerup", ende); p.addEventListener("pointercancel", ende);
});
addEventListener("scroll", () => { const s = $(".suche"); if (s) s.style.setProperty("--klebt", s.getBoundingClientRect().top <= 1 ? 1 : 0); }, { passive: true });

/* ==========================================================
   Start
========================================================== */
/* Emmas eigene „Mag ich nicht“-Liste ist auf Wunsch weg (23.12.2026), es gilt nur noch eine gemeinsame */
function raeumeAuf() { for (const t of ["nicht", "bereit"]) for (const e of alle(t)) if (e.id.split("|")[0] === "emma") loesche(t, e.id); }
function beispiel() {
    const ids = {}; for (const r of ["bolognese", "schnitzel", "kaiserschmarrn", "huehnercurry", "lachs"]) ids[r] = uebernimmVorschlag(VORSCHLAEGE.find((v) => v.von === r));
    const h = heute(); setze("plan", neueId(), { d: h, s: ids.bolognese, p: 2, l: 1 }); setze("plan", neueId(), { d: plus(h, 1), s: ids.lachs, p: 2, l: 0 }); setze("plan", neueId(), { d: plus(h, 3), s: ids.huehnercurry, p: 2, l: 0 });
    for (const [n, m] of [["Faschiertes", "250 g"], ["Karotten", "1 Stk"], ["Zwiebeln", "1 Stk"], ["Passierte Tomaten", "400 g"], ["Eier", "6 Stk"], ["Milch", "1 l"], ["Bergkäse", ""], ["Brot", ""], ["Kaffee", ""]]) aufDieListe(n, m ? [liesMenge(m)] : [], "", ["Faschiertes", "Karotten", "Zwiebeln", "Passierte Tomaten"].includes(n) ? ["Spaghetti Bolognese"] : []);
    for (const n of ["Butter", "Bananen", "Klopapier"]) { aufDieListe(n); nachHause(n); }
    setze("speisen", ids.schnitzel, { fav: 1 });
}
async function starte(z, wer) {
    zugang = z; ich = wer; const da = ladeLokal(); gestartet = true; baueArtikel(); if (!z && !da) beispiel(); baueArtikel();
    zeigeStand("", z ? "Gespeichert" : "Entwurf"); $("#modus").setAttribute("aria-pressed", istDunkel()); zeichne(); $("#schloss").classList.add("weg"); document.body.classList.remove("fest");
    if (z) { if (!da) zeigeStand("laeuft", "Lädt …"); await sync(); raeumeAuf(); }
}
function anmeldung() {
    const s = $("#schloss"); s.classList.remove("weg"); document.body.classList.add("fest");
    s.innerHTML = tresor ? `<form id="login"><div class="logo"></div><h1>Kochen</h1><p>Gib dein Passwort ein.</p><input class="feld" type="password" id="passwort" placeholder="Passwort" aria-label="Passwort" autocomplete="current-password"><button class="btn">Anmelden</button><label><input type="checkbox" id="merken" checked>Angemeldet bleiben</label><p class="fehler" role="alert"></p></form>`
        : `<div class="schloss__in"><div class="logo"></div><h1>Kochen</h1><p>Entwurf mit Beispieldaten. Wer bist du?</p>${PERSONEN.map((p) => `<button class="btn" data-a="ich" data-id="${p.id}">${p.name}</button>`).join("")}</div>`;
    const f = $("#login"); if (f) f.addEventListener("submit", async (ev) => {
        ev.preventDefault(); const b = $("button", f); b.disabled = true; b.textContent = "Wird geprüft …"; $(".fehler", f).textContent = "";
        try { const k = await leiteAb($("#passwort").value), z = await entschluessle(k); if ($("#merken").checked) try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ salt: tresor.salt, k: nachB64(k) })); } catch (e) {} starte(z, z.person); }
        catch (e) { $(".fehler", f).textContent = "Das Passwort stimmt nicht."; $("#passwort").select(); } finally { b.disabled = false; b.textContent = "Anmelden"; }
    });
}
(async () => {
    let netz = true; try { const r = await fetch("zugang.json", { cache: "no-store" }); if (r.ok) { tresor = await r.json(); try { localStorage.setItem(SCHLUESSEL + "-tresor", JSON.stringify(tresor)); } catch (e) {} } } catch (e) { netz = false; }
    if (!tresor && !netz) try { tresor = JSON.parse(localStorage.getItem(SCHLUESSEL + "-tresor")); } catch (e) {}
    try { const m = JSON.parse(localStorage.getItem(SCHLUESSEL)); if (tresor && m && m.salt === tresor.salt) { const z = await entschluessle(ausB64(m.k)); return starte(z, z.person); } } catch (e) {}
    try { const p = localStorage.getItem(ICH); if (!tresor && person(p)) return starte(null, p); } catch (e) {}
    anmeldung();
})();
if ("serviceWorker" in navigator && /(^|\.)bergliacht\.at$/.test(location.hostname)) navigator.serviceWorker.register("sw.js").catch(() => {});
