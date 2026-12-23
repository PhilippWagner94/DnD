# DnD-App – Projekt-Backup für spätere Chats

Stand: 23.12.2026, Version 0.15.1 (Phase 7 fertig, Mission 1 gebaut, Skills ausgebaut). Konzept und alle inhaltlichen Entscheidungen: `docs/KONZEPT.md`.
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

**Phase 5 (fertig):** Kampf. Spielleitung startet den Kampf aus einer Szene mit Gegnern (Pult). Karte 8 × 10 mit Fels, Kisten,
Wasser und bei Eis-/Schneeszenen Schneefeldern; Spieler unten, Gegner oben; Reihenfolge per Initiative-Wurf (W6 + Initiative).
Wer dran ist, sieht „Du bist dran“, grüne Felder für die Bewegung, Ziele in Reichweite rot umrandet, Angreifen mit Trefferchance,
Heiler können heilen. Spielleitung steuert Gegner (und im Testmodus die Testspieler), passt Leben an, überspringt Züge und beendet
den Kampf (Sieg mit EP, Flucht, Niederlage). 150 Unit-Tests, Smoke-Test 44 Schritte.

**Phase 6 (fertig):** Waffen, Schilde, Rüstung (Kopf/Brust/Beine) und Sonstiges in `data/items.ts`, Startausrüstung je Klasse,
Ausrüstung anlegen im Charakterblatt, Inventar (Start + Belohnungen), 4 Skills je Klasse (`data/skills.ts`, ab Level 2/2/3/4),
Skill-Wahl beim Aufstieg mit großer Level-Einblendung, Schadensarten und Resistenzen/Schwächen, Skills im Kampf mit Mana,
Nachladen bei Armbrust/Pistole, Gegenstand-Vorschläge im Belohnen-Fenster. Unit-Tests grün, Smoke-Test 54 Schritte.

**Phase 7 (fertig):** Spezialfelder als Minispiele: Rennen (W20 + Stat/2, einmal Boost, Verfolger), Labyrinth (Nebel, Sackgassen,
Markierungen), Rätsel (Zeichenschloss, jeder kennt einen Teil). Start aus der Szene im Pult oder frei („Minispiel starten …“).
In Sudeki: Schwimmrennen, Tor des Labyrinths (Rätsel), Eislabyrinth. 173 Unit-Tests, Smoke-Test 57 Schritte.

**Als Nächstes – Phase 8:** Icons/Porträts mit Meshy, Feinschliff, Backup-Export; offen: Initiative von der Spielleitung überschreiben.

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

## Entscheidungen in Phase 5
- **Kampf als Ereignis-Log** `dnd/missionen/<id>/kampf.json` (Format `dnd-kampf`): Start, Bewegen, Angriff, Heilen, Leben, Zugende,
  Ende. Alle Handys hängen nur an, der Stand wird mit `kampfAuswerten` berechnet; ungültige Ereignisse (nicht am Zug, zu weit, zweite
  Aktion) werden übergangen. Ein neuer Start ersetzt den alten Kampf. Offene Züge ohne Netz: `dnd:kampf-offen:v1`.
- **Wer steuert wen:** Spielerfigur = das Handy, das sie spielt; Gegner = Spielleitung; Testspieler = Spielleitung (in der Rolle
  Spielleitung) oder über den Umschalter.
- **Zug:** Bewegung bis zum Bewegungswert (8 Richtungen, Schnee kostet 2, Fels/Kisten/Wasser/Figuren blockieren, darf aufgeteilt
  werden) plus eine Aktion (Angriff oder Heilen), dann „Zug beenden“. Wer am Boden liegt, wird übersprungen.
- **Angriff:** W20 + Stat/2 ≥ Verteidigung (Spieler: 8 + Geschick/2, Gegner: fester Wert), 20 trifft immer und doppelt, 1 nie.
  Schaden = Waffenwürfel + Stat/3 − Rüstung, mind. 1. Grundangriff je Klasse in `data/klassen.ts` (bis Waffen in Phase 6 kommen),
  Gegnerwerte in `data/gegner.ts`. Beide Würfe gehen ins Würfel-Log und werden bei allen eingeblendet.
