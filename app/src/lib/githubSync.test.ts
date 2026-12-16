import { describe, expect, it } from 'vitest';
import {
  ausBase64,
  commitNachricht,
  erstelleClient,
  istLimitFehler,
  PFADE,
  REPO,
  SyncFehler,
  verbindungEintragen,
  zuBase64,
  type Limit,
  type VerbindungsDatei,
} from './githubSync';

/**
 * Nachbau der GitHub-Contents-API für mehrere Dateien (wie cloud.test.ts der Japanisch-App):
 * sha-Prüfung beim Schreiben, ETag/304, Ordnerliste, eingebaute Konflikte und Fehlerstatus.
 */
function fakeGithub(opt: { konflikte?: number; status?: number; limit?: boolean; repo?: Record<string, unknown> } = {}) {
  const dateien = new Map<string, { text: string; sha: string }>();
  let n = 0;
  let konflikte = opt.konflikte ?? 0;
  const puts: { pfad: string; message: string; sha?: string }[] = [];
  const gets: { pfad: string; etag?: string }[] = [];
  const basis = `https://api.github.com/repos/${REPO.owner}/${REPO.name}`;
  const kopf = { 'x-ratelimit-remaining': '4321', 'x-ratelimit-reset': '1800003600' };

  function anlegen(pfad: string, inhalt: unknown) {
    dateien.set(pfad, { text: JSON.stringify(inhalt), sha: `sha${++n}` });
  }

  const f = (async (url: string, init?: RequestInit) => {
    const u = String(url);
    if (opt.limit) {
      return new Response('{"message":"API rate limit exceeded"}', {
        status: 403,
        headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800000600' },
      });
    }
    if (opt.status) return new Response('{}', { status: opt.status });
    if (u === basis) {
      return new Response(JSON.stringify(opt.repo ?? { private: true, permissions: { push: true } }), {
        status: 200,
        headers: { ...kopf, 'github-authentication-token-expiration': '2027-06-30 00:00:00 UTC' },
      });
    }
    const pfad = u.slice(`${basis}/contents/`.length);
    const h = new Headers(init?.headers);
    if (init?.method === 'PUT') {
      const body = JSON.parse(String(init.body));
      puts.push({ pfad, message: body.message, sha: body.sha });
      if (konflikte > 0) {
        konflikte--;
        // jemand anderes war schneller und hat inzwischen geschrieben
        const alt = dateien.get(pfad);
        const altInhalt = alt ? JSON.parse(alt.text) : { format: 'dnd-verbindung', version: 1, geraete: {} };
        anlegen(pfad, { ...altInhalt, geraete: { ...altInhalt.geraete, [`fremd${konflikte}`]: { name: 'Fremd', zeit: 'x' } } });
        return new Response('{}', { status: 409 });
      }
      if (dateien.get(pfad)?.sha !== body.sha) return new Response('{}', { status: 409 });
      dateien.set(pfad, { text: ausBase64(body.content), sha: `sha${++n}` });
      return new Response(JSON.stringify({ content: { sha: `sha${n}` } }), { status: 201, headers: kopf });
    }
    gets.push({ pfad, etag: h.get('If-None-Match') ?? undefined });
    // Ordner?
    const imOrdner = [...dateien.keys()].filter((p) => p.startsWith(pfad + '/') && !p.slice(pfad.length + 1).includes('/'));
    if (imOrdner.length) {
      const ordnerEtag = `"d${imOrdner.map((p) => dateien.get(p)!.sha).join('-')}"`;
      if (h.get('If-None-Match') === ordnerEtag) return new Response(null, { status: 304, headers: kopf });
      return new Response(
        JSON.stringify([
          ...imOrdner.map((p) => ({ type: 'file', name: p.split('/').pop(), path: p, sha: dateien.get(p)!.sha })),
          { type: 'dir', name: 'unterordner', path: `${pfad}/unterordner`, sha: 'd' },
        ]),
        { status: 200, headers: { ...kopf, etag: ordnerEtag } },
      );
    }
    const d = dateien.get(pfad);
    if (!d) return new Response('{}', { status: 404, headers: kopf });
    const etag = `"${d.sha}"`;
    if (h.get('If-None-Match') === etag) return new Response(null, { status: 304, headers: kopf });
    return new Response(JSON.stringify({ sha: d.sha, content: zuBase64(d.text), encoding: 'base64' }), {
      status: 200,
      headers: { ...kopf, etag },
    });
  }) as typeof fetch;

  return { f, puts, gets, anlegen, inhalt: (p: string) => (dateien.has(p) ? JSON.parse(dateien.get(p)!.text) : undefined) };
}

const JETZT = new Date('2026-12-15T20:00:00Z');

