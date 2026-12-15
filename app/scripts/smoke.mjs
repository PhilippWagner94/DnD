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

const browser = await chromium.launch();
const fehler = [];
let schritte = 0;
function ok(text) {
  schritte++;
  console.log(`✓ ${text}`);
}
async function neuerKontext(vorher) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  if (vorher) await ctx.addInitScript(vorher);
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && fehler.push(m.text()));
  page.on('pageerror', (e) => fehler.push(String(e)));
  return { ctx, page };
}
const sichtbar = (page, sel) => page.locator(sel).first().waitFor({ state: 'visible', timeout: 5000 });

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
    await sichtbar(page, 'text=Mission 1: Sudeki');
    await page.screenshot({ path: SCREENS + '3-missionen-sl.png' });
    ok('Nach PIN: Missionsauswahl mit Sudeki');
    await page.click('text=Mission 1: Sudeki');
    await sichtbar(page, '[data-test=mission-waehlen]');
    await page.click('[data-test=mission-waehlen]');
    await sichtbar(page, '[data-test=mission-gewaehlt]');
    await page.click('summary:has-text("Kampf im Laderaum")');
    await page.screenshot({ path: SCREENS + '4-mission-sl.png', fullPage: false });
    ok('Mission gewählt, Szenenbaum sichtbar');

    // Testmodus
    await page.click('.nav >> text=Leitung');
    await page.click('[data-test=testmodus] input');
    await sichtbar(page, '[data-test=rollenleiste]');
    await page.click('[data-test=rollenleiste] >> text=Testspieler 2');
    await sichtbar(page, '.nav >> text=Charakter');
    await page.click('.nav >> text=Charakter');
    await sichtbar(page, 'text=gesteuert von Spielleitung');
    await page.screenshot({ path: SCREENS + '5-testmodus.png' });
    ok('Testmodus: Umschalter wechselt auf Testspieler 2');
    await page.click('[data-test=rollenleiste] >> text=Spielleitung');
    await page.click('.nav >> text=Leitung');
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
    await sichtbar(page, '.nav >> text=Leitung');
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
    const { ctx, page } = await neuerKontext(() => localStorage.setItem('dnd:token:v1', 'github_pat_test'));
    let abfragen = 0;
    await ctx.route('https://api.github.com/**', (route) => {
      abfragen++;
      const u = route.request().url();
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
    await sichtbar(page, 'text=Die Spielleitung hat gewählt');
    await sichtbar(page, '[data-test=spieler-mission] >> text=Sudeki');
    await page.screenshot({ path: SCREENS + '7-spieler-mission.png' });
    ok('Spieler sieht die gewählte Mission');
    await page.click('.nav >> text=Mehr');
    await sichtbar(page, '[data-test=sync-status]:has-text("verbunden")');
    await page.screenshot({ path: SCREENS + '8-einstellungen.png', fullPage: true });
    ok(`Einstellungen zeigen „verbunden“ (${abfragen} API-Abfragen)`);
    await ctx.close();
  }
} catch (e) {
  console.error('✗ Smoke-Test fehlgeschlagen:', e.message);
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