- **Heilen** (nur Heiler): W6 + Glauben/3 auf sich oder ein Nachbarfeld, hebt auch am Boden Liegende auf.
- **Sieg-EP:** Jede Spielerfigur bekommt die Summe der EP aller besiegten Gegner (Gruppen-EP) als Belohnung.
- **Nach dem Kampf** übernimmt jedes Handy für seine eigenen Charaktere (auch Testspieler) das Leben aus dem Kampf (am Boden → 1) und
  beendet Effekte „bis nach dem nächsten Kampf“. Kämpfe, die schon über 6 Stunden vorbei sind, werden nicht nachträglich angewendet.
- Der Spielleitungs-Tab „Würfel“ heißt jetzt „Spielfeld“ (Kampfkarte + Würfel). In der Leiste zeigt ⚔️ einen laufenden Kampf, ❗ den eigenen Zug.

## Sparsamer Abgleich (0.5.1)
- Alle Tokens liegen in Philipps Konto, das GitHub-Limit (5.000 Abfragen/Stunde) gilt für alle zusammen.
- Pro Takt gibt es nur noch **einen** bedingten Abruf: die Liste des Ordners `dnd/` mit ETag. Unverändert → 304, kostet nichts,
  und sonst wird nichts gelesen. Hat sich etwas geändert, zeigt der sha von `tisch.json`, `missionen/` bzw. `charaktere/`, was
  gelesen werden muss (auch diese Lesezugriffe sind bedingt). Gelernt wird der neue Stand erst nach erfolgreichem Lesen.
- Kosten entstehen also nur bei Änderungen: pro Änderung und Handy etwa 2 Abrufe (Ordner + Datei), pro eigenem Schreiben etwa 2–3.

## WLAN-Modus und Kampf-Bedienung (0.6.0, Wunsch Philipp 16.12.)
- **Kampf-Aktionsleiste:** Wer dran ist, wählt Bewegen, Angreifen (Reichweite wird rot getönt, Ziele pulsieren, Trefferchance im Hinweis),
  Heilen (Heiler) oder Skills (seit 0.7.0) und bestätigt per Tipp auf die Karte. Jeder Zug beginnt mit „Bewegen“.
- **WLAN-Modus:** Die Spielleitung schaltet ihn im Pult ein (`tisch.lan.hostId`). Spieler-Handys bauen per WebRTC (DataChannel)
  eine direkte Verbindung zum Host auf. Angebot und Antwort laufen einmalig über `dnd/lan/<geraetId>.json` (kein QR-Code nötig).
- **Host entscheidet:** Spieler schicken Würfe, Wünsche, Kampfzüge und Charakter-Änderungen an den Host; der Host übernimmt sie,
  bestätigt (danach lädt der Spieler sie nicht mehr selbst hoch) und verteilt alles an alle. Listen werden vereinigt, nichts überschrieben.
- **GitHub als Backup:** Verbundene Spieler fragen GitHub gar nicht mehr ab. Der Host liest weiter (bedingt, für Spieler ohne WLAN)
  und schreibt höchstens jede Minute. Reißt die Verbindung ab (15 s ohne Lebenszeichen oder Kanal zu), fällt der Spieler automatisch
  auf GitHub zurück und versucht es nach 20 s erneut.
- Der Host hält den Bildschirm wach (Wake Lock, wo erlaubt). Gäste-WLANs mit Geräte-Trennung verhindern die Verbindung, dann läuft
  alles wie bisher über GitHub. STUN: stun.l.google.com (nur für die Verbindungssuche, keine Spieldaten).

## Entscheidungen in Phase 6
- **Level:** ergibt sich weiter aus den EP. Pro Level ab 2 ist ein Skill frei (`skillsOffen = Level − 1 − gelernte`); die Wahl ist
  endgültig (kein Umlernen), die Einblendung „Level X!“ erscheint einmal je Gerät (`dnd:level-gesehen:v1`).
- **Ausrüstung:** `charakter.ausruestung` speichert nur die Wahl je Platz (`''` = bewusst leer); ohne Wahl gilt die Startausrüstung.
  Anlegbar ist nur, was im Inventar liegt und die Klasse tragen darf. Zweihandwaffe nimmt das Schild ab. Zwerg: Rüstung +1.
- **Schaden:** Würfel + Stat/3 + Waffenbonus − Rüstung (mind. 1). Schlag ignoriert Rüstung, Schnitt doppelt gegen Rüstung 0,
  Schwäche ×2, Resistenz ½ (mind. 1), kritisch ×2. Beispiel: Yeti schwach gegen Feuer, resistent gegen Wasser.
