# DnD-App – Projekt-Backup für spätere Chats

Stand: 16.12.2026, Version 0.1.0 (Phase 1 fertig). Konzept und alle inhaltlichen Entscheidungen: `docs/KONZEPT.md`.
App: https://philippwagner94.github.io/DnD/ · Daten: `PhilippWagner94/Apps_privat`, Ordner `dnd/`.

## Stand
**Phase 1 (fertig):** Gerüst, Bilder aufgeräumt, Rollenwahl mit Rückfrage und PIN, Sync-Grundlage mit Token-Test und Sync-Test,
Missionsauswahl mit Mission 1 „Sudeki“ (Szenenbaum), leere Tabs für Phase 2, Backup, Testmodus-Gerüst.
78 Unit-Tests (`npm test`), Smoke-Test im Browser (`npm run smoke`, 13 Schritte).

**Als Nächstes – Phase 2:** Charaktererstellung (Volk → Geschlecht → Klasse → Skillpunkte → Name), `data/voelker.ts` mit Boni,
`data/klassen.ts`, `data/balance.ts`, Charakter-Tab, Gruppen-Tab mit Porträts, Sync der Charaktere (`dnd/charaktere/<id>.json`),
„alter/neuer Charakter“ bei Missionsstart, Testspieler-Schnellanlage.

## Aufbau
```
app/
  public/icons/          Figurenbilder (volk_m.png / volk_w.png, gegner_*.png), je ~1 MB, nicht vorab gecacht
  scripts/smoke.mjs      Browser-Test (Playwright aus der Umgebung, baut mit BASE_PATH=/ nach dist-smoke/)
  src/
    lib/                 reine Fachlogik mit Tests
      typen.ts           Datenmodelle (Charakter, Wurf, Spielstand, Geraet, Daten)
      rolle.ts           Rollen, Testmodus, wer darf wen steuern
      pin.ts             Spielleiter-PIN (SHA-256, mit Geräte-ID gesalzen)
      githubSync.ts      REPO + PFADE, Client: lesen (ETag), schreiben (sha), auflisten, aktualisieren (Konflikt → neu), Token-Test
      merge.ts           neuere Fassung gewinnt, Grabsteine, Würfe als Vereinigung
      tisch.ts           dnd/tisch.json: wer ist Spielleitung, welche Mission
      takt.ts            Abfrage-Takt und Rate-Limit-Regeln
      backup.ts          Export/Import mit Format „dnd-pwa“, Version 1
    data/                bilder.ts, voelker.ts, missionen/ (typen.ts, sudeki.ts, index.ts mit Prüfer)
    store/               store.ts (localStorage), sync.ts (Abfrage-Schleife, Aktionen)
    features/            start/, missionen/, spieler/, leitung/, einstellungen/
    components/          ui.tsx, Fehlergrenze.tsx (aus Weltreise), RollenLeiste, Figur, PinFeld
```

## Entscheidungen in Phase 1 (wo das Konzept offen war)
- **`dnd/tisch.json`** zusätzlich zu den Dateien aus Abschnitt 21: enthält Spielleitung (Geräte-ID, Name, seit) und die gewählte Mission.
  Schreibt nur die eingetragene Spielleitung; Spieler lesen nur. So sehen Spieler „Warte auf Spielleitung“ bzw. die Mission, und die
  Rollenwahl zeigt „Schon vergeben an …“.
- **Spielleitung übernehmen** ist nicht gesperrt, sondern nach Hinweis erlaubt (Rückfrage nennt die vorhandene Spielleitung, PIN nötig).
  Grund: Handywechsel oder kaputtes Handy dürfen das Spiel nicht blockieren. Beim „Rolle wechseln“ gibt die Spielleitung den Platz frei.
- **PIN** wird beim ersten Wählen von „Spielleitung“ festgelegt (4–8 Ziffern), nur als Hash gespeichert und bei jedem App-Start als
  Spielleitung abgefragt. Kein echter Schutz, nur gegen versehentliches Landen. PIN vergessen: Rolle „Spieler“ wählen, Backup speichern,
  Website-Daten löschen, Backup laden (PIN ist nicht im Backup).
- **Abfrage-Takt:** im Spiel (Mission gewählt) 4 s, sonst 20 s, im Hintergrund pausiert. Gelesen wird mit `If-None-Match` (ETag):
  unveränderte Dateien antworten mit 304 und zählen bei GitHub nicht gegen das Limit. Unter 500 Restanfragen langsamer, unter 50 Pause bis
  zum Zurücksetzen, Hinweis in den Einstellungen. Ein Limit-Fehler (403/429) pausiert bis zur gemeldeten Zeit.
- **Sync-Test** schreibt `dnd/_verbindung.json` mit einem Eintrag pro Gerät (Name, Rolle, Zeit); mehrere Geräte überschreiben sich nicht.
- **Commit-Nachrichten** im Daten-Repo: `DnD: <Name> – <Aktion>`.
- **Frostdolch-Probe** neu skaliert: alte Rechnung „Intelligenz 21+“ (W20 + voller Stat) → „Intelligenz, schwer (16)“ nach W20 + Stat/2.
  Alle Proben in Sudeki nutzen nur 8/12/16/20 (leicht/mittel/schwer/extrem), ein Test prüft das.
- **Sudeki-Story** ausgebaut: Schiff „Morgenwind“, Kapitänin Hjalmara, Prinz Aniq vom Volk der Sudeki, Ausgang über den Frostdolch als
  Brücke zu Mission 2. 21 Szenen, Verzweigungen am Eisberg (3) und im Tal (2), beide Wege führen zur Lawine.
- **Testmodus:** Einschalten legt „Testspieler 1–3“ lokal an (`istTest: true`, `gesteuertVon: 'spielleitung'`). Die Leiste „Du spielst als“
  erscheint nur bei aktivem Testmodus. Spieler-Geräte können ihn nicht einschalten. „Testdaten löschen“ entfernt alle Testcharaktere
  und schaltet den Testmodus aus. Echte Spieler übernehmen ist in `rolle.ts` erlaubt (nur im Testmodus), in der Oberfläche ab Phase 2.
- **Bilder** werden nicht vorab in den Offline-Cache geladen (zusammen ~19 MB), sondern beim ersten Anzeigen (CacheFirst).
- **Navigation:** Spielleitung: Missionen, Leitung, Gruppe, Mehr. Spieler (und Spielleitung als Testspieler): Missionen, Charakter,
  Gruppe, Spielfeld, Mehr.

## Konventionen
- Deutsch in Oberfläche, Code-Bezeichnern und Kommentaren. Reine Funktionen in `lib/` mit Test, Oberfläche dünn, Hooks vor frühem `return`.
- `localStorage`-Schlüssel mit Präfix `dnd:` (alle Apps teilen sich philippwagner94.github.io): `dnd:daten:v1`, `dnd:geraet:v1`,
  `dnd:token:v1` (nie im Export), `dnd:syncinfo:v1`.
- Jeder synchronisierte Datensatz hat `id` (UUID), `geaendert`, `geaendertVon`, Löschen als Grabstein `geloescht: true`.
- Würfe werden nie geändert, nur angehängt (`wuerfeZusammenfuehren`).
- Neue Missionen: Datei in `src/data/missionen/`, in `index.ts` eintragen; `missionen.test.ts` prüft den Szenenbaum automatisch.
- Browser-Tests über `data-test`-Attribute, nicht über Klassennamen.
- Deploy: Push auf `main` → Actions (`npm ci`, `npm test`, `npm run build`) → Pages.

## Verlauf
- **0.1.0 (16.12.2026)** Phase 1.
