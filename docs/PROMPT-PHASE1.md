# Prompt für Claude Code: DnD-App, Phase 1

Kopiere alles unter der Linie in Claude Code (im Repo `PhilippWagner94/DnD`).

---

Du baust Phase 1 einer privaten DnD-PWA für mich (Philipp, Spielleitung) und 3–5 Freunde. Antworte und kommentiere auf Deutsch.

## Zuerst lesen (nicht neu erfinden)
1. `docs/KONZEPT.md` in diesem Repo: die komplette Idee, alle Entscheidungen (Abschnitte 15–23), Wertesystem, Völker, Klassen, Tod, Missionen, Sync. Das ist die Quelle der Wahrheit.
2. `docs/MESHY-PROMPTS.md` und den Ordner `Character/` (20 PNGs, Dateinamen haben fälschlich doppelte Endung `.png.png`).
3. `PhilippWagner94/Allgemein` → `app-learnings.md`: Stack, Checkliste für neue Apps (Abschnitt 7), Fehler, die ich nicht wiederholen will.
4. Referenz für den Sync: `PhilippWagner94/Weltreise` → `app/src/lib/githubSync.ts`, `app/src/store/sync.ts`, `app/src/lib/merge.ts` (lesen, zusammenführen, schreiben mit `sha`, Konflikt wiederholen, Token-Test). Gerüst, `ui.tsx`, `Fehlergrenze.tsx`, `deploy.yml`, `vite.config.ts` aus `Unterrichtsorganizer` bzw. `Weltreise` übernehmen statt neu bauen.

## Rahmen
- Stack: React 18, TypeScript (strict), Vite 5, vite-plugin-pwa (`autoUpdate`), react-router-dom mit HashRouter, Vitest. Hosting über GitHub Pages mit Actions (`npm ci`, `npm test`, `npm run build`).
- Repo-Name ist `DnD` (Groß-/Kleinschreibung beachten): `base` in `vite.config.ts` = `/DnD/`. Pages auf „GitHub Actions“ stellen, falls nötig, und mir sagen, wenn ich etwas in den Einstellungen klicken muss.
- Zielgeräte: iPhone und Android, Handy zuerst. Große Tippflächen, Safe-Area, untere Navigation, kein Ziehen als Pflicht.
- Nur per Git committen (keine Web-Uploads), kleine Commits mit sprechender Nachricht, `.gitignore` mit `node_modules`, `dist`, `*.tsbuildinfo`.
- Fachlogik als reine Funktionen in `lib/` mit Tests, Oberfläche dünn. Hooks vor frühen `return`. Fehlergrenze einbauen.
- Daten lokal in `localStorage` (ein JSON), später Sync. Kein eigener Server.
- Token **nie** ins Repo oder in Logs. Er wird nur in der App eingegeben und lokal gespeichert.

## Umfang Phase 1 (nur das, kein Vorgriff auf Phase 2+)
1. **Gerüst**: App unter `app/`, Ordner `src/features/`, `src/lib/`, `src/data/`, `src/components/`. `docs/KONZEPT.md` bleibt, `PROJEKT-BACKUP.md` anlegen (Stand, Entscheidungen, Konventionen für spätere Chats).
2. **Bilder aufräumen**: PNGs aus `Character/` nach `app/public/icons/` verschieben und Endung korrigieren (`elf_w.png.png` → `elf_w.png`, Gegner bleiben `gegner_*.png`). Ein Verzeichnis `src/data/bilder.ts` mit der Zuordnung Volk × Geschlecht → Datei und Gegner → Datei. Alte `Character/` mit `git mv` entfernen, nicht per Skript neu erzeugen.
3. **Rollenwahl** (Startbildschirm): „Spielleitung“ oder „Spieler“. Bei „Spielleitung“ zuerst Rückfrage („Wirklich Spielleitung? Es gibt nur eine.“). Wahl wird auf dem Gerät gemerkt, ist aber wechselbar. Spielleiter-Bereich zusätzlich mit PIN (selbst gewählt, lokal gespeichert), damit man nicht versehentlich dort landet. Wenn der Sync zeigt, dass es schon eine Spielleitung gibt, Hinweis darauf.
4. **Sync-Grundlage** nach dem Muster von Weltreise, Ziel `PhilippWagner94/Apps_privat`, Ordner `dnd/`:
   - Einstellungsseite: Token eingeben, **Token testen** (Repo erreichbar, Schreibrecht), Verbindungsstatus anzeigen.
   - `src/lib/githubSync.ts` mit `REPO` und Pfaden an einer Stelle. Dateien: `dnd/charaktere/<id>.json`, `dnd/missionen/<id>/spiel.json`, `dnd/missionen/<id>/wuerfe.json`, `dnd/npc/<id>.json`. In Phase 1 nur die Grundfunktionen (lesen, schreiben mit `sha`, bei Konflikt neu lesen und wiederholen, Datei auflisten) plus eine einfache Testdatei `dnd/_verbindung.json`, damit ich den Sync prüfen kann.
   - Abfrage-Takt „fast live“: im Spiel alle 3–5 s, sonst 15–30 s; pausieren, wenn die App im Hintergrund ist. GitHub-API-Limit beachten (Rate-Limit-Fehler abfangen, Hinweis anzeigen).
   - Reine Merge-/Konfliktlogik in `lib/` mit Tests (nachgebaute GitHub-API wie in `cloud.test.ts` der Japanisch-App).