- **Skills im Kampf:** Aktionsleiste „✨ Skills“ → Skill wählen → Ziel antippen. Skills mit Mana kosten Mana (Anzeige 🔷 im Kopf),
  Skills ohne Mana gehen einmal pro Kampf. Passive Skills wirken immer (Werte, Rüstung, Bewegung, Leben).
- **Nachladen:** Armbrust und Pistole schießen nur jede zweite Runde; Skills gehen trotzdem.
- **Belohnen:** Gegenstände weiter als Freitext (für Erfundenes), dazu Vorschläge aus der Item-Liste; erkannte Namen werden anlegbar.

## Wünsche Philipp 16.12. nachmittags (0.9.0)
- **Spielfeld aufgeräumt:** oben immer, was läuft (Kampfkarte, Minispiel oder Szene mit den letzten 3 Sätzen der Erzählung und der
  Antwort auf den eigenen Wunsch), darunter nur „🎲 Würfel“ und „✋ Aktion“ als Fenster. Proben-Optionen eingeklappt.
  Ganze Erzählung und alle Würfe im neuen Tab **Verlauf**.
- **Leiste:** Spieler: Charakter, Team, Karte, Verlauf, Mehr (kein Missionen-Tab, „/“ führt zur Karte; die gewählte Mission steht
  auf der Karte). Spielleitung: Missionen, Pult, Karte, Team, Mehr (Verlauf über den Link auf der Karte).
- **Würfeln im Kampf** pro Charakter (`wuerfeln`): schnell (Standard, automatisch) oder selbst würfeln im Würfelfenster
  (erst W20, bei Treffer Schaden). Nach dem ersten Wurf lässt sich das Fenster nicht abbrechen. Gegner würfeln immer schnell.
  Idee für später: Skills/Gegenstände, die Würfe verbessern (z. B. Vorteil).
- **Eigene Gegenstände beim Belohnen:** Ist der Name kein bekannter Gegenstand, wählt die Spielleitung Platz (Verbrauch, Waffe,
  Schild, Kopf, Brust, Beine) und Wirkung: Stat-Bonus solange angelegt, Element bzw. Resistenz („Aura“), Skill solange angelegt;
  Verbrauch: Leben und/oder Stat bis nach dem nächsten Kampf. Der Gegenstand steht komplett in der Belohnung (`item`),
  jede Klasse darf ihn tragen. Mana-Skills brauchen Mana (nur Magier/Heiler/Barde/Beschwörer haben welches).
- **Handel:** Im Inventar „Geben“ an einen Mitspieler. Der Geber vermerkt `abgegeben` (Stück-Schlüssel) und `geschenke` am eigenen
  Charakter; das Handy des Empfängers übernimmt Geschenke als Belohnung (gleiche ID, nie doppelt). Niemand schreibt fremde Dateien,
  das klappt über GitHub und WLAN. Tauschen = beide geben. **Benutzen** für Verbrauchsgegenstände (Heiltrank +8 Leben).
- Smoke-Test sichert bei Fehlern Bildschirmfotos (`scripts/screenshots/fehler-*.png`); zwei seltene Zeitfehler beobachtet
  (Belohnung im Verlauf, Gegnerzug), drei Läufe danach grün.

## Wünsche Philipp 16.12. abends (0.10.0)
- **Leiste Spielleitung:** Pult, Team, Karte, Verlauf, Mehr. Missionsauswahl (`/missionen`), Testmodus und WLAN stehen unter
  „Mehr“ (Abschnitt Spieltisch). „/“ führt die Spielleitung zum Pult, solange keine Mission gewählt ist zur Missionsauswahl.
  Das Pult zeigt nur die letzten 5 Einträge, alles Weitere im Tab Verlauf (mit Empfängern beim Flüstern).
- **Hinweise:** Was nur zwischen Spielleitung und einem Spieler läuft (Aktionswünsche, Geflüstertes, Antworten, Proben-Anfragen),
  ploppt als Einblendung über der Leiste auf (8 s, „Ansehen“ springt hin). Spielleitung: Wünsche → Pult (Zahl am Pult-Knopf),
  der Rest → Team. Im Team-Tab je Mitglied „Unter vier Augen“. Gesehenes merkt sich das Handy (`dnd:hinweis-gesehen:v1`).