describe('Pfade', () => {
  it('alle Dateien liegen im Ordner dnd/ von Apps_privat', () => {
    expect(REPO).toEqual({ owner: 'PhilippWagner94', name: 'Apps_privat', ordner: 'dnd' });
    expect(PFADE.charakter('abc')).toBe('dnd/charaktere/abc.json');
    expect(PFADE.spiel('sudeki')).toBe('dnd/missionen/sudeki/spiel.json');
    expect(PFADE.wuerfe('sudeki')).toBe('dnd/missionen/sudeki/wuerfe.json');
    expect(PFADE.npc('n1')).toBe('dnd/npc/n1.json');
    expect(PFADE.verbindung).toBe('dnd/_verbindung.json');
  });
});

describe('Base64', () => {
  it('Umlaute und Emojis überstehen den Weg', () => {
    const t = 'Schwertrobbe 🦭 – Größe, Frostdolch';
    expect(ausBase64(zuBase64(t))).toBe(t);
  });
});

describe('lesen und schreiben', () => {
  it('fehlende Datei, anlegen, lesen', async () => {
    const gh = fakeGithub();
    const c = erstelleClient({ token: 't', fetch: gh.f });
    expect(await c.lesen('dnd/x.json')).toEqual({ status: 'fehlt' });
    await c.schreiben('dnd/x.json', { a: 'ä' }, undefined, 'neu');
    const r = await c.lesen<{ a: string }>('dnd/x.json');
    expect(r.status === 'ok' && r.inhalt.a).toBe('ä');
    expect(gh.puts[0].sha).toBeUndefined();
  });
  it('schreiben mit veraltetem sha ergibt einen Konflikt', async () => {
    const gh = fakeGithub();
    gh.anlegen('dnd/x.json', { a: 1 });
    const c = erstelleClient({ token: 't', fetch: gh.f });
    await expect(c.schreiben('dnd/x.json', { a: 2 }, 'veraltet', 'x')).rejects.toMatchObject({ art: 'konflikt' });
  });
  it('bedingtes Lesen mit ETag: unveränderte Datei kommt als 304', async () => {
    const gh = fakeGithub();
    gh.anlegen('dnd/tisch.json', { format: 'dnd-tisch' });
    const c = erstelleClient({ token: 't', fetch: gh.f });
    const erst = await c.lesen('dnd/tisch.json');
    expect(erst.status).toBe('ok');
    const etag = erst.status === 'ok' ? erst.etag : undefined;
    expect(await c.lesen('dnd/tisch.json', etag)).toEqual({ status: 'unveraendert' });
    gh.anlegen('dnd/tisch.json', { format: 'dnd-tisch', missionId: 'sudeki' });
    expect((await c.lesen('dnd/tisch.json', etag)).status).toBe('ok');
  });
  it('kaputtes JSON wird als Dateifehler gemeldet', async () => {
    const gh = fakeGithub();
    const c = erstelleClient({ token: 't', fetch: gh.f });
    await c.schreiben('dnd/x.json', 'ok', undefined, 'x');
    // Inhalt direkt verderben
    const kaputt = (async (url: string, init?: RequestInit) => {
      const r = await gh.f(url, init);
      if (init?.method) return r;
      return new Response(JSON.stringify({ sha: 's', content: zuBase64('{kaputt'), encoding: 'base64' }), { status: 200 });
    }) as typeof fetch;
    await expect(erstelleClient({ token: 't', fetch: kaputt }).lesen('dnd/x.json')).rejects.toMatchObject({ art: 'datei' });
  });
});

describe('auflisten', () => {
  it('liefert nur Dateien eines Ordners, fehlender Ordner = leer', async () => {
    const gh = fakeGithub();
    gh.anlegen(PFADE.charakter('a'), {});
    gh.anlegen(PFADE.charakter('b'), {});
    const c = erstelleClient({ token: 't', fetch: gh.f });
    expect((await c.auflisten(PFADE.charaktere)).map((e) => e.name)).toEqual(['a.json', 'b.json']);
    expect(await c.auflisten(PFADE.npcs)).toEqual([]);
  });
  it('bedingt: unveränderter Ordner kommt als 304, fehlender als leere Liste', async () => {
    const gh = fakeGithub();
    gh.anlegen(PFADE.charakter('a'), {});
    const c = erstelleClient({ token: 't', fetch: gh.f });
    const erst = await c.auflistenBedingt(PFADE.charaktere);
    expect(erst.status === 'ok' && erst.eintraege.map((e) => e.name)).toEqual(['a.json']);
    const etag = erst.status === 'ok' ? erst.etag : undefined;
    expect(etag).toBeTruthy();
    expect(await c.auflistenBedingt(PFADE.charaktere, etag)).toEqual({ status: 'unveraendert' });
    gh.anlegen(PFADE.charakter('b'), {});
    expect((await c.auflistenBedingt(PFADE.charaktere, etag)).status).toBe('ok');
    expect(await c.auflistenBedingt(PFADE.npcs)).toEqual({ status: 'ok', eintraege: [] });
  });
});

