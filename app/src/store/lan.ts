import { useSyncExternalStore } from 'react';
import { commitNachricht, PFADE, type GitHubClient } from '../lib/githubSync';
import { holeKampf, abonniereKampf, kampfBestaetigt, kampfEmpfangen, offeneKampfListe } from './kampf';
import { istLanSignal, signalOffen, STILLE_MAX_MS, zerlegen, zusammensetzer, type LanDaten, type LanNachricht, type LanSignal } from '../lib/lan';
import type { Tisch } from '../lib/tisch';
import { abonniereSpiel, holeSpiel, offeneWunschListe, spielstandEmpfangen, wuenscheBestaetigt, wuenscheEmpfangen } from './spiel';
import { abonniereStand, charaktereEmpfangen, holeCharakter, holeStand, neueId, offeneUploads, uploadErledigt, uploadVormerken } from './store';
import { abonniereWuerfe, holeWuerfe, offeneWurfListe, wuerfeBestaetigt, wuerfeEmpfangen } from './wuerfe';

// WLAN-Modus (siehe lib/lan.ts): WebRTC-Verbindungen zwischen den Handys und dem Handy der Spielleitung (Host).
// Verbindungsaufbau einmalig über dnd/lan/<geraetId>.json, danach laufen alle Daten direkt im WLAN.

export type LanStatus = 'aus' | 'verbinde' | 'verbunden' | 'getrennt';

export interface LanZustand {
  rolle: 'aus' | 'host' | 'spieler';
  status: LanStatus;
  /** Host: verbundene Handys */
  verbunden: { geraetId: string; name: string }[];
  meldung?: string;
}

let zustand: LanZustand = { rolle: 'aus', status: 'aus', verbunden: [] };
const hoerer = new Set<() => void>();
function setze(teil: Partial<LanZustand>) {
  zustand = { ...zustand, ...teil };
  for (const h of hoerer) h();
}
export function useLan(): LanZustand {
  return useSyncExternalStore(
    (h) => {
      hoerer.add(h);
      return () => hoerer.delete(h);
    },
    () => zustand,
  );
}
export function holeLan(): LanZustand {
  return zustand;
}

/** Ist dieses Handy als Spieler mit dem Host verbunden? Dann fragt es GitHub nicht selbst ab. */
export function lanSpielerVerbunden(): boolean {
  return zustand.rolle === 'spieler' && zustand.status === 'verbunden';
}
/** Ist dieses Handy Host mit mindestens einer Verbindung? Dann lädt es höchstens jede Minute hoch. */
export function lanHostMitVerbindungen(): boolean {
  return zustand.rolle === 'host' && zustand.verbunden.length > 0;
}

// ---------- Anbindung an den Tisch (von sync.ts gesetzt, vermeidet Kreis-Importe) ----------

interface TischZugang {
  tisch: () => Tisch | null;
  tischVomHost: (t: Tisch | null) => void;
  abonniere: (h: () => void) => () => void;
}
let tz: TischZugang | null = null;

// ---------- Verbindungen ----------

const ICE: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

interface Peer {
  geraetId: string;
  name: string;
  pc: RTCPeerConnection;
  kanal?: RTCDataChannel;
  zuletzt: number;
  lies: (roh: string) => LanNachricht | null;
}

/** Host: alle Spieler; Spieler: nur der Host (Schlüssel 'host'). */
const peers = new Map<string, Peer>();

function warteAufIce(pc: RTCPeerConnection, ms = 2500): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((ok) => {
    const t = setTimeout(ok, ms);
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(t);
        ok();
      }
    });
  });
}

function senden(p: Peer, n: LanNachricht) {
  if (p.kanal?.readyState !== 'open') return;
  try {
    for (const teil of zerlegen(JSON.stringify(n), neueId())) p.kanal.send(teil);
  } catch (e) {
    console.warn('WLAN: Senden fehlgeschlagen', e);
  }
}

function anAlle(n: LanNachricht) {
  for (const p of peers.values()) senden(p, n);
}

function verbundeneAktualisieren() {
  const offen = [...peers.values()].filter((p) => p.kanal?.readyState === 'open');
  if (zustand.rolle === 'host') setze({ verbunden: offen.map((p) => ({ geraetId: p.geraetId, name: p.name })) });
  else if (zustand.rolle === 'spieler') setze({ status: offen.length ? 'verbunden' : zustand.status === 'verbunden' ? 'getrennt' : zustand.status });
}

function schliessen(key: string) {
  const p = peers.get(key);
  if (!p) return;
  peers.delete(key);
  try {
    p.kanal?.close();
    p.pc.close();
  } catch {
    /* egal */
  }
  verbundeneAktualisieren();
}