- **Gebietskarte** (`lib/gebiet.ts`, `GebietsKarte.tsx`): grobe Karte ohne Raster über der Szene. Art je Szene (`gebiet`) oder aus
  dem Text geraten; gezeichnet als SVG, immer gleich pro Mission+Szene. Liegt ein Bild `public/karten/gebiet-<mission>-<szene>.webp`
  oder `gebiet-<art>.webp` vor, wird es stattdessen gezeigt.
- **Kampfkarten-Hintergrund:** Liegt `public/karten/kampf-<boden>.webp` vor (boden wie in der Karte, planken, stein, schnee, gras, sand,
  erde), liegt das Bild unter dem Raster und die Kacheln werden durchsichtig. Ohne Bild bleiben die farbigen Kacheln.
  Prompts für Meshy (Bild-Generator): `docs/MESHY-PROMPTS.md` Abschnitte C und D. Bilder erzeugt Philipp; ich committe sie. Seit 16.12. abends liegen alle 6 Kampf- und 8 Gebietskarten vor (Higgsfield, quadratisch geliefert, auf 800 × 1000 bzw. 1200 × 800 zugeschnitten, WebP, zusammen ca. 3 MB, offline im Cache).

## Wünsche Philipp 17.12. morgens (0.11.0)
- **Team-Tab mit Menü:** Tipp auf ein Mitglied öffnet ein Menü. Spieler: ✉️ private Nachricht (Chat), 🤝 Handeln (Gegenstand
  geben, Tauschen = beide geben), ✚ Heilen (nur Heiler, W6 + Glauben/3, einmal pro Szene, auch sich selbst). Eigene Karte: Link
  zum Charakter. Die **Spielleitung steht als eigene Karte** oben: Aktionswunsch oder neue Art „✉️ Nachricht / Frage“ an die SL
  (geht über die Aktionswünsche, also nur während einer Mission) und der Verlauf „unter vier Augen“.
- **Spielleitung im Team:** 🤫 Flüstern, 🎁 Belohnen, ⚖️ Bestrafen (EP abziehen, 1 Level abziehen, auf Level 1 zurücksetzen,
  Leben abziehen, Stat dauerhaft −1), 🗑️ Löschen mit Sicherheitsabfrage. Strafen stehen nur beim Spieler im Verlauf (geflüstert).
- **Technik (niemand schreibt fremde Dateien):** Nachrichten stehen beim Absender (`nachrichten`), Heilungen als `geschenke` mit
  `leben`. Strafen/Löschen sind Belohnungs-Einträge (`ep` negativ, neue Arten `leben` und `loeschung`). Level abziehen = EP so weit
  abziehen, dass man am Anfang des Ziel-Levels steht. Das Handy des Besitzers rechnet nach: Leben anrechnen (`lebenAngerechnet`),
  zu viele Skills/Skillpunkte kappen (neueste Skills zuerst, Punkte vom höchsten Stat), gelöscht übernehmen. Gelöschte sind sofort
  bei allen ausgeblendet. Nachrichten von Mitspielern ploppen als Hinweis auf; im Team zeigt ein ✉️-Chip die Anzahl.
- **0.11.1:** 🙌 **Helfen** (einmal pro Szene, `hilfen` am Helfer): der andere hat Vorteil auf seine nächste Probe (hebt sich mit
  Nachteil auf), steht im Anlass „(Hilfe von …)“ und wird mit `hilfeGenutzt` verbraucht; ploppt beim anderen auf.
  👁️ **Ausrüstung ansehen** (Spieler und SL): angelegte Teile, Rüstung, Level, Skills – keine Werte.
- **Pult ohne Verlauf:** nur noch der Link zum Verlauf-Tab. Der Verlauf-Tab zeigt der Spielleitung ohnehin alles, inklusive
  Geflüstertem mit Empfänger; Spieler sehen dort nur, was für sie bestimmt ist.

## Spieltest-Feedback Philipp 22.12. (0.12.0)
- **SL heilt:** Team-Menü → Heilen (+1/3/5/10 oder voll, eine Figur oder ganze Gruppe, Grund). `store/folgen.ts: lebenAendern` schreibt im
  laufenden Kampf ein `leben`-Ereignis, sonst eine Leben-Belohnung; vorher hätte das Kampfende den Wert überschrieben (auch bei Strafen).
