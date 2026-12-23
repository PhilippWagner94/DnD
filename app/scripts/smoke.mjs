// Smoke-Test im echten Browser (Playwright): Rollenwahl → Spielleiter-Rückfrage → PIN → Missionsauswahl,
// Testmodus mit Umschalter, Spieler wartet, Spieler sieht die gewählte Mission über eine nachgebaute GitHub-API.
// Aufruf: npm run smoke   (baut mit BASE_PATH=/ nach dist-smoke/, startet vite preview)
import { build, preview } from 'vite';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

// Playwright nicht als Abhängigkeit: genutzt wird die vorhandene (global installierte) Version
const { chromium } = createRequire(import.meta.url)('playwright');

const SCREENS = new URL('./screenshots/', import.meta.url).pathname;
mkdirSync(SCREENS, { recursive: true });

process.env.BASE_PATH = '/';
await build({ logLevel: 'warn', build: { outDir: 'dist-smoke' } });
const server = await preview({ preview: { port: 4179, strictPort: true }, build: { outDir: 'dist-smoke' } });
const URL_APP = 'http://localhost:4179/';

// mDNS-Verschleierung aus: beide „Handys“ laufen auf demselben Rechner
const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const fehler = [];
let schritte = 0;
function ok(text) {
  schritte++;
  console.log(`✓ ${text}`);
}
const letzteSeiten = [];
async function neuerKontext(vorher) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  if (vorher) await ctx.addInitScript(vorher);
  const page = await ctx.newPage();
  letzteSeiten.push(page);
  page.on('console', (m) => m.type() === 'error' && fehler.push(m.text()));
  page.on('pageerror', (e) => fehler.push(String(e)));
  return { ctx, page };
}

/** Nachgebautes Repo (GitHub-Contents-API) für mehrere Handys: Dateien, Ordner mit sha, ETag/304, sha-Prüfung beim Schreiben. */
function fakeRepo() {
  const dateien = new Map();
  const zaehler = {};
  let n = 0;
  const kopf = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'etag' };
  const prefix = '/repos/PhilippWagner94/Apps_privat/contents/';
  function handler(name) {
    zaehler[name] = 0;
    return (route) => {
      zaehler[name]++;
      const req = route.request();
      const u = new URL(req.url());
      if (!u.pathname.startsWith(prefix)) {
        return route.fulfill({ status: 200, headers: kopf, contentType: 'application/json', body: JSON.stringify({ private: true, permissions: { push: true } }) });
      }
      const pfad = decodeURIComponent(u.pathname.slice(prefix.length));
      if (req.method() === 'PUT') {
        const body = JSON.parse(req.postData());
        if (dateien.get(pfad)?.sha !== body.sha) return route.fulfill({ status: 409, headers: kopf, body: '{}' });
        const sha = `s${++n}`;
        dateien.set(pfad, { text: Buffer.from(body.content, 'base64').toString('utf8'), sha });
        return route.fulfill({ status: 201, headers: kopf, contentType: 'application/json', body: JSON.stringify({ content: { sha } }) });
      }
      const kinder = new Map();
      for (const [p, d] of dateien) {
        if (!p.startsWith(pfad + '/')) continue;
        const rest = p.slice(pfad.length + 1);
        const teil = rest.split('/')[0];
        const e = kinder.get(teil) ?? { type: rest.includes('/') ? 'dir' : 'file', name: teil, path: `${pfad}/${teil}`, sha: '' };
        e.sha += d.sha;
        kinder.set(teil, e);
      }
      if (kinder.size) {
        const liste = [...kinder.values()];
        const etag = `"${liste.map((e) => e.name + e.sha).join('|')}"`;
        if (req.headers()['if-none-match'] === etag) return route.fulfill({ status: 304, headers: { ...kopf, etag } });
        return route.fulfill({ status: 200, headers: { ...kopf, etag }, contentType: 'application/json', body: JSON.stringify(liste) });
      }
      const d = dateien.get(pfad);
      if (!d) return route.fulfill({ status: 404, headers: kopf, body: '{}' });
      const etag = `"${d.sha}"`;
      if (req.headers()['if-none-match'] === etag) return route.fulfill({ status: 304, headers: { ...kopf, etag } });
      return route.fulfill({ status: 200, headers: { ...kopf, etag }, contentType: 'application/json', body: JSON.stringify({ sha: d.sha, encoding: 'base64', content: Buffer.from(d.text).toString('base64') }) });
    };
  }
  return { handler, zaehler, inhalt: (p) => (dateien.has(p) ? JSON.parse(dateien.get(p).text) : undefined) };
}

const sichtbar = (page, sel) => page.locator(sel).first().waitFor({ state: 'visible', timeout: 5000 });
// Würfel-Fenster öffnen (Spielfeld zeigt nur noch den Knopf), Optionen aufklappen, Fenster schließen
async function wuerfelAuf(page, optionen = false) {
  await page.click('[data-test=wuerfel-oeffnen]');
  await sichtbar(page, '.sheet [data-test=buehne]');
  if (optionen) await page.click('.sheet [data-test=optionen] summary');
}
async function zu(page) {
  await page.mouse.click(195, 20);
  await page.locator('.sheet').waitFor({ state: 'detached', timeout: 3000 });
}