function kanalEinrichten(key: string, p: Peer, k: RTCDataChannel) {
  p.kanal = k;
  k.onopen = () => {
    p.zuletzt = Date.now();
    verbundeneAktualisieren();
    if (zustand.rolle === 'host') schnappschussSenden(p);
    else {
      senden(p, { typ: 'hallo', geraetId: holeStand().geraet.id, name: holeStand().geraet.name });
      offenesSenden();
    }
  };
  k.onclose = () => schliessen(key);
  k.onmessage = (ev) => {
    p.zuletzt = Date.now();
    const n = p.lies(String(ev.data));
    if (n) empfangen(p, n);
  };
}

// ---------- Nachrichten ----------

function empfangen(p: Peer, n: LanNachricht) {
  const ich = holeStand().geraet.id;
  if (n.typ === 'ping') return;
  if (n.typ === 'hallo') {
    p.name = n.name || p.name;
    verbundeneAktualisieren();
    return;
  }
  if (n.typ === 'ack') {
    if (n.art === 'wuerfe') wuerfeBestaetigt(n.ids);
    else if (n.art === 'wuensche') wuenscheBestaetigt(n.ids);
    else if (n.art === 'kampf') kampfBestaetigt(n.ids);
    else if (n.art === 'charaktere')
      for (const s of n.stand) {
        const c = holeCharakter(s.id);
        if (!c || c.geaendert <= s.geaendert) uploadErledigt(s.id);
      }
    return;
  }
  const d = n.daten;
  const alsHost = zustand.rolle === 'host';
  switch (d.art) {
    case 'tisch':
      if (!alsHost) tz?.tischVomHost(d.tisch);
      break;
    case 'wuerfe':
      wuerfeEmpfangen(d.missionId, d.wuerfe, { alsHost, geraetId: ich });
      if (alsHost) senden(p, { typ: 'ack', art: 'wuerfe', ids: d.wuerfe.map((w) => w.id) });
      break;
    case 'wuensche':
      wuenscheEmpfangen(d.missionId, d.wuensche, alsHost);
      if (alsHost) senden(p, { typ: 'ack', art: 'wuensche', ids: d.wuensche.map((w) => w.id) });
      break;
    case 'kampf':
      kampfEmpfangen(d.missionId, d.ereignisse, alsHost);
      if (alsHost) senden(p, { typ: 'ack', art: 'kampf', ids: d.ereignisse.map((e) => e.id) });
      break;
    case 'spiel':
      if (!alsHost) spielstandEmpfangen(d.missionId, d.spielstand);
      break;
    case 'charaktere': {
      const geaendert = charaktereEmpfangen(d.charaktere);
      if (alsHost) {
        for (const id of geaendert) if (holeCharakter(id)?.besitzer !== ich) uploadVormerken(id);
        senden(p, { typ: 'ack', art: 'charaktere', stand: d.charaktere.map((c) => ({ id: c.id, geaendert: c.geaendert })) });
      }
      break;
    }
  }
}

function missionId(): string | undefined {
  return tz?.tisch()?.missionId ?? holeStand().geraet.missionId;
}

/** Was der Host für eine Art gerade weiß. */
function hostDaten(art: LanDaten['art']): LanDaten | null {
  const m = missionId();
  switch (art) {
    case 'tisch':
      return { art, tisch: tz?.tisch() ?? null };
    case 'wuerfe': {
      const w = holeWuerfe();
      return w.missionId === (m ?? 'frei') ? { art, missionId: w.missionId, wuerfe: w.log.slice(-150) } : null;
    }
    case 'wuensche': {
      const s = holeSpiel();
      return m && s.missionId === m ? { art, missionId: m, wuensche: s.wuensche.slice(-100) } : null;
    }
    case 'spiel': {
      const s = holeSpiel();
      return m && s.missionId === m ? { art, missionId: m, spielstand: s.spielstand } : null;
    }
    case 'kampf': {
      const k = holeKampf();
      return m && k.missionId === m ? { art, missionId: m, ereignisse: k.ereignisse.filter((e) => e.kampfId === k.stand?.kampfId || e.kampfId === k.spezial?.id) } : null;
    }
    case 'charaktere':
      return { art, charaktere: holeStand().daten.charaktere.filter((c) => !c.istTest) };
  }
}

const ARTEN: LanDaten['art'][] = ['tisch', 'charaktere', 'spiel', 'wuensche', 'wuerfe', 'kampf'];

function schnappschussSenden(p: Peer) {
  for (const art of ARTEN) {
    const d = hostDaten(art);
    if (d) senden(p, { typ: 'daten', daten: d });
  }
}