- **Mana:** Formel unverändert, jetzt mit eigenem Rechenweg auf dem Charakterblatt. Die Wertetabelle zeigt nun auch Boni aus Gegenständen
  und passiven Skills (vorher unsichtbar).
- **Gegenstände:** „gehen nicht mehr zu verteilen, alle fest“ als Fehlermeldung verstanden: Bei bekannten Namen (Vorschläge) fehlte der Editor.
  Jetzt „Werte und Effekte anpassen“ mit den festen Werten als Start, mehrere Stat-Boni (auch negativ), Schadensbonus. Die Vorlage behält
  Zweihand, Nachladen, Bewegungsabzug und die Klassenregel; frei erfundene Gegenstände darf weiter jede Klasse tragen.
- **Verlauf:** `lib/verlauf.ts` mischt Erzählung und Würfe nach Zeit, neueste oben, mit Datum und Filter. Zwei Würfe im selben Moment bekommen
  aufsteigende Zeiten, sonst stand der Schaden manchmal vor dem Trefferwurf.
- **Schaden:** geprüft, der Schaden kam immer vom Waffenwürfel. Hohe Zahlen entstehen durch Stat-Bonus und Verdopplungen (Schnitt ohne Rüstung,
  Schwäche, kritisch). Neu: Karte „Letzter Angriff“ mit beiden Würfen und Rechenweg, auch im Kampfverlauf und Würfelfenster. Zahlen unverändert.
- **Konsequenzen:** `Folge` an Proben (`folgen`) und Minispielen. Nach einem Misserfolg zeigt das Pult „Angekündigt“ und Ideen passend zum Wert
  (`data/folgen.ts`); ein Tipp wendet an und erzählt. Angekündigte bleiben auch nach dem Szenenwechsel offen (`folgenErledigt` im Spielstand).
  Rückstand liegt im Spielstand und wird beim nächsten Rennen verbraucht. „Gescheitert“ bei Minispielen fragt, wen es trifft und was passiert.
  „Erschöpfung“ = Ausdauer −1 bis nach dem nächsten Kampf (kein eigener Wert).
- **Labyrinth:** 9×11 mit Schleifen, reihum führen (`spLos`, `spWeiter`), 3 Siegel in Sackgassen, Richtungsanzeige, Sicht 3 Felder im geraden Gang,
  Sackgasse beendet den Zug. Wächter schläft anfangs, läuft dann 2 Felder je Zug, trifft die führende Figur (W6 aus dem Seed, damit alle Handys
  gleich rechnen) und zieht sich zurück. Die SL kann Züge überspringen. Simulation: im Schnitt ca. 23 Züge, ca. 4–7 Schaden für die Gruppe.
- **Rätsel:** 12 Zeichen mit 13 Eigenschaften (`data/raetsel.ts`). Je Stelle zwei Sprüche, die nur zusammen eindeutig sind, dazu eine Lüge, die zu
  keinem der beiden passt – per Test für alle Spielerzahlen eindeutig lösbar. SL sieht die Auflösung, kann Tipp (`spTipp`) und Versuch (`spVersuch`) geben.
- Schon laufende Labyrinthe und Rätsel aus älteren Versionen funktionieren weiter nach alten Regeln.

## Mission 1 „Die stumme Glocke“ (0.13.0, Wunsch Philipp 22.12.)
- **Tutorial:** Sudeki hat `tutorial: true` und Nummer 0, bleibt spielbar. Mission 1 hat keine Verbindung zu Sudeki.
- **Neustart:** Beim Start von Mission 1 ist „Alle Charaktere beginnen bei Level 1“ vorausgewählt. Die SL hängt je Figur einen Eintrag `neustart`
  an; weil Belohnungen beim Abgleich vereinigt werden, wird nichts gelöscht, sondern alles Ältere zählt nicht mehr (`lib/neustart.ts`). Das
  Besitzer-Handy räumt Skills, Ausrüstung, Leben und Effekte auf, überzählige Punkte werden gekürzt. Auf Level 1 lassen sich Punkte jetzt
  immer umverteilen („Punkte ändern“). Im Testmodus trifft es nur Testspieler.