try {
  // 1) Spielleitung: Rückfrage, PIN, Missionsauswahl
  {
    const { ctx, page } = await neuerKontext();
    await page.goto(URL_APP);
    await sichtbar(page, '[data-test=rollenwahl]');
    await page.screenshot({ path: SCREENS + '1-rollenwahl.png' });
    ok('Rollenwahl erscheint beim ersten Start');
    await page.fill('[data-test=name]', 'Philipp');
    await page.click('[data-test=rolle-spielleitung]');
    await sichtbar(page, '[data-test=rueckfrage]');
    if (!(await page.textContent('[data-test=rueckfrage]')).includes('Es gibt nur eine.')) throw new Error('Rückfrage-Text fehlt');
    await page.screenshot({ path: SCREENS + '2-rueckfrage.png' });
    ok('Rückfrage „Wirklich Spielleitung? Es gibt nur eine.“');
    await page.click('text=Abbrechen');
    await sichtbar(page, '[data-test=rolle-spielleitung]');
    ok('Abbrechen führt zurück zur Wahl');
    await page.click('[data-test=rolle-spielleitung]');
    await page.click('text=Ja, ich leite');
    await page.fill('[data-test=pin]', '4711');
    await page.click('text=Weiter');
    await page.fill('[data-test=pin]', '4711');
    await page.click('text=PIN speichern');
    await sichtbar(page, 'text=Mission für alle wählen');
    await sichtbar(page, 'text=Tutorial: Sudeki');
    await page.screenshot({ path: SCREENS + '3-missionen-sl.png' });
    ok('Nach PIN: Missionsauswahl mit Sudeki');
    await page.click('text=Tutorial: Sudeki');
    await sichtbar(page, '[data-test=mission-waehlen]');
    await page.click('[data-test=mission-waehlen]');
    await sichtbar(page, '[data-test=mission-gewaehlt]');
    await page.click('summary:has-text("Kampf im Laderaum")');
    await page.screenshot({ path: SCREENS + '4-mission-sl.png', fullPage: false });
    ok('Mission gewählt, Szenenbaum sichtbar');

    // Testmodus
    await page.click('.nav >> text=Mehr');
    await page.click('[data-test=testmodus] input');
    await sichtbar(page, '[data-test=rollenleiste]');
    await page.click('[data-test=rollenleiste] >> text=Testspieler 2');
    await sichtbar(page, '.nav >> text=Charakter');
    await page.click('.nav >> text=Charakter');
    await sichtbar(page, 'text=gesteuert von Spielleitung');
    await page.screenshot({ path: SCREENS + '5-testmodus.png' });
    ok('Testmodus: Umschalter wechselt auf Testspieler 2');
    await page.click('[data-test=rollenleiste] >> text=Spielleitung');
    await page.click('.nav >> text=Karte');
    await wuerfelAuf(page, true);
    await page.fill('[data-test=festlegen]', '20');
    await page.click('[data-test=wuerfel-W20]');
    await sichtbar(page, '[data-test=ergebnis] >> text=Kritisch!');
    ok('Testmodus: Würfel festlegen (20 → Kritisch)');
    await page.fill('[data-test=festlegen]', '');
    await page.click('text=Verdeckt würfeln');
    await page.click('[data-test=wuerfel-W6]');
    await sichtbar(page, '[data-test=log] >> text=verdeckt');
    await page.screenshot({ path: SCREENS + '13-wuerfel-sl.png' });
    ok('Spielleitung würfelt verdeckt, Log zeigt beide Würfe');
    await zu(page);
    await page.click('[data-test=rollenleiste] >> text=Testspieler 2');
    await page.click('[data-test=rollenleiste] >> text=Spielleitung');
    await page.click('.nav >> text=Mehr');
    await page.click('text=Testspieler zufällig erstellen');
    await page.click('.nav >> text=Team');
    if ((await page.locator('[data-test=gruppe] .mitglied').count()) !== 3) throw new Error('3 Testspieler erwartet');
    await page.screenshot({ path: SCREENS + '12-gruppe-test.png' });
    ok('Schnellanlage: 3 Testspieler in der Gruppe');

    // Phase 4: Erkundung allein im Testmodus
    await page.click('.nav >> text=Pult');
    await page.click('[data-test=mission-starten]');
    await sichtbar(page, '[data-test=pult-szene] >> text=An Bord der Morgenwind');
    ok('Mission starten: Pult zeigt die erste Szene');
    await page.fill('[data-test=erzaehlen] textarea', 'Ein kalter Wind weht über das Deck.');
    await page.click('[data-test=erzaehlen-senden]');
    await page.click('.nav >> text=Verlauf');
    await sichtbar(page, '[data-test=verlauf-erzaehlung] >> text=Ein kalter Wind');
    await page.click('.nav >> text=Pult');
    ok('Spielleitung erzählt, Text steht im Verlauf');
    await page.click('[data-test=rollenleiste] >> text=Testspieler 1');
    await page.click('.nav >> text=Karte');
    await sichtbar(page, '[data-test=szene]');
    await sichtbar(page, '[data-test=gebietskarte]');
    await sichtbar(page, '[data-test=erzaehlung] >> text=Ein kalter Wind');
    await page.click('[data-test=aktion-oeffnen]');
    await page.fill('[data-test=wunsch-text]', 'Ich schaue mir die Takelage an.');
    await page.click('[data-test=wunsch-senden]');
    await zu(page);
    await sichtbar(page, '[data-test=eigene-wuensche] >> text=wartet');
    await page.screenshot({ path: SCREENS + '16-spielfeld-erkundung.png', fullPage: true });
    ok('Spieler sieht Gebietskarte, Szene und Erzählung und schickt einen Aktionswunsch');
    await page.click('[data-test=rollenleiste] >> text=Spielleitung');
    await sichtbar(page, '[data-test=hinweis] >> text=Takelage');
    await sichtbar(page, '[data-test=pult-zahl] >> text=1');
    ok('Spielleitung: Wunsch ploppt auf, Pult zeigt die Zahl offener Wünsche');
    await page.click('.nav >> text=Pult');
    await sichtbar(page, '[data-test=wunsch] >> text=Takelage');
    await page.fill('[data-test=wunsch-antwort]', 'Ein Seil ist angeschnitten.');
    await page.click('[data-test=wunsch-antworten]');
    await page.locator('[data-test=wunsch]').waitFor({ state: 'detached', timeout: 5000 });
    ok('Spielleitung beantwortet den Wunsch');
    await page.click('[data-test=probe-anfordern]');
    await page.click('[data-test=probe-sheet] >> text=Wahrnehmung');
    await page.fill('[data-test=probe-sheet] input', 'Seil prüfen');
    await page.click('[data-test=probe-senden]');
    await sichtbar(page, 'text=Noch niemand hat gewürfelt.');
    ok('Probe angefordert');
    await page.click('[data-test=belohnen]');
    await page.click('[data-test=belohnen-sheet] >> text=+50');
    await page.click('[data-test=belohnen-sheet] [data-test=empfaenger] >> text=Testspieler 1');
    await page.screenshot({ path: SCREENS + '17-belohnen.png' });
    await page.click('[data-test=belohnung-vergeben]');
    await page.click('.nav >> text=Verlauf');
    await sichtbar(page, '[data-test=verlauf-erzaehlung] >> text=/\\+\\d+ EP/');
    await page.click('.nav >> text=Pult');
    ok('Belohnung +50 EP an Testspieler 1 vergeben');
    await page.click('[data-test=rollenleiste] >> text=Testspieler 1');
    await sichtbar(page, '[data-test=belohnung-einblendung] >> text=+');
    await page.screenshot({ path: SCREENS + '18-belohnung-einblendung.png' });
    await page.click('[data-test=belohnung-einblendung]');
    ok('Testspieler 1 sieht die Belohnung groß');
    await page.click('.nav >> text=Karte');
    await sichtbar(page, '[data-test=eigene-wuensche] >> text=Seil ist angeschnitten');
    await page.click('[data-test=anfrage-oeffnen]');
    await page.click('[data-test=anfrage-wuerfeln]');
    await sichtbar(page, '[data-test=ergebnis] >> text=(Wahrnehmung)');
    await page.locator('[data-test=anfrage]').waitFor({ state: 'detached', timeout: 5000 });
    await zu(page);
    await page.locator('[data-test=anfrage-hinweis]').waitFor({ state: 'detached', timeout: 5000 });
    ok('Spieler sieht die Antwort und würfelt die angeforderte Probe');
    await page.click('.nav >> text=Charakter');
    await sichtbar(page, 'text=Belohnungen');
    ok('Charakterblatt listet die Belohnung');
    // Eigener Gegenstand mit Platz und Wirkung, anlegen, verschenken
    await page.click('[data-test=rollenleiste] >> text=Spielleitung');
    await page.click('.nav >> text=Pult');
    await page.click('[data-test=belohnen]');
    await page.click('[data-test=belohnen-sheet] >> text=Gegenstand');
    await page.fill('[data-test=belohnen-sheet] input[placeholder^="z. B. Seil"]', 'Eiskrone');
    await page.click('[data-test=eigen-item] >> text=Kopf');
    await page.click('[data-test=eigen-item] .chips >> text=Intelligenz');
    await sichtbar(page, '[data-test=eigen-vorschau] >> text=+1 Intelligenz');
    await page.click('[data-test=belohnen-sheet] [data-test=empfaenger] >> text=Testspieler 1');
    await page.click('[data-test=belohnung-vergeben]');
    ok('Eigener Gegenstand: Platz Kopf mit +1 Intelligenz vergeben');
    await page.click('[data-test=rollenleiste] >> text=Testspieler 1');
    await page.click('[data-test=belohnung-einblendung]');
    await page.click('.nav >> text=Charakter');
    await page.click('[data-test=slot-kopf]');
    await page.click('[data-test=slot-wahl] >> text=Eiskrone');
    await sichtbar(page, '[data-test=slot-kopf] >> text=Eiskrone');
    await page.click('[data-test=inventar] .inventar-zeile:has-text("Eiskrone") [data-test=geben]');
    await page.click('[data-test=geben-an] >> text=Testspieler 2');
    await sichtbar(page, '[data-test=inventar-meldung] >> text=an Testspieler 2 gegeben');
    if (await page.locator('[data-test=inventar] >> text=Eiskrone').count()) throw new Error('Eiskrone sollte weg sein');
    await page.click('[data-test=rollenleiste] >> text=Testspieler 2');
    await page.click('[data-test=belohnung-einblendung]');
    await page.click('.nav >> text=Charakter');
    await sichtbar(page, '[data-test=inventar] >> text=Eiskrone');
    ok('Gegenstand angelegt und an Testspieler 2 verschenkt (Handel)');
    await page.click('.nav >> text=Team');
    await page.click('[data-test=gruppe] .mitglied:has-text("Testspieler 1")');
    await page.click('[data-test=menue-geben]');
    await page.click('[data-test=geben-liste] .row:has-text("Eiskrone")');
    await sichtbar(page, '.toast >> text=Eiskrone an Testspieler 1 gegeben');
    await page.click('[data-test=menue-nachricht]');
    await page.fill('[data-test=nachricht-text]', 'Danke fürs Teilen!');
    await page.click('[data-test=nachricht-senden]');
    await sichtbar(page, '[data-test=unterhaltung] .chat >> text=Danke fürs Teilen!');
    await page.click('[data-test=unterhaltung] .link-btn');
    await page.click('[data-test=menue-helfen]');
    await sichtbar(page, '.toast >> text=Du hilfst Testspieler 1');
    await page.click('[data-test=menue-ansehen]');
    await sichtbar(page, '[data-test=ansehen] >> text=Rüstung');
    await zu(page);
    ok('Team-Menü: Gegenstand zurückgeben, Nachricht, Helfen und Ausrüstung ansehen');
    await page.click('[data-test=rollenleiste] >> text=Testspieler 1');
    await page.click('[data-test=belohnung-einblendung]');
    await page.click('.nav >> text=Team');
    await sichtbar(page, '[data-test=gruppe] .mitglied:has-text("Testspieler 2") >> text=✉️ 1');
    await page.click('[data-test=team-spielleitung]');
    await page.click('.sheet .chips >> text=Nachricht / Frage');
    await page.fill('[data-test=wunsch-text]', 'Darf ich kurz unter vier Augen fragen?');
    await page.click('[data-test=wunsch-senden]');
    await sichtbar(page, '.sheet >> text=Gesendet');
    await zu(page);
    await page.click('.nav >> text=Karte');
    await wuerfelAuf(page, true);
    await sichtbar(page, '.sheet [data-test=optionen] summary >> text=Hilfe von Testspieler 2');
    await page.click('.sheet .chips >> text=/Geschick \\d+/');
    await page.click('[data-test=wuerfel-W20]');
    await sichtbar(page, '[data-test=ergebnis] >> text=Hilfe von Testspieler 2');
    await zu(page);
    ok('Nachricht kommt an, Hilfe gibt Vorteil auf die Probe, Nachricht an die SL über die SL-Karte');
    await page.click('[data-test=rollenleiste] >> text=Spielleitung');
    await page.click('.nav >> text=Team');
    await page.click('[data-test=gruppe] .mitglied:has-text("Testspieler 3")');
    await page.click('[data-test=menue-strafe]');
    await page.click('[data-test=strafe] >> text=−25');
    await page.click('[data-test=strafe-anwenden]');
    await sichtbar(page, '.toast >> text=Testspieler 3: -25 EP');
    ok('Spielleitung bestraft Testspieler 3 (−25 EP)');
    await page.click('[data-test=rollenleiste] >> text=Spielleitung');
    await page.click('.nav >> text=Pult');
    await sichtbar(page, '[data-test=probe-ergebnisse] >> text=Testspieler 1');
    ok('Pult zeigt das Probe-Ergebnis');
    await page.click('[data-test=weiter-ankunft]');
    await sichtbar(page, '[data-test=pult-szene] >> text=Neue Gesichter');
    await page.screenshot({ path: SCREENS + '19-pult.png', fullPage: true });
    ok('Nächste Szene freigegeben');

    // Phase 5: Kampf im Testmodus (Spielleitung steuert Gegner und Testspieler)
    await page.click('summary:has-text("Andere Szene freigeben")');
    await page.selectOption('.klein-details select', 'kampf-raeuber');
    await page.click('[data-test=kampf-starten]');
    await sichtbar(page, '[data-test=kampf]');
    if ((await page.locator('[data-test=reihenfolge] .rf').count()) !== 8) throw new Error('8 Teilnehmer erwartet');
    await page.screenshot({ path: SCREENS + '20-kampf.png', fullPage: true });
    ok('Kampf starten: Karte mit 3 Spielern und 5 Räubern, Reihenfolge nach Initiative');
    let bewegt = 0;
    for (let i = 0; i < 8; i++) {
      await sichtbar(page, '[data-test=du-bist-dran]');
      const gruen = page.locator('[data-test=feld-gruen]');
      if ((await gruen.count()) > 0) {
        const vorher = await page.textContent('[data-test=kampf-kopf]');
        await gruen.first().click();
        if ((await page.textContent('[data-test=kampf-kopf]')) !== vorher) bewegt++;
      }
      await page.click('[data-test=zug-beenden]');
    }
    await sichtbar(page, '[data-test=kampf-kopf] >> text=Runde 2');
    if (!bewegt) throw new Error('Niemand konnte sich bewegen');
    ok(`Eine Runde gespielt (${bewegt} Figuren bewegt), Runde 2 beginnt`);
    // Ziel wählen und per Spielleitung Leben abziehen
    await page.locator('[data-test=reihenfolge] .rf').last().click();
    await sichtbar(page, '[data-test=auswahl]');
    const lebenVorher = await page.textContent('[data-test=auswahl] .leben small');
    await page.click('.kampf .knopfreihe button:has-text("-5")');
    if ((await page.textContent('[data-test=auswahl] .leben small')) === lebenVorher) throw new Error('Leben nicht geändert');
    ok('Spielleitung passt Leben an');
    await page.click('[data-test=kampf-sieg]');
    await page.locator('[data-test=kampf]').waitFor({ state: 'detached', timeout: 5000 });
    await page.click('.nav >> text=Pult');
    await page.click('.nav >> text=Verlauf');
    await sichtbar(page, '[data-test=verlauf-erzaehlung] >> text=Kampf gewonnen');
    await page.click('.nav >> text=Pult');
    ok('Kampf beendet, Ergebnis steht im Verlauf');

    // Verlauf: Erzählung und Würfe gemischt, neueste zuerst, filterbar
    await page.click('.nav >> text=Verlauf');
    await sichtbar(page, '[data-test=verlauf-erzaehlung] [data-test=wurf]');
    const oben = await page.textContent('[data-test=verlauf-erzaehlung] > div:first-child');
    if (!oben.includes('Kampf gewonnen')) throw new Error(`Neuester Eintrag sollte oben stehen, ist: ${oben}`);
    await page.screenshot({ path: SCREENS + '40-verlauf.png' });
    await page.click('[data-test=verlauf-filter] >> text=Würfe');
    if (await page.locator('[data-test=verlauf-erzaehlung] .eintrag').count()) throw new Error('Filter Würfe zeigt Erzählung');
    ok('Verlauf mischt Erzählung und Würfe nach Zeit, neueste oben, mit Filter');

    // Konsequenz einer misslungenen Probe: Sog → −5 Leben und 10 Punkte Rückstand
    await page.click('.nav >> text=Pult');
    await page.click('summary:has-text("Andere Szene freigeben")');
    await page.selectOption('.klein-details select', 'sog');
    await page.click('[data-test=pult-szene] .probe-vorschlag >> text=Anfordern');
    await page.click('[data-test=probe-sheet] [data-test=empfaenger] >> text=Testspieler 1');
    await page.click('[data-test=probe-senden]');
    await page.click('[data-test=rollenleiste] >> text=Testspieler 1');
    if (await page.locator('[data-test=belohnung-einblendung]').count()) await page.click('[data-test=belohnung-einblendung]');
    await page.click('.nav >> text=Karte');
    await page.click('[data-test=anfrage-oeffnen]');
    await page.click('.sheet [data-test=optionen] summary');
    await page.fill('[data-test=festlegen]', '1');
    await page.click('[data-test=anfrage-wuerfeln]');
    await sichtbar(page, '[data-test=ergebnis] >> text=Patzer!');
    await zu(page);
    await page.click('[data-test=rollenleiste] >> text=Spielleitung');
    await page.click('.nav >> text=Pult');
    await sichtbar(page, '[data-test=konsequenz] >> text=Testspieler 1');
    await page.click('[data-test=folgen-ideen]');
    await page.screenshot({ path: SCREENS + '41-konsequenz.png', fullPage: true });
    await page.click('[data-test=konsequenz] [data-test=folge]:has-text("10 Punkte Rückstand")');
    await page.locator('[data-test=konsequenz]').waitFor({ state: 'detached', timeout: 5000 });
    ok('Misslungene Sog-Probe: Pult bietet die angekündigte Konsequenz und Ideen an');
    await page.click('.nav >> text=Team');
    const lebenT1 = () => page.textContent('[data-test=gruppe] .mitglied:has-text("Testspieler 1") .leben small');
    const verletzt = await lebenT1();
    await page.click('[data-test=gruppe] .mitglied:has-text("Testspieler 1")');
    await page.click('[data-test=menue-slheilen]');
    await page.click('[data-test=sl-heilen] >> text=voll heilen');
    await page.screenshot({ path: SCREENS + '42-sl-heilen.png' });
    await page.click('[data-test=sl-heilen-anwenden]');
    await sichtbar(page, '.toast >> text=/Testspieler 1: \\+\\d+ Leben/');
    await page.waitForTimeout(200);
    const geheilt = await lebenT1();
    const [ist, max] = geheilt.split('/');
    if (geheilt === verletzt || ist !== max) throw new Error(`Heilen wirkt nicht: ${verletzt} → ${geheilt}`);
    ok(`Spielleitung heilt Testspieler 1 (${verletzt} → ${geheilt})`);
    await page.click('.nav >> text=Pult');
    await page.click('[data-test=belohnen]');
    await page.click('[data-test=belohnen-sheet] >> text=Gegenstand');
    await page.click('[data-test=item-gruppen] >> text=Schmuck');
    await page.click('[data-test=item-herzstein]');
    await sichtbar(page, '[data-test=fester-gegenstand] >> text=/selten.*\\+2 Ausdauer|\\+2 Ausdauer.*selten/');
    await page.screenshot({ path: SCREENS + '62-items.png', fullPage: true });
    await page.click('[data-test=item-gruppen] >> text=Waffen');
    await page.click('[data-test=item-schwert]');
    await page.click('[data-test=werte-anpassen]');
    await page.click('[data-test=eigen-item] >> text=+2 Schaden');
    await page.click('[data-test=stat-boni] >> text=Stärke');
    await page.click('[data-test=stat-boni] >> text=Glauben');
    await page.click('[data-test=bonus-staerke] >> text=+2');
    await sichtbar(page, '[data-test=eigen-vorschau] >> text=/W6\\+2 schnitt.*\\+2 Stärke.*\\+1 Glauben/');
    await page.screenshot({ path: SCREENS + '43-item-anpassen.png', fullPage: true });
    await zu(page);
    ok('Vorhandener Gegenstand: Werte und mehrere Stat-Boni frei verteilen');

    // Phase 7: Spezialfelder (Spielleitung würfelt für die Testspieler)
    await page.click('summary:has-text("Andere Szene freigeben")');
    await page.selectOption('.klein-details select', 'schwimmrennen');
    await page.click('[data-test=spezial-starten]');
    await sichtbar(page, '[data-test=rennbahn]');
    await sichtbar(page, '[data-test=spezial-verlauf] >> text=Testspieler 1 startet mit 10 Punkten Rückstand');
    for (let i = 0; i < 3; i++) {
      const wurf = page.locator('[data-test=rennen-wurf]');
      if (!(await wurf.count())) break;
      await (i === 0 ? page.locator('[data-test=rennen-boost]') : wurf).first().click();
      await page.waitForTimeout(150);
    }
    await sichtbar(page, '[data-test=spezial-verlauf] >> text=(Boost!)');
    await page.click('[data-test=runde-beenden]');
    await sichtbar(page, '[data-test=spezial-verlauf] >> text=Runde 2');
    await page.screenshot({ path: SCREENS + '30-rennen.png', fullPage: true });
    ok('Rennen: Testspieler würfeln (einmal mit Boost), Spielleitung beendet die Runde');
    await page.click('[data-test=spezial-ende-gescheitert]');
    await page.screenshot({ path: SCREENS + '44-rennen-gescheitert.png', fullPage: true });
    await page.click('[data-test=spezial-folgen] [data-test=folge]:has-text("Schwertrobben")');
    await page.locator('[data-test=spezial]').waitFor({ state: 'detached', timeout: 5000 });
    await page.click('.nav >> text=Pult');
    await page.click('summary:has-text("Andere Szene freigeben")');
    await page.selectOption('.klein-details select', 'labyrinth');
    await page.click('[data-test=spezial-starten]');
    await sichtbar(page, '[data-test=labyrinth]');
    await sichtbar(page, '[data-test=lab-lage] >> text=0/3 Siegel');
    if (await page.locator('[data-test=lab-geht]').count()) throw new Error('Ohne Wurf darf niemand gehen');
    for (let i = 0; i < 12; i++) {
      if (await page.locator('[data-test=lab-los]').count()) await page.click('[data-test=lab-los]');
      else await page.locator('[data-test=lab-geht]').first().click();
      await page.waitForTimeout(80);
    }
    await page.click('text=Markierungen zeigen');
    await sichtbar(page, '[data-test=spezial-verlauf] >> text=Markierungen');
    await page.screenshot({ path: SCREENS + '31-labyrinth.png', fullPage: true });
    ok('Labyrinth: reihum würfeln und führen, Gruppe geht durch den Nebel, Markierungen einblenden');
    await page.click('[data-test=spezial-ende-geschafft]');
    await page.locator('[data-test=spezial]').waitFor({ state: 'detached', timeout: 5000 });
    await page.click('.nav >> text=Pult');
    await page.click('summary:has-text("Andere Szene freigeben")');
    await page.selectOption('.klein-details select', 'labyrinth-eingang');
    await page.click('[data-test=spezial-starten]');
    await sichtbar(page, '[data-test=schloss]');
    const loesung = (await page.textContent('[data-test=raetsel-teil] b')).trim().split(/\s+/);
    await page.click('[data-test=raetsel-tipp-geben]');
    await sichtbar(page, '[data-test=raetsel-tipp] >> text=wurde gelogen');
    await page.click('[data-test=rollenleiste] >> text=Testspieler 1');
    for (let i = 0; i < 5 && (await page.locator('[data-test=belohnung-einblendung]').count()); i++) await page.click('[data-test=belohnung-einblendung]');
    await page.click('.nav >> text=Karte');
    await sichtbar(page, '[data-test=spruch]');
    if ((await page.textContent('[data-test=raetsel-teil]')).includes('Lösung')) throw new Error('Spieler sieht die Lösung');
    await page.screenshot({ path: SCREENS + '33-raetsel-spieler.png', fullPage: true });
    ok('Rätsel: Spieler sieht nur seine Sprüche, Tipp der Spielleitung verrät die Stelle der Lüge');
    await page.click('[data-test=rollenleiste] >> text=Spielleitung');
    await page.click('.nav >> text=Karte');
    const zeichen = ['❄️', '🔥', '🌙', '☀️', '⭐', '🌊', '🐟', '🐺', '🦅', '🌲', '⛰️', '⚔️'];
    for (let p = 0; p < loesung.length; p++) await page.click(`[data-test=zeichen-${p}-${zeichen.indexOf(loesung[p])}]`);
    await page.screenshot({ path: SCREENS + '32-raetsel.png', fullPage: true });
    await page.click('[data-test=schloss-oeffnen]');
    await sichtbar(page, '[data-test=spezial-geschafft]');
    ok('Rätsel: Zeichenschloss mit der richtigen Lösung geöffnet');
    await page.click('[data-test=spezial-ende-geschafft]');
    await page.locator('[data-test=spezial]').waitFor({ state: 'detached', timeout: 5000 });
    await page.click('.nav >> text=Team');
    await page.click('[data-test=gruppe] .mitglied:has-text("Testspieler 3")');
    await page.click('[data-test=menue-loeschen]');
    await sichtbar(page, '[data-test=loeschen-abfrage] >> text=wirklich löschen');
    await page.click('[data-test=loeschen-ja]');
    await sichtbar(page, '.toast >> text=Testspieler 3 gelöscht');
    if ((await page.locator('[data-test=gruppe] .mitglied').count()) !== 2) throw new Error('Nach dem Löschen 2 Testspieler erwartet');
    ok('Spielleitung löscht Testspieler 3 nach Sicherheitsabfrage');
    await page.click('.nav >> text=Mehr');
    await page.click('text=Testdaten löschen');
    await page.locator('[data-test=rollenleiste]').waitFor({ state: 'detached', timeout: 5000 });
    ok('Testdaten löschen entfernt Testspieler und Umschalter');

    // Neustart: PIN-Sperre
    await page.reload();
    await sichtbar(page, '[data-test=pinsperre]');
    await page.fill('[data-test=pin]', '0000');
    await page.click('text=Entsperren');
    await sichtbar(page, 'text=Falsche PIN.');
    await page.fill('[data-test=pin]', '4711');
    await page.click('text=Entsperren');
    await sichtbar(page, '.nav >> text=Pult');
    ok('Neustart als Spielleitung verlangt die PIN');
    await ctx.close();
  }

  // 2) Spieler ohne Sync: wartet auf die Spielleitung
  {
    const { ctx, page } = await neuerKontext();
    await page.goto(URL_APP);
    await page.click('[data-test=rolle-spieler]');
    await sichtbar(page, '[data-test=warte]');
    await page.screenshot({ path: SCREENS + '6-spieler-wartet.png' });
    ok('Spieler sieht „Warte auf Spielleitung“');

    // Charaktererstellung
    await page.click('.nav >> text=Charakter');
    await page.click('[data-test=neuer-charakter]');
    await sichtbar(page, '[data-test=volk-elf]');
    await page.screenshot({ path: SCREENS + '9-volk.png' });
    await page.click('[data-test=volk-elf]');
    await page.click('[data-test=geschlecht-w]');
    await page.click('[data-test=klasse-bogenschuetze]');
    const vorher = Number(await page.textContent('[data-test=wert-geschick]'));
    await page.click('[data-test=plus-geschick]');
    if (Number(await page.textContent('[data-test=wert-geschick]')) !== vorher + 1) throw new Error('Punkt nicht verteilt');
    await page.click('[data-test=plus-wahrnehmung]');
    await page.click('[data-test=plus-ausdauer]');
    if (!(await page.textContent('[data-test=punkte-uebrig]')).startsWith('7')) throw new Error('Punkte übrig falsch');
    await page.screenshot({ path: SCREENS + '10-werte.png' });
    ok('Volk, Geschlecht, Klasse gewählt und Punkte verteilt');
    await page.click('text=Weiter zum Namen');
    await page.fill('.zusammenfassung input', 'Lyra');
    await page.click('[data-test=fertig]');
    await sichtbar(page, '[data-test=charakterblatt]');
    await page.screenshot({ path: SCREENS + '11-charakterblatt.png' });
    ok('Charakter erstellt, Charakterblatt erscheint');
    await sichtbar(page, '[data-test=slot-waffe] >> text=Bogen');
    await sichtbar(page, '[data-test=inventar] >> text=Dolch');
    await page.click('[data-test=slot-waffe]');
    await page.click('[data-test=slot-wahl] >> text=Dolch');
    await sichtbar(page, '[data-test=slot-waffe] >> text=Dolch');
    await sichtbar(page, '[data-test=skills]');
    await page.screenshot({ path: SCREENS + '12-ausruestung.png', fullPage: true });
    ok('Startausrüstung angelegt, Waffe gewechselt (Bogen → Dolch)');
    await page.click('.nav >> text=Team');
    await sichtbar(page, '[data-test=gruppe] >> text=Lyra');
    ok('Gruppe zeigt den neuen Charakter');
    if (await page.locator('.nav >> text=Missionen').count()) throw new Error('Spieler sollen keinen Missionen-Tab haben');
    await page.click('.nav >> text=Verlauf');
    await sichtbar(page, 'h1 >> text=Verlauf');
    ok('Spieler-Leiste: Charakter, Team, Karte, Verlauf, Mehr');
    await page.click('.nav >> text=Karte');
    await wuerfelAuf(page, true);
    await page.click('.sheet .chips >> text=Geschick 7');
    await page.click('[data-test=wuerfel-W20]');
    await sichtbar(page, '[data-test=ergebnis] >> text=(Geschick)');
    if ((await page.locator('[data-test=log] [data-test=wurf]').count()) !== 1) throw new Error('Log sollte 1 Wurf haben');
    await page.screenshot({ path: SCREENS + '14-wuerfel-spieler.png' });
    ok('Spieler würfelt eine Geschick-Probe, Wurf steht im Log');
    await ctx.close();
  }

  // 3) Mit nachgebauter GitHub-API: Spielleitung schon vergeben, Mission gewählt
  {
    const tisch = {
      format: 'dnd-tisch',
      version: 1,
      spielleitung: { geraetId: 'fremd', name: 'Luise', seit: '2026-12-15T19:00:00.000Z' },
      missionId: 'sudeki',
      geaendert: '2026-12-15T19:00:00.000Z',
    };
    const spiel = {
      format: 'dnd-spiel', version: 1, id: 'sudeki', geaendert: '2026-12-15T19:05:00.000Z', geaendertVon: 'fremd', missionId: 'sudeki', szeneId: 'schiff', verlauf: ['schiff'],
      erzaehlung: [{ id: 'e1', zeit: '2026-12-15T19:05:00.000Z', art: 'text', text: 'Möwen kreisen über dem Mast.' }],
      anfragen: [{ id: 'a1', zeit: '2026-12-15T19:05:00.000Z', stat: 'wahrnehmung', schwierigkeit: 12, anlass: 'Horizont absuchen', an: [] }],
      erledigt: [],
    };
    const kampfLog = { format: 'dnd-kampf', version: 1, ereignisse: [] };
    const { ctx, page } = await neuerKontext(() => localStorage.setItem('dnd:token:v1', 'github_pat_test'));
    let abfragen = 0;
    let wurzelAbrufe = 0;
    const puts = [];
    const wurfLog = { format: 'dnd-wuerfe', version: 1, wuerfe: [{ id: 'alt1', zeit: '2026-12-15T19:00:00.000Z', missionId: 'sudeki', wer: 'c-luise', name: 'Luise', geraet: 'fremd', wuerfel: 'W20', ergebnis: 3 }] };
    const luise = { format: 'dnd-charakter', version: 1, charakter: { id: 'c-luise', geaendert: '2026-12-15T19:00:00.000Z', geaendertVon: 'fremd', name: 'Luise', istTest: false, besitzer: 'fremd', level: 2, ep: 120, missionen: [], volk: 'zwerg', geschlecht: 'w', klasse: 'heiler', punkte: { glauben: 2 } } };
    await ctx.route('https://api.github.com/**', (route) => {
      abfragen++;
      const u = route.request().url();
      const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64');
      if (route.request().method() === 'PUT') {
        puts.push(u);
        return route.fulfill({ status: 201, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify({ content: { sha: 'neu' } }) });
      }
      if (u.endsWith('/contents/dnd/missionen/sudeki/wuerfe.json')) {
        return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify({ sha: 'w' + wurfLog.wuerfe.length, encoding: 'base64', content: b64(wurfLog) }) });
      }
      if (u.endsWith('/contents/dnd/missionen/sudeki/spiel.json')) {
        return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify({ sha: 's1', encoding: 'base64', content: b64(spiel) }) });
      }
      if (u.endsWith('/contents/dnd')) {
        // Ordner dnd/: ein bedingter Abruf pro Takt; der sha von missionen/ ändert sich mit jedem neuen Wurf oder Kampfzug
        const liste = [
          { type: 'file', name: 'tisch.json', path: 'dnd/tisch.json', sha: 't1' },
          { type: 'dir', name: 'missionen', path: 'dnd/missionen', sha: `m${wurfLog.wuerfe.length}-${kampfLog.ereignisse.length}` },
          { type: 'dir', name: 'charaktere', path: 'dnd/charaktere', sha: 'c1' },
        ];
        const tag = `"${liste.map((e) => e.sha).join('-')}"`;
        wurzelAbrufe++;
        const kopfW = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'etag', etag: tag };
        if (route.request().headers()['if-none-match'] === tag) return route.fulfill({ status: 304, headers: kopfW });
        return route.fulfill({ status: 200, headers: kopfW, contentType: 'application/json', body: JSON.stringify(liste) });
      }
      if (u.endsWith('/contents/dnd/missionen/sudeki/kampf.json')) {
        if (!kampfLog.ereignisse.length) return route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
        return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify({ sha: 'k' + kampfLog.ereignisse.length, encoding: 'base64', content: b64(kampfLog) }) });
      }
      if (u.endsWith('/contents/dnd/charaktere')) {
        return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify([{ type: 'file', name: 'c-luise.json', path: 'dnd/charaktere/c-luise.json', sha: 'l1' }]) });
      }
      if (u.endsWith('/contents/dnd/charaktere/c-luise.json')) {
        return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify({ sha: 'l1', encoding: 'base64', content: b64(luise) }) });
      }
      const kopf = { 'access-control-allow-origin': '*', 'x-ratelimit-remaining': '4999', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 3600) };
      if (u.endsWith('/contents/dnd/tisch.json')) {
        return route.fulfill({ status: 200, headers: { ...kopf, etag: '"t1"' }, contentType: 'application/json', body: JSON.stringify({ sha: 't1', encoding: 'base64', content: Buffer.from(JSON.stringify(tisch)).toString('base64') }) });
      }
      return route.fulfill({ status: 404, headers: kopf, body: '{}' });
    });
    await page.goto(URL_APP);
    await sichtbar(page, 'text=Schon vergeben an Luise');
    ok('Rollenwahl zeigt: Spielleitung schon vergeben (aus dem Sync)');
    await page.click('[data-test=rolle-spielleitung]');
    await sichtbar(page, '[data-test=sl-vergeben]');
    ok('Rückfrage nennt die vorhandene Spielleitung');
    await page.click('text=Abbrechen');
    await page.click('[data-test=rolle-spieler]');
    await page.locator(':is([data-test=spieler-mission], [data-test=szene]) >> text=Sudeki').first().waitFor({ state: 'visible', timeout: 8000 });
    await page.screenshot({ path: SCREENS + '7-spieler-mission.png' });
    ok('Spieler sieht die gewählte Mission');
    await page.click('.nav >> text=Mehr');
    await sichtbar(page, '[data-test=sync-status]:has-text("verbunden")');
    await page.screenshot({ path: SCREENS + '8-einstellungen.png', fullPage: true });
    ok(`Einstellungen zeigen „verbunden“ (${abfragen} API-Abfragen)`);
    await page.click('.nav >> text=Team');
    await sichtbar(page, '[data-test=gruppe] >> text=Luise');
    ok('Gruppe zeigt den Charakter aus dem Repo');
    {
      const a0 = abfragen;
      const w0 = wurzelAbrufe;
      await page.waitForTimeout(9000);
      const alle = abfragen - a0;
      const wurzel = wurzelAbrufe - w0;
      if (!wurzel || alle !== wurzel) throw new Error(`Im Leerlauf ${alle} Abrufe, davon nur ${wurzel} auf dnd/`);
      ok(`Leerlauf: pro Takt nur ein bedingter Abruf (${wurzel} in 9 s)`);
    }
    await page.click('.nav >> text=Charakter');
    await sichtbar(page, 'text=Handy gewechselt? Charakter übernehmen');
    await page.click('[data-test=neuer-charakter]');
    await page.click('[data-test=volk-ork]');
    await page.click('[data-test=geschlecht-m]');
    await page.click('[data-test=klasse-krieger]');
    await page.click('text=Weiter zum Namen');
    await page.fill('.zusammenfassung input', 'Grok');
    await page.click('[data-test=fertig]');
    await sichtbar(page, '[data-test=charakterblatt]');
    await page.waitForTimeout(3500);
    if (!puts.some((u) => u.includes('/contents/dnd/charaktere/'))) throw new Error('Charakter wurde nicht hochgeladen');
    ok('Neuer Charakter wird nach dnd/charaktere/<id>.json hochgeladen');
    if (await page.locator('[data-test=einblendung]').count()) throw new Error('Alte Würfe dürfen nicht eingeblendet werden');
    wurfLog.wuerfe.push({ id: 'neu1', zeit: new Date().toISOString(), missionId: 'sudeki', wer: 'c-luise', name: 'Luise', geraet: 'fremd', wuerfel: 'W20', ergebnis: 17, anlass: 'Treibholz finden' });
    await page.locator('[data-test=einblendung] >> text=Luise würfelt W20').waitFor({ state: 'visible', timeout: 10000 });
    await page.screenshot({ path: SCREENS + '15-einblendung.png' });
    ok('Neuer Wurf eines anderen Handys wird groß eingeblendet');
    await page.click('[data-test=einblendung]');
    await page.click('.nav >> text=Karte');
    await wuerfelAuf(page);
    await page.click('[data-test=wuerfel-W6]');
    await zu(page);
    await page.waitForTimeout(1500);
    if (!puts.some((u) => u.includes('/missionen/sudeki/wuerfe.json'))) throw new Error('Wurf wurde nicht hochgeladen');
    ok('Eigener Wurf wird ins Mission-Log hochgeladen');
    await sichtbar(page, '[data-test=szene] >> text=An Bord der Morgenwind');
    await sichtbar(page, '[data-test=erzaehlung] >> text=Möwen kreisen');
    await sichtbar(page, '[data-test=anfrage-hinweis] >> text=Horizont absuchen');
    ok('Spieler sieht Szene, Erzählung und Probe-Anfrage aus dem Repo');
    await page.click('[data-test=aktion-oeffnen]');
    await page.fill('[data-test=wunsch-text]', 'Ich frage den Kapitän nach dem Kurs.');
    await page.click('[data-test=wunsch-senden]');
    await zu(page);
    await page.waitForTimeout(1500);
    if (!puts.some((u) => u.includes('/missionen/sudeki/wuensche.json'))) throw new Error('Aktionswunsch wurde nicht hochgeladen');
    ok('Aktionswunsch wird nach wuensche.json hochgeladen');
    // Würfeln im Kampf auf „selbst würfeln“ stellen
    await page.click('.nav >> text=Charakter');
    await page.click('[data-test=wuerfeln-manuell]');
    await sichtbar(page, '[data-test=wuerfeln-manuell].on');
    await page.click('.nav >> text=Karte');
    // Kampf von der Spielleitung (anderes Handy): eigener Zug mit Angriff
    const meinId = await page.evaluate(() => JSON.parse(localStorage.getItem('dnd:geraet:v1')).aktiveRolle.id);
    const angriff = { name: 'Schwerthieb', wuerfel: 'W6', reichweite: 1, stat: 'staerke', statWert: 6, bonus: 3, schadenBonus: 2 };
    const ich = { id: meinId, art: 'spieler', name: 'Grok', charakterId: meinId, x: 3, y: 5, leben: 20, lebenMax: 20, verteidigung: 9, ruestung: 0, bewegung: 4, initiative: 2, angriff, mana: 10, manaMax: 10, skills: ['feuerball', 'kampfruf'], werte: { intelligenz: 6 } };
    const raeuber = { id: 'g-raeuber_nahkampf-1', art: 'gegner', name: 'Räuber 1', gegner: 'raeuber_nahkampf', x: 3, y: 4, leben: 60, lebenMax: 60, verteidigung: 10, ruestung: 0, bewegung: 4, initiative: 2, angriff: { name: 'schnitt', wuerfel: 'W6', reichweite: 1, statWert: 0, bonus: 3, schadenBonus: 0 } };
    kampfLog.ereignisse.push({ id: 'k-start', zeit: new Date().toISOString(), kampfId: 'k1', von: 'fremd', art: 'start', titel: 'Kampf im Laderaum', karte: { breite: 8, hoehe: 10, felder: '.'.repeat(80) }, teilnehmer: [ich, raeuber], reihenfolge: [meinId, raeuber.id], initiative: {} });
    await page.locator('[data-test=du-bist-dran]').waitFor({ state: 'visible', timeout: 15000 });
    if ((await page.locator('[data-test=feld-gruen]').count()) < 10) throw new Error('Grüne Felder fehlen');
    await page.screenshot({ path: SCREENS + '21-kampf-spieler.png', fullPage: true });
    ok('Spieler sieht den Kampf und „Du bist dran“ mit grünen Feldern');
    await page.click('[data-test=modus-angreifen]');
    await sichtbar(page, '[data-test=modus-hinweis] >> text=Räuber 1');
    await page.click('[data-test=modus-skills]');
    await page.click('[data-test=kampf-skill-feuerball]');
    await sichtbar(page, '[data-test=modus-hinweis] >> text=Feuerball');
    await page.click('[data-test="ziel-g-raeuber_nahkampf-1"]');
    await page.click('[data-test=dialog-wuerfeln]');
    await sichtbar(page, '[data-test=wurf-dialog-text]');
    if (await page.locator('[data-test=dialog-schaden]').count()) await page.click('[data-test=dialog-schaden]');
    await page.click('[data-test=dialog-ok]');
    await sichtbar(page, '[data-test=angriff-wuerfe] >> text=1. Treffer?');
    await page.screenshot({ path: SCREENS + '45-angriff-wuerfe.png', fullPage: true });
    await sichtbar(page, '[data-test=kampf-verlauf] >> text=/Feuerball\\) (trifft|verfehlt)/');
    ok('Selbst würfeln: W20 und Schaden per Tipp im Würfelfenster');
    await sichtbar(page, '[data-test=mana] >> text=3/10');
    ok('Skill im Kampf: Feuerball gewählt, Ziel angetippt, 7 Mana verbraucht');
    await page.click('[data-test=zug-beenden]');
    await sichtbar(page, '[data-test=kampf-kopf] >> text=Am Zug: Räuber 1');
    await page.waitForTimeout(1500);
    if (!puts.some((u) => u.includes('/missionen/sudeki/kampf.json'))) throw new Error('Kampfzug wurde nicht hochgeladen');
    ok('Angriff gewürfelt, Zug beendet und nach kampf.json hochgeladen');
    kampfLog.ereignisse.push({ id: 'k-z1', zeit: new Date().toISOString(), kampfId: 'k1', von: 'fremd', art: 'zugEnde', wer: raeuber.id });
    await page.locator('[data-test=du-bist-dran]').waitFor({ state: 'visible', timeout: 15000 });
    await page.click('[data-test=modus-skills]');
    await page.screenshot({ path: SCREENS + '60-skills.png', fullPage: true });
    await page.click('[data-test=kampf-skill-kampfruf]');
    await sichtbar(page, '[data-test=modus-hinweis] >> text=wirkt auf alle markierten Figuren');
    await page.click(`[data-test="ziel-${meinId}"]`);
    await sichtbar(page, '[data-test=kampf-verlauf] >> text=Kampfruf');
    await page.click(`[data-test="token-${meinId}"]`);
    await sichtbar(page, '[data-test=zustaende] >> text=Angefeuert');
    await page.screenshot({ path: SCREENS + '61-zustand.png', fullPage: true });
    ok('Stärkungs-Skill: Kampfruf wirkt sofort, Zustand steht an der Figur');
    await ctx.close();
  }

  // 3b) Mission 1 „Die stumme Glocke“ komplett im Testmodus: nach dem Tutorial zurück auf Level 1, jede Szene eines Weges, Pakt-Ende
  {
    const { ctx, page } = await neuerKontext();
    await page.goto(URL_APP);
    await page.fill('[data-test=name]', 'Philipp');
    await page.click('[data-test=rolle-spielleitung]');
    await page.click('text=Ja, ich leite');
    await page.fill('[data-test=pin]', '4711');
    await page.click('text=Weiter');
    await page.fill('[data-test=pin]', '4711');
    await page.click('text=PIN speichern');
    await page.click('text=Mission 1: Die stumme Glocke');
    await page.click('[data-test=mission-waehlen]');
    await sichtbar(page, '[data-test=mission-gewaehlt]');
    await page.click('.nav >> text=Mehr');
    await page.click('[data-test=testmodus] input');
    await page.click('text=Testspieler zufällig erstellen');
    // so tun, als käme die Gruppe aus dem Tutorial
    await page.click('.nav >> text=Team');
    await page.click('text=Gruppe belohnen');
    await page.fill('[data-test=belohnung-ep]', '300');
    await page.click('[data-test=belohnung-vergeben]');
    await sichtbar(page, '[data-test=gruppe] >> text=Level 3');
    await page.click('.nav >> text=Pult');
    await sichtbar(page, '[data-test=auf-anfang] >> text=Level 1');
    await page.screenshot({ path: SCREENS + '50-mission1-start.png' });
    await page.click('[data-test=mission-starten]');
    await sichtbar(page, '[data-test=pult-szene] >> text=Der Karren im Hohlweg');
    await page.click('.nav >> text=Team');
    await page.waitForTimeout(300);
    if (await page.locator('[data-test=gruppe] >> text=Level 3').count()) throw new Error('Nach dem Neustart sollte niemand mehr Level 3 sein');
    await sichtbar(page, '[data-test=gruppe] >> text=Level 1');
    ok('Mission 1 startet: Alle Charaktere sind wieder Level 1');

    await page.click('.nav >> text=Pult');
    const waehle = async (merker) => {
      await page.click(`[data-test=option-${merker}]`);
      await sichtbar(page, '[data-test=entschieden]');
    };
    const weiter = async (id, text) => {
      await page.click(`[data-test=weiter-${id}]`);
      await sichtbar(page, `[data-test=pult-szene] >> text=${text}`);
    };
    const kampf = async (gegner) => {
      await sichtbar(page, `[data-test=pult-szene] >> text=${gegner}`);
      await page.click('[data-test=kampf-starten]');
      await sichtbar(page, '[data-test=karte]');
      await page.waitForTimeout(150);
    };
    const kampfVorbei = async () => {
      await page.click('[data-test=kampf-sieg]');
      await page.locator('[data-test=kampf]').waitFor({ state: 'detached', timeout: 5000 });
      await page.click('.nav >> text=Pult');
    };
    const spiel = async (sel) => {
      await page.click('[data-test=spezial-starten]');
      await sichtbar(page, sel);
      await page.waitForTimeout(150);
    };
    const spielVorbei = async () => {
      await page.click('[data-test=spezial-ende-geschafft]');
      await page.locator('[data-test=spezial]').waitFor({ state: 'detached', timeout: 5000 });
      await page.click('.nav >> text=Pult');
    };
    await page.screenshot({ path: SCREENS + '51-entscheidung.png', fullPage: true });
    await waehle('josk-geholfen');
    await weiter('fest', 'Das Erntefest');
    await weiter('stille', 'Die Stille');
    await page.click('[data-test=rollenleiste] >> text=Testspieler 1');
    for (let i = 0; i < 6 && (await page.locator('.einblendung').count()); i++) await page.locator('.einblendung').first().click({ position: { x: 20, y: 20 } });
    await page.click('.nav >> text=Karte');
    await sichtbar(page, '[data-test=spieler-entscheidung] >> text=Erst alle in den Turm bringen');
    if ((await page.textContent('[data-test=szene]')).includes('vertraut euch')) throw new Error('Spieler sieht die Vorschau der Spielleitung');
    await sichtbar(page, '[data-test=gebietskarte] img[src*="szene-hollergrund"]');
    await page.screenshot({ path: SCREENS + '52-spieler-szene.png', fullPage: true });
    ok('Spieler sieht Szene und Entscheidung, aber nicht die Folgen');
    await page.click('[data-test=rollenleiste] >> text=Spielleitung');
    await page.click('.nav >> text=Pult');
    await waehle('leute-gerettet');
    await weiter('kampf-feld', 'Kampf im Rübenfeld');
    await kampf('5× Wurzelwicht');
    await page.screenshot({ path: SCREENS + '53-kampf-feld.png', fullPage: true });
    if ((await page.locator('[data-test=reihenfolge] .rf').count()) !== 8) throw new Error('3 Spieler und 5 Wichte erwartet');
    await kampfVorbei();
    await weiter('auftrag', 'Josk und drückt');
    await waehle('lohn-ehre');
    await weiter('glockenturm', 'Im Glockenturm');
    await waehle('odo-gut');
    ok('Akt 1: Entscheidungen verändern Kampf (ein Wicht mehr) und Texte (Josk kommt zurück)');
    await weiter('waldpfad', 'Der Pfad im Nebel');
    await waehle('woelfe-gelockt');
    await weiter('kampf-woelfe', 'Die Nebelwölfe');
    await kampf('2× Nebelwolf');
    await kampfVorbei();
    await weiter('runa', 'Großvater hat es euch erzählt');
    await waehle('runa-vertraut');
    await weiter('verfolgung', 'Der Nebel holt auf');
    await spiel('[data-test=rennbahn] >> text=Die Nebelranken');
    await spielVorbei();
    await weiter('krall', 'Krall');
    await waehle('krall-zurueck');
    ok('Akt 2: Wölfe, Runa, Rennen gegen den Nebel und Krall');
    await weiter('tor', 'Das Tor der Stimmen');
    await sichtbar(page, '[data-test=pult-szene] >> text=Runas Hilfe');
    await spiel('[data-test=schloss]');
    await spielVorbei();
    await weiter('wurzelhallen', 'Die Wurzelhallen');
    await spiel('.labyrinth.wurzel');
    await page.screenshot({ path: SCREENS + '54-wurzelhallen.png', fullPage: true });
    await spielVorbei();
    await weiter('kampf-golem', 'Der Moosgolem');
    await kampf('1× Räuber');
    await kampfVorbei();
    await weiter('quelle', 'Die Quelle');
    await waehle('quelle-opfer');
    await weiter('herz', 'Der Hollerkönig');
    await page.screenshot({ path: SCREENS + '55-herz.png', fullPage: true });
    await weiter('pakt', 'Ein neuer Vertrag');
    await sichtbar(page, '[data-test=pult-szene] >> text=statt 16');
    await page.screenshot({ path: SCREENS + '56-pakt.png', fullPage: true });
    await weiter('kampf-schatten', 'nehmen wir zusammen');
    await kampf('1× Glockenschatten (54 ❤️)');
    await page.screenshot({ path: SCREENS + '57-schatten.png', fullPage: true });
    await kampfVorbei();
    await sichtbar(page, '[data-test=weiter-ende-pakt] >> text=passt zu eurem Weg');
    ok('Akt 3: Tor, Wurzelhallen, Golem mit Krall, Quelle, Pakt mit leichterer Probe, geschwächter Schatten');
    await weiter('ende-pakt', 'Der zweite Vertrag');
    await weiter('heimkehr', 'Runa packt ihre Tasche');
    await page.screenshot({ path: SCREENS + '58-heimkehr.png', fullPage: true });
    await sichtbar(page, 'text=Letzte Szene der Mission');
    ok('Ende „Pakt“: Nachspiel nennt die Entscheidungen der Gruppe');
    await page.click('[data-test=mission-neu] summary');
    await page.click('[data-test=mission-neu-starten]');
    await sichtbar(page, '[data-test=pult-szene] >> text=Der Karren im Hohlweg');
    await sichtbar(page, '[data-test=option-josk-geholfen]');
    ok('Mission neu beginnen: wieder erste Szene, Entscheidungen offen');
    await ctx.close();
  }

  // 4) WLAN-Modus: Spielleitung ist Host, ein Spieler verbindet sich per WebRTC
  {
    const repo = fakeRepo();
    const token = () => localStorage.setItem('dnd:token:v1', 'github_pat_test');
    const sl = await neuerKontext(token);
    await sl.ctx.route('https://api.github.com/**', repo.handler('sl'));
    await sl.page.goto(URL_APP);
    await sl.page.fill('[data-test=name]', 'Leitung');
    await sl.page.click('[data-test=rolle-spielleitung]');
    await sl.page.click('text=Ja, ich leite');
    await sl.page.fill('[data-test=pin]', '1234');
    await sl.page.click('text=Weiter');
    await sl.page.fill('[data-test=pin]', '1234');
    await sl.page.click('text=PIN speichern');
    await sl.page.click('text=Tutorial: Sudeki');
    await sl.page.click('[data-test=mission-waehlen]');
    await sichtbar(sl.page, '[data-test=mission-gewaehlt]');
    await sl.page.click('.nav >> text=Mehr');
    await sl.page.click('[data-test=wlan] input');
    await sichtbar(sl.page, '[data-test=wlan-verbunden] >> text=Noch kein Handy');
    if (!repo.inhalt('dnd/tisch.json')?.lan) throw new Error('WLAN-Host nicht im Tisch');
    ok('Spielleitung schaltet den WLAN-Modus ein (Host im Tisch)');

    const sp = await neuerKontext(token);
    await sp.ctx.route('https://api.github.com/**', repo.handler('sp'));
    await sp.page.goto(URL_APP);
    await sp.page.fill('[data-test=name]', 'Mira');
    await sp.page.click('[data-test=rolle-spieler]');
    await sp.page.click('.nav >> text=Mehr');
    await sp.page.locator('[data-test=wlan-status] >> text=mit Spielleitung verbunden').waitFor({ state: 'visible', timeout: 40000 });
    await sichtbar(sl.page, '[data-test=wlan-verbunden] >> text=Mira');
    await sp.page.screenshot({ path: SCREENS + '22-wlan-spieler.png' });
    ok('Spieler verbindet sich per WLAN mit dem Host');

    const vorher = repo.zaehler.sp;
    await sp.page.waitForTimeout(8000);
    if (repo.zaehler.sp !== vorher) throw new Error(`Spieler hat trotz WLAN ${repo.zaehler.sp - vorher} GitHub-Abfragen gemacht`);
    ok('Verbundener Spieler fragt GitHub nicht mehr ab (0 Abfragen in 8 s)');

    await sl.page.click('.nav >> text=Pult');
    await sl.page.click('[data-test=mission-starten]');
    await sp.page.click('.nav >> text=Karte');
    await sp.page.locator('[data-test=szene] >> text=An Bord der Morgenwind').waitFor({ state: 'visible', timeout: 4000 });
    ok('Mission-Start kommt sofort über WLAN beim Spieler an');

    await wuerfelAuf(sp.page);
    await sp.page.click('[data-test=wuerfel-W6]');
    await sl.page.locator('[data-test=einblendung] >> text=Mira würfelt W6').waitFor({ state: 'visible', timeout: 4000 });
    await sl.page.screenshot({ path: SCREENS + '23-wlan-host-einblendung.png' });
    ok('Wurf des Spielers erscheint sofort beim Host');
    if (repo.zaehler.sp !== vorher) throw new Error('Spieler hat seinen Wurf selbst zu GitHub geschickt');
    ok('Den Wurf schreibt nur der Host nach GitHub (gesammelt)');
    // Host weg → Spieler spielt über GitHub weiter
    await sl.ctx.close();
    const davor = repo.zaehler.sp;
    for (let i = 0; i < 25 && repo.zaehler.sp === davor; i++) await sp.page.waitForTimeout(1000);
    if (repo.zaehler.sp === davor) throw new Error('Spieler fällt nicht auf GitHub zurück');
    ok('Ohne Host fällt der Spieler automatisch auf GitHub zurück');
    await sp.ctx.close();
  }
} catch (e) {
  console.error('✗ Smoke-Test fehlgeschlagen:', e.message);
  // Bildschirm beim Fehler sichern (zur Fehlersuche)
  for (const [i, p] of letzteSeiten.entries()) await p.screenshot({ path: SCREENS + `fehler-${i}.png`, fullPage: true }).catch(() => {});
  process.exitCode = 1;
}

const echteFehler = fehler.filter((f) => !f.includes('404'));
if (echteFehler.length) {
  console.error('✗ Konsolenfehler:\n' + echteFehler.join('\n'));
  process.exitCode = 1;
}
console.log(process.exitCode ? `Abbruch nach ${schritte} Schritten.` : `Alle ${schritte} Schritte bestanden.`);
await browser.close();
await new Promise((r) => server.httpServer.close(r));
