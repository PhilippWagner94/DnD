# DnD-App – Übergabe für neue Chats

> **Kurz und aktuell halten.** Diese Datei ist der einzige Pflicht-Einstieg für einen neuen Chat. Nach **jeder** Änderung an der App
> werden hier „Stand“ und „Offen“ aktualisiert, dazu `START-PROMPT.md` (Zeile „Stand“). Details stehen in `PROJEKT-BACKUP.md`
> (Entscheidungen je Version, chronologisch) und `docs/KONZEPT.md` (Regelwerk, Ideen) – dort **nur gezielt suchen** (`grep`), nicht ganz lesen.

## Stand
- **Version 0.15.0** (23.12.2026), Phasen 1–7 fertig, alles in `main` gemergt (PR #1–#21). App läuft: https://philippwagner94.github.io/DnD/
- Letzte Änderung: Bilder für alle Gegner und Szenen von Mission 1 (`bild` an der Szene, Dateien `public/karten/szene-*.webp`).
- Davor: **Skills ausgebaut** (Start-Skill + 8 je Klasse, Flächen, Zustände, Stärkungen, Gift, Aussetzen), **44 neue Gegenstände**
  mit Seltenheit und neuem Platz „Schmuck“, Mana der Barden über Charisma.
- Davor: **Mission 1 „Die stumme Glocke“** (26 Szenen, Skript `docs/MISSION-1.md`), Entscheidungen mit Spätfolgen (Merker),
  Sudeki ist jetzt das Tutorial, Neustart aller Charaktere auf Level 1, Mission neu beginnen, automatische Simulation.
- Tests: 237 Unit-Tests (`npm test`), Browser-Smoke-Test 78 Schritte (`npm run smoke`), beide grün.

## Offen / nächste Schritte
- Optional: eigenes Bild für die alte Mühle (3 Szenen nutzen bisher `szene-huegel`), Prompt in `docs/MESHY-PROMPTS.md` Abschnitt F.
- Ideen für neue Spielmodi (Mission 2): Schleichen, Belagerung, Ermittlung mit verteilten Hinweisen, Geheimauftrag.
- Mission 2: Aufhänger „sieben Glocken“, Frau in Grau (Ende von Mission 1). Die drei Enden und Merker könnten dorthin mitgenommen werden.
- Phase 8: Porträts/Icons (Meshy bzw. Higgsfield, Prompts in `docs/MESHY-PROMPTS.md`), Feinschliff, Backup-Export prüfen.
- Nach dem nächsten Spieltest prüfen: Schaden (Schnitt zählt ohne Rüstung doppelt), Labyrinth-Länge (Simulation: im Schnitt ca. 23 Züge),
  Schwierigkeit der Rätsel-Sprüche.
- Effekte „bis zur nächsten Rast“ und „bis Missionsende“ laufen nie ab (es gibt keine Rast-Aktion).
- Initiative-Override durch die Spielleitung.
- Idee: „Vorteil“ von Dietrich, Wurfhaken, Fernrohr und Verkleidung automatisch auf Proben anwenden (bisher nur Hinweistext).
- NPC-Begleiter der SL (KONZEPT Abschnitt 17; Pfad `dnd/npc/<id>.json` ist in `PFADE` schon vorgesehen), Völker später auf ca. 20 ausbauen.
- Philipp testet am Handy (bisher nur ein Gerät); seine Rückmeldungen sind die Roadmap. „Ok“/„weiter“ nach einer Meldung = mit dem nächsten Punkt weitermachen.

## Was die App ist
Private Pen-and-Paper-PWA für eine Runde (1 Spielleitung + 3–5 Spieler), jedes Handy hat die App (iPhone und Android).
Kein Server, kein Login. Abgleich über das private Repo `PhilippWagner94/Apps_privat`, Ordner `dnd/` (GitHub-API, fine-grained Token
nur für dieses Repo, Token bleibt auf dem Gerät). Optional **WLAN-Modus**: WebRTC, Spielleitung = Host, GitHub nur noch Backup.

## Repos und Arbeitsweise
- Code: `PhilippWagner94/DnD` (öffentlich), App in `app/`, Deploy: Push auf `main` → Actions (`npm ci`, test, build) → Pages.
- Daten: `PhilippWagner94/Apps_privat/dnd/` – nie Code dorthin, nie Daten ins öffentliche Repo.
- Übergreifende Lehren: `PhilippWagner94/Allgemein/app-learnings.md` (nur bei Bedarf lesen; am Ende eines Blocks fortschreiben).
- **Philipp:** Deutsch, keine unnötigen Fragen, offene Punkte selbst entscheiden und in `PROJEKT-BACKUP.md` dokumentieren,
  kleine Commits mit sprechender Nachricht. Handy zuerst (iPhone + Android): große Tippflächen, Safe-Area, Leiste unten, kein Ziehen.
- **Bilder:** Helden- und Gegnerbilder gibt es schon (`app/public/icons/`, Meshy). Neue Bilder (Karten, Porträts) erzeugt Philipp
  selbst mit Higgsfield (Ultra: kostenlos nur im Claude-Chat/Cowork, nicht in Claude Code; Credits will er nicht ausgeben) und legt
  sie unter `E:\Real Life\DnD\Karten` ab (Ordner `E:\Real Life\DnD` ist für Claude freigegeben). Sie kommen quadratisch 2048² →
  zuschneiden (Kampf 800×1000, Gebiet 1200×800), WebP nach `app/public/karten/`. Prompts: `docs/MESHY-PROMPTS.md` (C, D).
- **Ablauf pro Änderung:** Branch → umsetzen (Logik als reine Funktion in `lib/` mit Test, Oberfläche dünn) → `npm test`,
  `npm run build`, `npm run smoke` in `app/` → Version in `app/package.json` hochzählen → `PROJEKT-BACKUP.md` (Abschnitt + Verlauf),
  **diese Datei** und `START-PROMPT.md` aktualisieren → PR. **Dauerfreigabe:** PR selbst in `main` mergen, sobald alles grün ist.
- Smoke-Test nutzt das vorinstallierte Playwright (createRequire), baut mit `BASE_PATH=/` nach `dist-smoke/`.

## Technik
React 18, TypeScript strict, Vite 5, vite-plugin-pwa, Vitest, HashRouter. Speicher: `localStorage` (ein JSON).
```
app/src/
  lib/        reine Fachlogik + Tests: typen, werte (Stats/Leben/Mana/EP/Level), wuerfel, kampf, spezial (Minispiele),
              charaktere, merge, githubSync (REPO + PFADE), takt (Abfrage/Rate-Limit), lan (WebRTC), tisch, rolle, pin,
              belohnung, folgen (Konsequenzen), mission (Merker), neustart, simulation (nur Tests), verlauf, inventar, ausruestung, eigenesItem, team, hinweise, gebiet, spielstand, backup
  data/       voelker, klassen, balance (ALLE Zahlen), items, skills, gegner, bilder, folgen (Ideen bei Misserfolg), raetsel (Zeichen + Sprüche), missionen/ (sudeki.ts, glocke.ts, index.ts + Prüftest)
  store/      store (localStorage), sync (Abfrage-Schleife, Aktionen), spiel, kampf, folgen, entscheidung, wuerfe, lan
  features/   start, charakter, spieler, leitung, missionen, kampf, spezial, spiel (Sheets/Einblendungen), wuerfel, einstellungen
  components/ ui.tsx, Fehlergrenze, Figur, Portraet, PinFeld, RollenLeiste, WerteTabelle
app/public/   icons/ (Figuren, klein/*.webp vorab gecacht), karten/ (kampf-<boden>.webp, gebiet-<art>.webp)
app/scripts/  smoke.mjs, vorschaubilder.py
```

## Daten im Repo `Apps_privat/dnd/`
- `tisch.json` (nur Spielleitung schreibt: wer SL ist, Mission, `lan.hostId`), `_verbindung.json` (Sync-Test),
  `charaktere/<id>.json` (nur Besitzer-Handy schreibt), `missionen/<id>/spiel.json` (SL), `wuerfe.json`, `wuensche.json`,
  `kampf.json` (Ereignis-Log für Kampf **und** Minispiele, alle hängen an), `lan/<geraetId>.json` (WebRTC-Signal).
- **Grundregel: niemand schreibt fremde Dateien.** Was an andere geht (Belohnung durch SL ausgenommen), steht beim Absender
  (`geschenke`, `nachrichten`, `hilfen`) und das Empfänger-Handy übernimmt es. Strafen/Löschen = Belohnungs-Einträge, Besitzer rechnet nach.
- Abgleich: pro Takt **ein** bedingter Abruf (ETag) auf `dnd/`; nur bei Änderung wird gelesen. Takt 4 s im Spiel, 20 s sonst.
  Alle Tokens in Philipps Konto → 5.000 Abfragen/h für alle zusammen, sparsam bleiben.
- Jeder Datensatz: `id` (UUID), `geaendert`, `geaendertVon`, Löschen als Grabstein. Würfe nur anhängen. Neuere Fassung gewinnt,
  Listen (Belohnungen, Effekte, Erzählung …) werden vereinigt.
- `localStorage`-Schlüssel immer mit Präfix `dnd:` (z. B. `dnd:daten:v1`, `dnd:token:v1` nie im Export).

## Spielregeln (Kurzfassung, Zahlen in `data/balance.ts`)
- 8 Völker (Mensch, Elf, Zwerg, Wolfsmensch, Katzenmensch, Dämon, Untoter, Ork; je m/w), 7 Klassen (Krieger, Magier, Bogenschütze,
  Heiler, Schurke, Barde, Beschwörer). Stats: Stärke, Geschick, Intelligenz, Glauben, Charisma, Ausdauer, Wahrnehmung, Initiative.
- Grundwert 2 + Volk + Klasse, 10 freie Punkte (max. 8 auf Level 1), +3 pro Level. Leben = Klassenleben + Ausdauer×3,
  Bewegung = 3 + Ausdauer/3. EP-Kurve 100/150/200 … (Mensch +10 %). Start-Skill, ab Level 2 je Level einer dazu (8 je Klasse zur Wahl).
- Probe: W20 + Stat/2 ≥ 8/12/16/20. 20 gelingt immer, 1 nie. Vorteil/Nachteil = 2 Würfe.
- Kampf: Karte 8×10, Initiative W6 + Initiative, Zug = Bewegen + eine Aktion (Angriff/Heilen/Skill), Bestätigen per Tipp auf die Karte.
  Aktionsleiste (Philipps Wunsch): Bewegen / Angreifen (Reichweite rot) / Heilen / Skills wählen, dann Feld antippen. Gelände-Kacheln
  farbig (planken, stein, schnee, gras, sand, erde) oder Hintergrundbild. Treffer W20 + Stat/2 ≥ Verteidigung; Schaden Waffe + Stat/3 + Bonus − Rüstung (mind. 1), Schadensarten/Resistenzen. Würfeln
  pro Charakter „schnell“ oder „selbst“.
- Mana = Klassenmana (Magier 10, Heiler/Beschwörer 8, Barde 4) + 2 × höherer Wert aus Intelligenz/Glauben (Barde: Charisma); zu jedem Kampf voll.
- Skills (`data/skills.ts`): Start-Skill ab Level 1 automatisch, danach einer je Aufstieg. Arten: angriff (mit `flaeche`, `zustand`, `raub`,
  `treffer`), heilen und staerken (einer oder `alle`), passiv. Zustände stehen am Teilnehmer, zählen in eigenen Zügen, stapeln nicht; nach
  Aussetzen kurz immun. Ohne Mana (auch Skills aus Gegenständen) einmal pro Kampf. Regeln in `lib/kampf.ts`, die Simulation prüft sie mit.
- Konsequenzen: `folgen` an Probe oder Minispiel (Leben, Stat bis nach dem nächsten Kampf, Rückstand im Rennen, reine Erzählung). Das Pult
  bietet sie nach einem Misserfolg samt Ideen an; nichts passiert automatisch. SL-Leben-Änderungen immer über `lebenAendern` (Kampf beachtet).
- Labyrinth: 9×11, reihum führen (W6 + Wahrnehmung/4 Schritte), 3 Siegel öffnen die Mitte, Wächter läuft 2 Felder je Zug und trifft (W6).
- Rätsel: je Stelle zwei wahre Sprüche, verteilt auf die Figuren, dazu eine Lüge; 3 Versuche, SL kann Tipp und Zusatzversuch geben.
- Minispiele: Rennen, Labyrinth, Rätsel. Tutorial „Sudeki“ (21 Szenen), Mission 1 „Die stumme Glocke“ (26 Szenen).
- Entscheidungen: `entscheidungen` in der Szene, SL tippt die Wahl der Gruppe an → Merker im Spielstand + feste Folgen für alle. Spätere Szenen
  reagieren mit `wenn` (Text, Gegner, Leben), `leichter` (Proben) und `nur` (Wege). Gegnerzahl je Spieler: `mehrAb`, `lebenProSpieler`.
- Neustart: Belohnungs-Eintrag `neustart`; nur Einträge danach zählen (`geltendeBelohnungen` statt `c.belohnungen` benutzen!).

## Oberfläche
- Spieler-Leiste: Charakter, Team, Karte (Spielfeld), Verlauf, Mehr. SL-Leiste: Pult, Team, Karte, Verlauf, Mehr
  (Missionsauswahl, Testmodus, WLAN unter Mehr). Rollenwahl beim Start, SL mit PIN. Testmodus: SL spielt allein mit Testspielern.
- Team-Tab: Menü je Mitglied (Nachricht, Handeln, Heilen, Helfen, Ausrüstung ansehen; SL: Flüstern, Belohnen, Heilen, Bestrafen, Löschen).
- Verlauf: Erzählung und Würfe in einer Liste nach Zeit, neueste oben, Filter Alles/Erzählung/Würfe.
- Erkundung: SL vergibt frei EP, Stat-Punkte (zeitweise bis nach dem nächsten Kampf oder dauerhaft) und Gegenstände (auch eigene
  mit Platz + Wirkung). Gebietskarte ohne Raster über der Szene. Pult zeigt keinen Verlauf mehr (eigener Tab).
- Private Hinweise (Wünsche → Pult, Rest → Team) ploppen über der Leiste auf. Browser-Tests über `data-test`-Attribute.