const letztGesendet = new Map<string, string>();
const timerArt = new Map<string, ReturnType<typeof setTimeout>>();
/** Host: geänderte Arten an alle schicken (kurz gesammelt). */
function hostVerteilen(art: LanDaten['art']) {
  if (zustand.rolle !== 'host' || !peers.size) return;
  clearTimeout(timerArt.get(art));
  timerArt.set(
    art,
    setTimeout(() => {
      const d = hostDaten(art);
      if (!d) return;
      const text = JSON.stringify(d);
      if (letztGesendet.get(art) === text) return;
      letztGesendet.set(art, text);
      anAlle({ typ: 'daten', daten: d });
    }, 120),
  );
}

let timerOffen: ReturnType<typeof setTimeout> | undefined;
/** Spieler: eigene, noch nicht bestätigte Daten an den Host. */
function offenesSenden() {
  if (zustand.rolle !== 'spieler') return;
  clearTimeout(timerOffen);
  timerOffen = setTimeout(() => {
    const host = peers.get('host');
    if (!host || host.kanal?.readyState !== 'open') return;
    const m = missionId();
    const wuerfe = offeneWurfListe();
    for (const id of new Set(wuerfe.map((w) => w.missionId))) senden(host, { typ: 'daten', daten: { art: 'wuerfe', missionId: id, wuerfe: wuerfe.filter((w) => w.missionId === id) } });
    const wuensche = offeneWunschListe();
    for (const id of new Set(wuensche.map((w) => w.missionId))) senden(host, { typ: 'daten', daten: { art: 'wuensche', missionId: id, wuensche: wuensche.filter((w) => w.missionId === id) } });
    const kampf = offeneKampfListe();
    if (kampf.length && m) senden(host, { typ: 'daten', daten: { art: 'kampf', missionId: m, ereignisse: kampf } });
    const chars = offeneUploads()
      .map((id) => holeCharakter(id))
      .filter((c): c is NonNullable<typeof c> => !!c && !c.istTest);
    if (chars.length) senden(host, { typ: 'daten', daten: { art: 'charaktere', charaktere: chars } });
  }, 80);
}

// ---------- Verbindungsaufbau ----------

interface Warten {
  versuch: string;
  pc: RTCPeerConnection;
  seit: number;
  etag?: string;
}
let warten: Warten | null = null;
let naechsterVersuch = 0;
const beantwortet = new Set<string>();
let lanEtag: string | undefined;

function neuerPeer(key: string, geraetId: string, name: string): Peer {
  schliessen(key);
  const pc = new RTCPeerConnection(ICE);
  const p: Peer = { geraetId, name, pc, zuletzt: Date.now(), lies: zusammensetzer() };
  peers.set(key, p);
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') schliessen(key);
  };
  return p;
}

/** Spieler: Verbindung zum Host aufbauen bzw. auf die Antwort warten. Wird bei jedem Abgleich aufgerufen. */
async function spielerSchritt(c: GitHubClient, hostId: string) {
  const ich = holeStand().geraet;
  if (peers.get('host')?.kanal?.readyState === 'open') return;
  if (warten) {
    if (Date.now() - warten.seit > 60_000) {
      schliessen('host');
      warten = null;
      naechsterVersuch = Date.now() + 20_000;
      setze({ status: 'getrennt', meldung: 'Host nicht erreicht – Abgleich läuft über GitHub.' });
      return;
    }
    const r = await c.lesen<LanSignal>(PFADE.lan(ich.id), warten.etag);
    if (r.status !== 'ok') return;
    warten.etag = r.etag;
    const s = r.inhalt;
    if (istLanSignal(s) && s.versuch === warten.versuch && s.antwort && warten.pc.signalingState === 'have-local-offer') {
      await warten.pc.setRemoteDescription(JSON.parse(s.antwort));
      warten = null;
    }
    return;
  }
  if (Date.now() < naechsterVersuch) return;
  setze({ status: 'verbinde', meldung: undefined });
  const p = neuerPeer('host', hostId, 'Spielleitung');
  kanalEinrichten('host', p, p.pc.createDataChannel('dnd'));
  await p.pc.setLocalDescription(await p.pc.createOffer());
  await warteAufIce(p.pc);
  const versuch = neueId();
  const signal: LanSignal = { format: 'dnd-lan', version: 1, von: ich.id, name: ich.name, versuch, zeit: new Date().toISOString(), angebot: JSON.stringify(p.pc.localDescription) };
  await c.aktualisieren<LanSignal>(PFADE.lan(ich.id), () => signal, commitNachricht(ich.name, 'WLAN-Verbindung anfragen'));
  warten = { versuch, pc: p.pc, seit: Date.now() };
}