describe('aktualisieren (Konflikt → neu lesen und wiederholen)', () => {
  const ich = { id: 'g1', name: 'Philipp', rolle: 'spielleitung' };
  it('legt die Testdatei beim ersten Mal an', async () => {
    const gh = fakeGithub();
    const c = erstelleClient({ token: 't', fetch: gh.f });
    const e = await c.aktualisieren<VerbindungsDatei>(PFADE.verbindung, (alt) => verbindungEintragen(alt, ich, JETZT), commitNachricht('Philipp', 'Sync-Test'));
    expect(e.geschrieben).toBe(true);
    expect(gh.puts[0].message).toBe('DnD: Philipp – Sync-Test');
    expect(gh.inhalt(PFADE.verbindung).geraete.g1.name).toBe('Philipp');
  });
  it('bei Konflikt wird neu gelesen; der fremde Eintrag bleibt erhalten', async () => {
    const gh = fakeGithub({ konflikte: 2 });
    const c = erstelleClient({ token: 't', fetch: gh.f });
    const e = await c.aktualisieren<VerbindungsDatei>(PFADE.verbindung, (alt) => verbindungEintragen(alt, ich, JETZT), 'x');
    expect(e.versuche).toBe(3);
    expect(Object.keys(gh.inhalt(PFADE.verbindung).geraete).sort()).toEqual(['fremd0', 'fremd1', 'g1']);
  });
  it('gibt nach zu vielen Konflikten auf', async () => {
    const gh = fakeGithub({ konflikte: 5 });
    const c = erstelleClient({ token: 't', fetch: gh.f });
    await expect(c.aktualisieren(PFADE.verbindung, (alt) => verbindungEintragen(alt as never, ich, JETZT), 'x')).rejects.toMatchObject({ art: 'konflikt' });
  });
  it('nichts zu ändern: kein Schreiben', async () => {
    const gh = fakeGithub();
    const c = erstelleClient({ token: 't', fetch: gh.f });
    const e = await c.aktualisieren(PFADE.tisch, () => null, 'x');
    expect(e.geschrieben).toBe(false);
    expect(gh.puts).toEqual([]);
  });
});

describe('Fehler und Limit', () => {
  it('Rate-Limit wird erkannt und mit Wartezeit gemeldet', async () => {
    const gh = fakeGithub({ limit: true });
    const c = erstelleClient({ token: 't', fetch: gh.f });
    const e = (await c.lesen('dnd/tisch.json').catch((x) => x)) as SyncFehler;
    expect(e.art).toBe('limit');
    expect(e.wiederAb).toBe(1_800_000_600_000);
    expect(e.message).toContain('Abfragelimit');
  });
  it('403 ohne Limit-Header ist ein Rechte-Fehler', async () => {
    expect(istLimitFehler(new Response('{}', { status: 403 }))).toBe(false);
    expect(istLimitFehler(new Response('{}', { status: 429 }))).toBe(true);
    const c = erstelleClient({ token: 't', fetch: fakeGithub({ status: 403 }).f });
    await expect(c.lesen('dnd/x.json')).rejects.toMatchObject({ art: 'rechte' });
  });
  it('meldet das verbleibende Kontingent', async () => {
    const gh = fakeGithub();
    let l: Limit | undefined;
    const c = erstelleClient({ token: 't', fetch: gh.f, beiLimit: (x) => (l = x) });
    await c.lesen('dnd/x.json');
    expect(l).toEqual({ rest: 4321, reset: 1_800_003_600_000 });
  });
  it('kein Netz', async () => {
    const c = erstelleClient({ token: 't', fetch: (async () => { throw new TypeError('offline'); }) as typeof fetch });
    await expect(c.lesen('dnd/x.json')).rejects.toMatchObject({ art: 'netz' });
  });
});

describe('testeVerbindung', () => {
  it('ok mit Ablaufdatum', async () => {
    const c = erstelleClient({ token: 't', fetch: fakeGithub().f });
    expect(await c.testeVerbindung()).toEqual({ ok: true, ablauf: '2027-06-30' });
  });
  it('leerer Token, ungültiger Token, nur Leserecht, öffentliches Repo', async () => {
    await expect(erstelleClient({ token: ' ', fetch: fakeGithub().f }).testeVerbindung()).rejects.toMatchObject({ art: 'token' });
    await expect(erstelleClient({ token: 't', fetch: fakeGithub({ status: 401 }).f }).testeVerbindung()).rejects.toMatchObject({ art: 'token' });
    await expect(erstelleClient({ token: 't', fetch: fakeGithub({ status: 404 }).f }).testeVerbindung()).rejects.toMatchObject({ art: 'repo' });
    await expect(
      erstelleClient({ token: 't', fetch: fakeGithub({ repo: { private: true, permissions: { push: false } } }).f }).testeVerbindung(),
    ).rejects.toMatchObject({ art: 'rechte' });
    await expect(
      erstelleClient({ token: 't', fetch: fakeGithub({ repo: { private: false, permissions: { push: true } } }).f }).testeVerbindung(),
    ).rejects.toMatchObject({ art: 'repo' });
  });
});