5. **Missionsauswahl** nach der Rollenwahl: Liste der Missionen aus `src/data/missionen/`. Mission 1 „Sudeki“ als Datenstruktur anlegen (Szenenbaum, noch ohne Spiellogik, siehe unten). Spielleitung wählt, Spieler sehen „Warte auf Spielleitung“ bzw. die gewählte Mission. Der Charakter-Teil (alter/neuer Charakter) kommt erst in Phase 2, hier nur ein Platzhalter.
6. **Mission-1-Daten** (`src/data/missionen/sudeki.ts`) aus dem Konzept (Abschnitt 11) und dieser Szenenfolge: Start auf dem Schiff → Schiff trifft ein, neue Charaktere → Bekanntmachung, Unruhen, Gangster unter den Flüchtlingen → Feier, Prinz gerettet → nächster Morgen: Boot, viele Ureinwohner tot → „Findet die Mörder!“ → Kampf mit 5 Räubern (3 Nahkampf, 2 Fernkampf) → Boot löst sich, Eisberg, Schiff sinkt, Optionen (von Bord gehen / Schiff retten / Sog) → Schwimmrennen zur Küste (100 Punkte, Boost einmal, Schwertrobben ab Runde 2) → Insel Sudeki, kalte Steinküste, Feuer vor der Nacht sonst −5 HP und 1 Erschöpfung → Licht hinter dem Berg → Tal mit Labyrinth oder Pfad außen → Lawine → Yeti im Labyrinth → Schatz Frostdolch (Intelligenz-Probe 21+ zur Entdeckung wird mit dem neuen Wertesystem neu skaliert, siehe Konzept Abschnitt 16). Du darfst die Story abwandeln und erweitern. Jede Szene hat: ID, Titel, Vorlesetext, Typ (Erkundung, Kampf, Rätsel, Rennen, Gespräch, Ereignis), Folgeszenen, optionale Gegner (Bild aus `bilder.ts`) und Belohnung.
7. **Navigation-Grundgerüst** für Phase 2 vorbereiten (nur leere Seiten): Spieler-Tabs „Charakter“, „Gruppe“, „Spielfeld“; Spielleiter-Bereich. Noch ohne Inhalt.
8. **Backup**: Export/Import der lokalen Daten als JSON mit Formatkennung und Version, `persistenterSpeicher()` gleich einbauen.
9. **Tests und Prüfung**: `npm test` grün, `npm run build` grün, Smoke-Test mit Playwright (Rollenwahl → Spielleiter-Rückfrage → Missionsauswahl). Danach auf `deploy.yml` achten, damit Pages gebaut wird.

10. **Testmodus (Gerüst)**: Siehe `docs/KONZEPT.md` Abschnitt 24. In Phase 1 nur das Fundament: Schalter „Testmodus“ im Spielleiter-Bereich (aus als Standard); im Geräte-Zustand die Felder `aktiveRolle` (Spielleitung oder Spieler-ID) und `testmodus`; Datenmodell `Charakter` mit `istTest: boolean` und `gesteuertVon?`; eine Umschalter-Leiste in der Kopfzeile („Du spielst als …“), die bei aktivem Testmodus die Rolle wechselt (mit Dummy-Platzhaltern „Testspieler 1–3“, die einfach Namen tragen). Reine Funktionen in `lib/` (z. B. `rolle.ts` mit Regeln: nur im Testmodus darf die Spielleitung andere steuern) mit Tests. „Testdaten löschen“-Knopf als Platzhalter. Die volle Bedienung (Charaktere, Würfel, Kampf als Testspieler) kommt in späteren Phasen.

## Nicht in Phase 1
Charaktererstellung, Würfel, Karte, Kampf, EP, NPC und die volle Testmodus-Bedienung. Das kommt in den Phasen 2–8 (`docs/KONZEPT.md`, Abschnitt 14). Baue aber die Datenmodelle so, dass sie dazu passen (Charakter-ID, Mission-ID, Würfel-Log).

## Arbeitsweise
- Erst kurz den Plan mit den geplanten Dateien nennen, dann umsetzen. Kleine Commits (z. B. „Phase 1: Gerüst“, „Phase 1: Rollenwahl“, „Phase 1: Sync“).
- Keine unnötigen Fragen. Wo das Konzept offen ist, nimm die einfachste Variante und schreibe die Entscheidung in `PROJEKT-BACKUP.md`.
- Am Ende: kurze Zusammenfassung, was fertig ist, was ich auf dem Handy testen soll (URL, Token eingeben, Rollenwahl, Missionsauswahl), und was Phase 2 als Nächstes braucht.