/** Host: offene Verbindungsanfragen beantworten. */
async function hostSchritt(c: GitHubClient) {
  const r = await c.auflistenBedingt(PFADE.lanOrdner, lanEtag);
  if (r.status === 'unveraendert') return;
  lanEtag = r.etag;
  const ich = holeStand().geraet;
  for (const e of r.eintraege) {
    const d = await c.lesen<LanSignal>(e.pfad);
    if (d.status !== 'ok' || !istLanSignal(d.inhalt)) continue;
    const s = d.inhalt;
    if (!signalOffen(s) || beantwortet.has(s.versuch) || s.von === ich.id) continue;
    beantwortet.add(s.versuch);
    const p = neuerPeer(s.von, s.von, s.name);
    p.pc.ondatachannel = (ev) => kanalEinrichten(s.von, p, ev.channel);
    await p.pc.setRemoteDescription(JSON.parse(s.angebot));
    await p.pc.setLocalDescription(await p.pc.createAnswer());
    await warteAufIce(p.pc);
    const antwort = JSON.stringify(p.pc.localDescription);
    await c.aktualisieren<LanSignal>(
      e.pfad,
      (alt) => (istLanSignal(alt) && alt.versuch === s.versuch ? { ...alt, antwort, hostId: ich.id } : null),
      commitNachricht(ich.name, `WLAN-Verbindung für ${s.name || 'Spieler'}`),
    );
    lanEtag = undefined;
  }
}

/**
 * Ein Schritt im Abgleich (aus sync.ts). `tisch.lan` entscheidet: Host ist, wer dort steht; alle anderen sind Spieler.
 * Ohne WebRTC (alte Browser) bleibt alles bei GitHub.
 */
export async function lanSchritt(c: GitHubClient, tisch: Tisch | null, lanGeaendert = true): Promise<void> {
  if (typeof RTCPeerConnection === 'undefined') return;
  const ich = holeStand().geraet.id;
  const hostId = tisch?.lan?.hostId;
  const rolle: LanZustand['rolle'] = !hostId ? 'aus' : hostId === ich ? 'host' : 'spieler';
  if (rolle !== zustand.rolle) {
    for (const k of [...peers.keys()]) schliessen(k);
    warten = null;
    setze({ rolle, status: rolle === 'aus' ? 'aus' : rolle === 'host' ? 'verbunden' : 'verbinde', verbunden: [], meldung: undefined });
  }
  wachHalten(rolle === 'host');
  if (rolle === 'host') {
    if (lanGeaendert) await hostSchritt(c);
  }
  else if (rolle === 'spieler') await spielerSchritt(c, hostId!);
}

// ---------- Lebenszeichen, Bildschirm wach halten ----------

let wachSperre: { release: () => Promise<void> } | null = null;
async function wachHalten(an: boolean) {
  const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
  try {
    if (an && !wachSperre && nav.wakeLock && document.visibilityState === 'visible') {
      wachSperre = await nav.wakeLock.request('screen');
      (wachSperre as unknown as EventTarget).addEventListener?.('release', () => (wachSperre = null));
    } else if (!an && wachSperre) {
      await wachSperre.release();
      wachSperre = null;
    }
  } catch {
    /* nicht erlaubt oder nicht unterstützt */
  }
}

let eingerichtet = false;
/** Einmal beim Start (aus sync.ts). */
export function lanEinrichten(zugang: TischZugang) {
  tz = zugang;
  if (eingerichtet || typeof window === 'undefined') return;
  eingerichtet = true;
  // Host verteilt Änderungen, Spieler schicken Offenes
  const beiAenderung = (art: LanDaten['art']) => () => {
    if (zustand.rolle === 'host') hostVerteilen(art);
    else if (zustand.rolle === 'spieler') offenesSenden();
  };
  abonniereWuerfe(beiAenderung('wuerfe'));
  abonniereKampf(beiAenderung('kampf'));
  abonniereSpiel(() => {
    beiAenderung('spiel')();
    beiAenderung('wuensche')();
  });
  abonniereStand(beiAenderung('charaktere'));
  zugang.abonniere(beiAenderung('tisch'));
  setInterval(() => {
    const jetzt = Date.now();
    for (const [k, p] of peers) {
      if (p.kanal?.readyState === 'open') {
        senden(p, { typ: 'ping' });
        if (jetzt - p.zuletzt > STILLE_MAX_MS) schliessen(k);
      }
    }
    if (zustand.rolle === 'spieler' && offeneWurfListe().length + offeneWunschListe().length + offeneKampfListe().length + offeneUploads().length) offenesSenden();
  }, 5000);
}