- **Mission neu beginnen** (Pult): neuer Durchgang mit `start`-Zeit; beim Abgleich gilt der spätere Durchgang ganz, der Verlauf zeigt nur ihn.
- **Entscheidungen:** Merker statt freier Notizen, damit die App die Folgen selbst rechnet. Einmal gewählt ist fest (sonst doppelte Belohnung).
  Spieler sehen Frage und Möglichkeiten, die Folgen (🔒) nur die SL. Der Prüftest findet doppelte oder nie gesetzte Merker.
- **Kämpfe:** 6 gebaut, 3–4 je Durchgang („ca. 3–5“). Gegnerzahl wächst mit der Spielerzahl.
- **Simulation** (`lib/simulation.ts`): spielt Kämpfe und ganze Missionen; das erzeugte Ereignis-Log wird mit den echten Kampfregeln verglichen.
  Damit abgestimmt: Endgegner brauchen ca. 7 Runden (erste Fassung war mit fast 100 % Siegen zu leicht, die zweite mit 11 Runden zu zäh).
- **Fehler behoben:** Schneefelder tauchten auch bei Wörtern wie „Reise“ oder „Kreis“ auf; jetzt gilt die feste Bodenart der Szene.

## Skills und Gegenstände (0.14.0, Wunsch Philipp 22.12.)
- **Start-Skill** je Klasse ab Level 1, zählt nicht als gewählter Skill. Grund: Bis zum ersten Aufstieg gab es nur den Grundangriff.
- **8 Skills zur Wahl** je Klasse (Level 2/2/2/3/3/4/4/6, Krieger 5 statt 4). Alle alten IDs gibt es noch, bestehende Figuren behalten ihre
  Skills; einige Werte sind anders (Feuerball und Wirbelklinge treffen jetzt Nachbarn, kosten bzw. reichen aber anders).
- **Ein Wurf für alles:** Flächenangriffe würfeln einmal gegen das Hauptziel, Nachbarn bekommen den halben Schaden (eigene Rüstung). Weniger Tippen.
- **Aussetzen** wirkt genau einen Zug, danach ist das Ziel kurz immun – sonst könnte die Gruppe einen Endgegner dauerhaft festhalten.
- **Zustände** rechnet jedes Handy aus dem Ereignis-Log; Stärken ist ein eigenes Ereignis (`staerken`). Alle Handys brauchen Version 0.14.0.
- **Barde:** Mana jetzt über Charisma (vorher reichte es kaum für zwei Lieder), trägt anfangs die Laute statt des Dolchs.
- **Gegenstände:** 44 neue, gewöhnlich/selten/legendär, Platz Schmuck (jede Klasse), Auswahl nach Gruppen beim Belohnen. Mana-Skills aus
  Gegenständen gehen für Klassen ohne Mana einmal pro Kampf.
- **Balance:** Klassen in gleicher Gruppe verglichen (Runden bis zum Sieg, Restleben), Barde war deutlich schwächer und wurde angehoben.
  Endgegner von Mission 1 haben dafür etwas mehr Leben.

## Bilder für Mission 1 (0.15.0)
- Fünf Gegnerbilder von Philipp (Meshy) ersetzen die Symbole. `ohneBild` bleibt als Platzhalter für künftige Gegner.
- Runde Figuren: `ausschnitt` am Gegner (Mitte und Zoom), wenn der Kopf nicht oben in der Mitte sitzt.
- Neun Szenenbilder, aus den quadratischen Meshy-Bildern auf quer zugeschnitten (Ränder weg). Grund: Das allgemeine Höhlenbild ist eine Eishöhle
  und passte nicht unter den Wald. Mehrere Szenen teilen sich ein Bild. Vier Bilder waren reine Landschaften ohne Szene; zwei davon passen als
  Hohlweg und „Freier Wald“, der Rest bleibt ungenutzt.

## Entscheidungen in Phase 7
- **Gemeinsames Log:** Minispiel-Ereignisse (`spStart`, `spRennen`, `spVerfolger`, `spSchritt`, `spHinweis`, `spEingabe`, `spEnde`)
  liegen in `kampf.json` mit eigener ID. So funktionieren Abgleich, WLAN und Offline-Warteschlange ohne neue Datei. Stand: `lib/spezial.ts`.
- **Werte beim Start festgeschrieben:** Stat-Werte der Figuren, Labyrinth-Seed und Rätsel-Lösung stehen im Start-Ereignis.
- **Rennen:** Jede Figur würfelt einmal pro Runde (Spieler am eigenen Handy, Testspieler die Spielleitung). Die Spielleitung beendet die
  Runde und würfelt für die Verfolger (W20 + Bonus); wer nicht vor ihnen liegt, bekommt den Schadenswurf. Schaden wird beim Ende auf das
  Leben der eigenen Figuren übertragen (mind. 1 Leben).
