# DnD-App – Projekt-Backup für spätere Chats

Stand: 16.12.2026, Version 0.4.0 (Phase 4 fertig). Konzept und alle inhaltlichen Entscheidungen: `docs/KONZEPT.md`.
App: https://philippwagner94.github.io/DnD/ · Daten: `PhilippWagner94/Apps_privat`, Ordner `dnd/`.

## Stand
**Phase 1 (fertig):** Gerüst, Bilder aufgeräumt, Rollenwahl mit Rückfrage und PIN, Sync-Grundlage mit Token-Test und Sync-Test,
Missionsauswahl mit Mission 1 „Sudeki“ (Szenenbaum), leere Tabs für Phase 2, Backup, Testmodus-Gerüst.
78 Unit-Tests (`npm test`), Smoke-Test im Browser (`npm run smoke`, 13 Schritte).

**Phase 2 (fertig):** Charaktererstellung (Volk → Geschlecht → Klasse → Skillpunkte → Name), `data/voelker.ts`, `data/klassen.ts`,
`data/balance.ts`, Rechenregeln in `lib/werte.ts`, Charakterblatt, Gruppen-Tab mit Porträts und Klassenring, Sync der Charaktere
(`dnd/charaktere/<id>.json`), alter/neuer Charakter, Charakter nach Handywechsel übernehmen, Testspieler-Schnellanlage.
Datenmodell für freie Belohnungen (KONZEPT Abschnitt 25): `belohnungen`, `effekte`, `boni` am Charakter.
105 Unit-Tests, Smoke-Test 20 Schritte.

**Phase 3 (fertig):** Würfel W20/W6/W4/W8/W100 im Spielfeld-Tab (Spielleitung: Tab „Würfel“), Proben `W20 + Stat/2 ≥ Schwierigkeit`
mit Werten des Charakters, Vorteil/Nachteil, Anlass, Animation, Log, große Einblendung fremder Würfe, verdeckte Würfe der Spielleitung,
Testmodus mit „Test“-Kennzeichen und „Ergebnis festlegen“. 116 Unit-Tests, Smoke-Test 25 Schritte.

**Phase 4 (fertig):** Erkundung. Spielleitung: Tab „Pult“ mit Mission starten, aktueller Szene (Vorlesetext, Geheimes, Proben-Vorschläge,
Szenen-Belohnung), Weiter-Knöpfen zu den Folgeszenen, Erzählen an alle oder geflüstert, Aktionswünsche beantworten, Proben anfordern,
Belohnen (EP, Stat-Punkte zeitweise/dauerhaft, Gegenstände) auch aus dem Gruppen-Tab. Spieler: Spielfeld mit Szene, Erzählung,
Aktionswunsch senden (mit Antwort), angeforderte Probe würfeln, große Belohnungs-Einblendung. 139 Unit-Tests, Smoke-Test 38 Schritte.

**Als Nächstes – Phase 5:** Kampf: Kampfkarte, Zugreihenfolge (Initiative), Gegner aus der Szene, Treffer/Schaden, Leben,
Effekte „bis nach dem nächsten Kampf“ danach beenden (`effekteBeenden`).