- **Labyrinth:** perfektes Labyrinth (genau ein Weg), Start unten Mitte, Ziel = am weitesten entfernte Zelle. Die Gruppe zieht gemeinsam,
  jeder darf tippen. Sackgassen werden gezählt (Erschöpfung entscheidet die Spielleitung). Markierungen zeigen den Weg auf sichtbaren Feldern.
  Die Spielleitung sieht alles abgedunkelt.
- **Rätsel:** Code aus 3–4 Zeichen (je nach Spielerzahl), jede Figur sieht ihre Stelle(n) nur am eigenen Handy, 3 Versuche,
  Rückmeldung „x an der richtigen Stelle“. Danach entscheidet die Spielleitung.
- **Ende und Belohnung:** Spielleitung beendet (Geschafft/Gescheitert/Abbrechen), Text in die Erzählung; EP wie gewohnt über Belohnen.

## Gelände-Kacheln (0.7.1, Wunsch Philipp)
- Karte hat `boden` (planken, stein, schnee, gras, sand, erde), nur fürs Aussehen. Szene kann `boden` fest vorgeben, sonst wird er
  aus Titel und Vorlesetext geraten (`bodenRaten`). Alte Kämpfe ohne `boden` zeigen Erde.
- Reine CSS-Kacheln (Verläufe, keine Bilddateien): je Feld eine feste Abwandlung (`feldVariante`), Wasser mit Wellen, Fels, Kisten,
  Tiefschnee mit Flocken. Erreichbare Felder als grüner Schleier, damit der Boden sichtbar bleibt. Bild-Kacheln (Meshy) später möglich.

## Konventionen
- **Übergabe:** `UEBERGABE.md` (kompakter Stand für neue Chats) und `START-PROMPT.md` (Prompt zum Kopieren) nach jeder Änderung mit aktualisieren (siehe `CLAUDE.md`).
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
- **0.5.0 (16.12.2026)** Phase 5: Kampf.
- **0.5.1 (16.12.2026)** Sparsamer Abgleich: ein bedingter Abruf pro Takt.
- **0.6.0 (16.12.2026)** WLAN-Modus (Spielleitung als Host) und Kampf-Aktionsleiste.
- **0.7.0 (16.12.2026)** Phase 6: Ausrüstung, Inventar, Skills, Level-Aufstieg.
- **0.7.1 (16.12.2026)** Farbige Gelände-Kacheln auf der Kampfkarte (Wunsch Philipp).
- **0.8.0 (16.12.2026)** Phase 7: Spezialfelder (Rennen, Labyrinth, Rätsel).
- **0.9.0 (16.12.2026)** Spielfeld aufgeräumt, Verlauf-Tab, Würfeln schnell/selbst, eigene Gegenstände, Handel.
- **0.10.0 (16.12.2026)** Leiste der Spielleitung, Hinweise, Team privat, Gebietskarte, Kampf-Hintergrundbilder.
- **0.11.0 (17.12.2026)** Team-Menü (Nachricht, Handeln, Heilen, SL-Karte), Strafen und Löschen durch die SL, Pult ohne Verlauf.
- **0.11.1 (17.12.2026)** Team-Menü: Helfen (Vorteil auf die nächste Probe) und Ausrüstung ansehen.
- **0.12.0 (22.12.2026)** Spieltest-Feedback: SL heilt, Konsequenzen, gemischter Verlauf, Würfe je Angriff, Gegenstände anpassen, Labyrinth und Rätsel neu.
- **0.13.0 (22.12.2026)** Mission 1 „Die stumme Glocke“, Entscheidungen mit Spätfolgen, Sudeki als Tutorial, Neustart auf Level 1, Simulation.
- **0.14.0 (22.12.2026)** Skills ausgebaut (Start-Skill, 8 je Klasse, neue Wirkungen), 44 neue Gegenstände, Schmuck, Barden-Mana über Charisma.
- **0.15.0 (23.12.2026)** Gegner- und Szenenbilder für Mission 1.
- **0.15.1 (23.12.2026)** Eigenes Bild für die alte Mühle.