## Aufbau
```
app/
  public/icons/          Figurenbilder (volk_m.png / volk_w.png, gegner_*.png), je ~1 MB, nicht vorab gecacht
  scripts/smoke.mjs      Browser-Test (Playwright aus der Umgebung, baut mit BASE_PATH=/ nach dist-smoke/)
  src/
    lib/                 reine Fachlogik mit Tests
      typen.ts           Datenmodelle (Charakter, Wurf, Spielstand, Geraet, Daten)
      rolle.ts           Rollen, Testmodus, wer darf wen steuern
      werte.ts           Werte, Skillpunkte, Leben/Mana/Bewegung, Level/EP, Effekte, Schnellanlage
      charaktere.ts      Charakter-Datei, Zusammenführen, eigene/fremde Charaktere
      wuerfel.ts         Würfel, Proben, Vorteil/Nachteil, Texte, sichtbare Würfe
      pin.ts             Spielleiter-PIN (SHA-256, mit Geräte-ID gesalzen)
      githubSync.ts      REPO + PFADE, Client: lesen (ETag), schreiben (sha), auflisten, aktualisieren (Konflikt → neu), Token-Test
      merge.ts           neuere Fassung gewinnt, Grabsteine, Würfe als Vereinigung
      tisch.ts           dnd/tisch.json: wer ist Spielleitung, welche Mission
      takt.ts            Abfrage-Takt und Rate-Limit-Regeln
      backup.ts          Export/Import mit Format „dnd-pwa“, Version 1
    data/                bilder.ts, voelker.ts, klassen.ts, balance.ts (alle Zahlen), missionen/ (typen.ts, sudeki.ts, index.ts mit Prüfer)
    store/               store.ts (localStorage), sync.ts (Abfrage-Schleife, Aktionen), wuerfe.ts (Würfel-Log)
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

## Entscheidungen in Phase 2
- **Grundwert 2** für jeden Stat, dazu Volk und Klasse; **10 freie Punkte**, auf Level 1 höchstens **8** pro Stat, Minimum 1.
  Pro Level 3 weitere Punkte (ohne Obergrenze). Übrige Punkte dürfen bei der Erstellung übrig bleiben und später verteilt werden.
- **Klassen-Boni:** +3 auf einen Haupt-Stat oder +2/+1 auf zwei. Klassenleben/-mana: Krieger 14/0, Magier 6/10, Bogenschütze 10/0,
  Heiler 8/8, Schurke 9/0, Barde 8/4, Beschwörer 7/8. Mana nur für Klassen mit Grundmana: Grundmana + max(Intelligenz, Glauben) × 2.
- **Leben** = Klassenleben + Ausdauer × 3, **Bewegung** = 3 + Ausdauer/3 (gerundet).
- **EP-Kurve:** EP werden aufsummiert, Aufstieg braucht 100, dann 150, 200 … (Level 2 ab 100, Level 3 ab 250, Level 4 ab 450).
  Mensch bekommt +10 % auf jede EP-Gutschrift (`epGutschrift`).
- **Charakter-Sync:** eine Datei je Charakter, geschrieben nur vom Besitzer-Gerät (`besitzer`); normale Felder: neuere Fassung gewinnt,
  `belohnungen` und `effekte` als Vereinigung pro Eintrag (damit Belohnungen der Spielleitung nicht verloren gehen). Ungesendete Änderungen
  stehen in `dnd:offen:v1` und werden beim nächsten Abgleich hochgeladen. Der Ordner wird bedingt (ETag) gelistet, nur geänderte Dateien
  werden gelesen.
- **Testcharaktere bleiben lokal** auf dem Spielleiter-Handy und gehen nicht ins Repo.
- **Handywechsel:** Unter „Charakter“ erscheinen Charaktere anderer Geräte; „Übernehmen“ setzt `besitzer` auf das neue Gerät.
- **Vorschaubilder:** `public/icons/klein/*.webp` (384 px, zusammen 280 KB) aus den Originalen, erzeugt mit `scripts/vorschaubilder.py`.
  Sie werden vorab gecacht (offline), die Originale nur in der Großansicht geladen.
- **Freie Belohnungen** (Wunsch 16.12., KONZEPT Abschnitt 25): Datenmodell und Rechenregeln sind da (Effekte zählen in die Werte, laufen
  per `effekteBeenden` ab), die Vergabe-Oberfläche für die Spielleitung kommt mit der Erkundung (Phase 4).

## Entscheidungen in Phase 3
- **Zufall** aus `crypto.getRandomValues` auf dem Gerät des Würfelnden; der Wurf steht fest, bevor die Animation (0,9 s) läuft.
- **Log je Mission** in `dnd/missionen/<id>/wuerfe.json` (Format `dnd-wuerfe`), nur anhängen; ohne gewählte Mission `dnd/missionen/frei/`.
  Eigene Würfe gehen sofort hoch, bei Netzproblemen bleiben sie in `dnd:wurf-offen:v1` und werden beim nächsten Abgleich nachgereicht.
- **Kritisch/Patzer:** natürliche 20 gelingt immer, 1 misslingt immer (auch ohne Probe wird 20/1 markiert).
- **Vorteil/Nachteil:** zwei Würfe, der bessere bzw. schlechtere zählt; beide werden angezeigt.
- **Verdeckte Würfe** (nur Spielleitung) verlassen das Gerät nicht (`dnd:verdeckt:v1`).
- **Testwürfe** sieht jeder, mit „Test“ gekennzeichnet (KONZEPT Abschnitt 24). „Ergebnis festlegen“ gibt es nur im Testmodus und wird
  im Log als „festgelegt“ markiert.
- **Einblendung:** neue Würfe anderer Geräte 4,5 s groß (Tippen schließt, kurze Vibration auf Android). Beim ersten Laden eines Logs
  wird nichts eingeblendet, damit alte Würfe nicht aufpoppen.
- **Abfrage:** Das Würfel-Log wird bei jedem Takt mitgelesen (bedingt mit ETag, kostet bei unverändertem Log kein Kontingent).

## Entscheidungen in Phase 4
- **Dateien:** `dnd/missionen/<id>/spiel.json` (Format `dnd-spiel`, schreibt nur die Spielleitung) und `dnd/missionen/<id>/wuensche.json`
  (Format `dnd-wuensche`, alle hängen nur an). Beides wird bei jedem Takt bedingt mit ETag gelesen. Lokale Änderungen wirken sofort und
  gehen 0,3 s später hoch; ohne Netz bleiben sie in `dnd:spiel-offen:v1`.
- **Zusammenführen Spielstand:** neuere Fassung gewinnt für Szene/Verlauf, Erzählung, Proben-Anfragen und erledigte Wünsche werden vereinigt.
- **Szene freigeben** schließt offene Proben der alten Szene. Zurückspringen über „Andere Szene freigeben“ ist erlaubt.
- **Flüstern:** Erzähltext mit Empfängern sehen nur diese Figuren (und die Spielleitung). Hinweis: Die Datei im Repo ist für alle mit
  Token lesbar, „geflüstert“ ist also eine Anzeige-Regel, kein Geheimnis.
- **Proben-Anfrage:** Spieler würfeln mit ihrem Handy, der Wurf trägt `anfrageId`; das Pult zeigt die Ergebnisse. Die Anfrage verschwindet
  beim Spieler, sobald er gewürfelt hat.
- **Belohnungen** werden nur als Eintrag an den Charakter gehängt; EP, Level, Boni, zeitweise Effekte und Inventar werden daraus
  berechnet (`gesamtEp`, `stufe`, `aktiveEffekte`, `inventarListe`). Fremde Charaktere schreibt die Spielleitung direkt in deren
  Datei (lesen → anhängen → schreiben mit sha); da Belohnungen beim Zusammenführen vereinigt werden, geht nichts verloren, auch wenn der
  Spieler gleichzeitig ändert. Testcharaktere bleiben lokal. Jede Belohnung erscheint zusätzlich öffentlich in der Erzählung.
- **EP-Bonus Mensch (+10 %)** wird bei Belohnungen automatisch angerechnet.
- **Belohnungs-Einblendung:** pro Gerät gemerkt (`dnd:belohnung-gesehen:v1`); beim ersten Start gilt alles Vorhandene als gesehen.
- Der Tab der Spielleitung heißt jetzt **„Pult“**; Spieltisch und Testmodus stehen unten im Pult.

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
- **0.2.0 (16.12.2026)** Phase 2: Charaktere.
- **0.3.0 (16.12.2026)** Phase 3: Würfel.
- **0.4.0 (16.12.2026)** Phase 4: Erkundung und freie Belohnungen.
