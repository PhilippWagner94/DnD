# DnD-App – Ideensammlung (Stand 15.12.2026, v2 mit Antworten)

> **Hinweis (22.12.2026):** „Sudeki“ heißt hier noch Mission 1. Inzwischen ist es das Tutorial; Mission 1 ist „Die stumme Glocke“ (`MISSION-1.md`).

Private PWA für Philipp (Spielleitung) und 3–4 Mitspielende (mind. 3 Spieler). Nur eine Gedankensammlung, noch kein Code.
Repo: `PhilippWagner94/DnD` · Daten/Sync: `PhilippWagner94/Apps_privat` (Ordner `dnd/`) · Stack und Lehren: `PhilippWagner94/Allgemein/app-learnings.md`

Kennzeichnung: **[Excel]** = aus eurer Liste dnd_2024 übernommen · **[Idee]** = neu von mir · **[Frage]** = noch zu klären

---

## 1. Grundidee
- Ein Spiel am Tisch (oder per Telefon), jede Person hat die App auf dem Handy.
- Die Spielleitung führt durch die Geschichte, steuert Gegner und gibt Ereignisse frei. Alle anderen spielen ihren Charakter.
- Alles läuft live über das private Repo (kein eigener Server) – siehe Abschnitt 9.

## 2. Start der App: Rollenwahl
1. Startbild: **Spielleitung** oder **Spieler**. Mechanik wie in der Notizen-App (Wahl wird auf dem Gerät gemerkt).
2. Wer „Spielleitung“ tippt, bekommt zuerst eine Rückfrage („Wirklich Spielleitung? Es gibt nur eine.“). **[Idee]** Zusätzlich: Ist die Spielleitung schon vergeben (steht im Sync), wird die Wahl gesperrt bzw. nur mit Spielleiter-PIN erlaubt, damit niemand versehentlich übernimmt.
3. Spieler landen in der Charaktererstellung (Abschnitt 3).
4. Spielerzahl dynamisch (3 bis 5, evtl. mehr): Es gibt keine feste Plätze, jeder angelegte Charakter ist ein Eintrag in der Gruppe.

## 3. Charaktererstellung
Reihenfolge: **Volk → Geschlecht → Klasse → Skillpunkte verteilen → Name → fertig**.

### 3.1 Völker (Startauswahl: 8, je männlich/weiblich; Ausbau später auf ca. 20)
Werte sind Vorschläge (Stat-Namen aus Abschnitt 16) und stehen später in `data/voelker.ts`.
| Volk | Bonus | Resistenz / Schwäche | Besonderheit |
|---|---|---|---|
| Mensch | +1 Charisma, +1 frei | – | lernt schneller (+10 % EP) |
| Elf | +2 Geschick, +1 Wahrnehmung, −1 Ausdauer | Pflanzen | sieht im Dunkeln |
| Zwerg | +2 Ausdauer, +1 Stärke, −1 Initiative | Feuer, Schlag | Rüstung +1 |
| Wolfsmensch | +2 Wahrnehmung, +1 Stärke | Wasser (Kälte) | Witterung: spürt versteckte Gegner |
| Katzenmensch | +2 Geschick, +1 Initiative, −1 Ausdauer | – | Sturz ohne Schaden, schleicht leise |
| Dämon | +2 Intelligenz, +1 Stärke, −1 Charisma | Feuer, Dunkelheit / Schwäche Licht | kann einmal pro Kampf Furcht auslösen |
| Untoter | +2 Ausdauer, +1 Intelligenz, −1 Charisma | Dunkelheit, Stich, Gift / Schwäche Licht | braucht keine Rast |
| Ork | +2 Stärke, +1 Ausdauer, −1 Intelligenz | Schlag | Wutanfall: einmal pro Kampf +Schaden |
Warum diese acht: Sie decken die Wünsche ab (Mensch, Elf, Zwerg, zwei Tiermenschen, Dämon, Untoter), jede Richtung hat eigene Stärken, und Tiermenschen, Dämon und Untoter haben genug Eigenheiten für getrennte Bilder. Weitere Kandidaten für später: Halbling, Echsenmensch, Hochelf/Dunkelelf, Meerwesen, Drachenblütiger, Fuchsmensch.
„Räuber“ aus der Excel bleibt Gegnervolk (nicht spielbar).

### 3.2 Klassen (Startauswahl: 7)
| Klasse | Rolle | Haupt-Stat | Waffen | Klassenfarbe (Bild) |
|---|---|---|---|---|
| Krieger | Frontkämpfer, hält aus | Stärke / Ausdauer | Schwert, Axt, Hammer, Schilde | rot |
| Magier | Schaden, Elemente | Intelligenz | Stab, Buch | violett |
| Bogenschütze | Fernkampf, Spähen | Geschick / Wahrnehmung | Bogen, Armbrust, Schleuder | grün |
| Heiler | Heilung, Wiederbeleben | Glauben | Stab, Buch, leichte Rüstung | weiß/gold |
| Schurke | Überraschungsangriff (Stich doppelt), Fallen, Schlösser | Geschick / Initiative | Dolch, Pistole | dunkelgrau |
| Barde | Buffs, Reden, Rätsel helfen | Charisma | Dolch, Instrument | orange |
| Beschwörer | ruft Verbündete/Fallen, Umgebung | Intelligenz / Glauben | Stab, Buch | blaugrün |
Warum diese sieben: Sie bilden alle Aufgaben im Kampf ab (Tank, Fernkampf, Magie, Heilung, Burst, Unterstützung, Kontrolle), und der Heiler macht die Wiederbelebung im Kampf möglich. Weitere Kandidaten: Paladin, Druide, Mönch, Nekromant.
Je Klasse: Startwerte, erlaubte Waffenarten, 1 Klassen-Skill pro Level.

### 3.3 Stats (Excel war nur ein Test, Werte siehe Abschnitt 16)
Leben, Ausdauer, Stärke, Charisma, Geschick, Verteidigung, Intelligenz, Glauben, Mana, dazu Erschöpfung.
Rechnung: `Gesamt = Volk-Basis + Klassen-Basis + selbst verteilte Skillpunkte + temporäre Effekte`.
- Die Excel trennt schon „Grundwert / temporär / Würfelwert / Gesamt“ – das übernehmen wir (temporär = Buffs, Wetter, Verletzung).
- Skillpunkte: z. B. 10 frei verteilbar bei Start, danach pro Level.
- **[Frage]** Max-Wert pro Stat bei Start (damit niemand alles in einen Wert steckt)?

### 3.4 Icons / Bilder (mit Meshy, 2D reicht)
- 8 Völker × 2 Geschlechter = 16 Porträts als Start. Die Klasse wird als **Farbring/Abzeichen** (Klassenfarbe) über das Porträt gelegt, nicht als eigenes Bild. Das spart Guthaben (statt 8 × 2 × 7 = 112 Bildern).
- Optional später: eigene Porträts je Klasse für die Hauptkombinationen.
- Gegner als eigene Bildserie (Räuber, Schwertrobbe, Yeti …) im gleichen Stil, aber dunklerer Farbton.
- Karten-Token: dasselbe Bild verkleinert im runden Rahmen mit Spielerfarbe, bei Bedarf eigenes Token-Bild.
- Dateinamen: `volk_geschlecht_klasse.png`, z. B. `elf_w_bogen.png` (oder `elf_w.png` für das Basis-Porträt). Die App ordnet sie automatisch zu.
- Bilder liegen im Repo unter `public/icons/`, nicht in den Sync-Daten.
- Ein Bild zuerst testen, Seed/Stil festhalten (falls Meshy es anbietet), dann den Rest erzeugen. Bei knappem Guthaben erst die Basis-Porträts, Klassenbilder später.

**Meshy-Prompt (Stilvorgabe, immer vorne einfügen):**
```
2D fantasy RPG full-body character illustration, stylized hand-painted look, clean bold outline, soft cel shading, full body, standing in a relaxed neutral pose, front-facing, entire figure from head to feet visible, centered, neutral plain light-grey background, consistent proportions and lighting across the whole set, no text, no frame, no watermark, square format
```
**Zeile pro Figur (hinten anhängen):**
```
Volk: {VOLK}, {male/female}. Class: {KLASSE} with {WAFFE/AUSRÜSTUNG}. Main colour: {FARBE}. Feature: {z. B. pointed ears, horns, fur, pale skin}.
```
**Gegner:**
```
Enemy version: menacing expression, slightly darker palette, same style as the heroes. Creature: {Yeti, Schwertrobbe, Räuber mit Armbrust ...}.
```
Beispiele: *forest elf, female, archer with a longbow and leather hood, green, long pointed ears* · *mountain dwarf, male, warrior with steel shield and hammer, iron grey and red, thick braided beard* · *undead, male, mage with staff and torn robes, dark purple, glowing eyes*.

## 4. Die drei Spieler-Tabs (Handy)
| Tab | Inhalt |
|---|---|
| **Charakter** | Eigenes Sheet: Volk, Klasse, Level, EP-Balken, alle Stats, Resistenzen, Rüstung, Waffen/Inventar, Skills, Statuseffekte. Skillpunkte verteilen bei Levelaufstieg. |
| **Gruppe** | Grobe Infos zu den anderen: Name, Icon, Volk, Klasse, Level, **HP** (evtl. Balken). Keine Stats/Skills. |
| **Spielfeld** | Das Herzstück: Erkundung (freie Bewegung) oder Kampfkarte, dazu Würfel und Aktionsleiste (Abschnitt 5–7). |

Spielleitung hat zusätzlich einen **Leiter-Bereich** (Abschnitt 8).

## 5. Spielfeld – Erkundung (kein Kampf)
- Karte oder Szenenbild pro Ort (Strand, Wald, Dorf, Höhle, Labyrinth …).
- Freie Wahl: Spieler tippen auf Orte/Objekte/Personen, wählen „Untersuchen“, „Sprechen“, „Benutzen“, „Gehen nach …“.
- Die Spielleitung sieht die Wünsche und antwortet (Text, Wurf verlangen, Ereignis auslösen). **[Idee]** Kurzer Chatverlauf pro Szene („Erzählung“), damit alle den Stand sehen.
- Erkundung kann EP bringen (Fund, Rätsel gelöst, Gespräch gut gelaufen) **[Excel: Schatz Frostdolch, Wurf Int 21+ zum Entdecken]**.
- **Freie Belohnungen** durch die Spielleitung jederzeit während der Erkundung: siehe Abschnitt 25.
- Nebel/Aufdecken: Es wird nur das Umfeld der Spieler sichtbar, der Rest ist schwarz **[Excel: „alles mit schwarzen feldern abdecken, nur ein Feld um Spieler aufdecken“]**.

## 6. Spielfeld – Kampf
### 6.1 Karte
- Raster-Karte, hineinzoomen möglich. Eigenes Icon markiert, Mitspieler und Gegner sichtbar (Gegner ggf. verborgen, siehe „Feind sichtbar?“ **[Excel]**).
- Bewegung: begrenzte Schritte pro Zug. **[Excel]** Felder = Ausdauer ÷ 3, gerundet. Erreichbare Felder werden **grün** markiert, sobald man dran ist.
- Hindernisse, Wasser, Eis, Fallen, Deckung als Feldtypen. **[Idee]** Bewegungskosten je Feld (Schnee 2, Sumpf 3).

### 6.2 Reihenfolge
- Feste Zugfolge, vorher von der Spielleitung festgelegt, **abwechselnd Spieler und Gegner** (z. B. S1, G1, S2, G2 …).
- **[Idee]** Anzeige oben: Leiste mit den Köpfen der Reihenfolge, aktueller Zug hervorgehoben. Handy vibriert, wenn man dran ist.
- **[Frage]** Dürfen die Spieler untereinander tauschen/vorziehen? (Empfehlung: nein, nur Spielleitung kann ändern.)

### 6.3 Aktionen im Zug
Pro Zug z. B.: **Bewegen + eine Aktion** (Angriff, Zauber, Gegenstand, Umgebung, Helfen, Warten).
- **Umgebung nutzen**: Fässer umwerfen, Seil durchschneiden, Eis brechen, Hebel ziehen – vom Spielleiter am Feld hinterlegt, mit Wurf. Gegner werden als **Team** besiegt, nicht nur durch Hauen, sondern auch durch Umgebung/Taktik.
- **Spieler-Aktionen untereinander**: hingehen und Energie/Mana übergeben, heilen, Waffe leihen, Schild decken (Beispiel von dir: Spieler 1 gibt Spieler 2 Energie für einen stärkeren Zauber). **[Idee]** „Zusammenzauber“ (zwei Spieler nebeneinander = Kombizauber).
- Kampf-Basis aus der Excel **[Excel]**:
  - Waffen: 1-Hand = W4, 2-Hand = W6.
  - Trefferwurf über Stärke (Nahkampf), Geschick (Bogen, Dolch, Speer), Intelligenz (Magie).
  - Schadensarten: **Stich** (unbemerkt doppelt), **Schnitt** (bei Rüstung 0 doppelt), **Schlag** (ignoriert Rüstung), **Magie**; dazu Elemente Wasser, Feuer, Pflanzen, Dunkelheit, Licht.
  - Gegen Resistenzen und Rüstung gerechnet → „effektiver Schaden“.
  - Statuswerte im Kampf: Leben, Erschöpfung, temporäre Boni.

### 6.4 Sieg
- Gegnerteam besiegt → Gruppe bekommt **EP** (siehe Abschnitt 10), evtl. Beute.
- Niederlage/KO: Spielleitung entscheidet (Gefangenschaft, Flucht, Wiederbelebung durch Heiler). **[Frage]** Gibt es endgültigen Tod?

## 7. Spezialfelder (statt Kampf)
Jede Szene hat einen Typ, den die Spielleitung wählt:
- **Kampffeld** (Raster, Gegner).
- **Rätselraum**: Schalter, Symbole, Zahlenschloss, Wörter. Jeder sieht einen Teil des Rätsels → Gruppe muss reden.
- **Labyrinth** (nur ein Feld um Spieler sichtbar, Nebel; Sackgassen, Yeti im Labyrinth **[Excel]**).
- **Rennen/Wettlauf** **[Excel: Schwimmrennen zur Küste mit Punkten]**: Geschick + W20, Boost mit W6 + Ausdauer, Verfolger (Schwertrobben) kommen nach Runde 1/2, Ziel bei 100 Punkten. Als fertiges Minispiel-Template.
- **Gespräch/Verhandlung** (Charisma-Würfe).
- **Überleben/Ereignis** (Kälte, Lager, Feuer machen: sonst −5 HP und 1 Erschöpfung **[Excel]**).
- **Sonderereignis** (Lawine, Schiff sinkt, Sog **[Excel]**).

## 8. Spielleiter-Bereich
- **Story-Pult**: Szenen als Liste (Abschnitt 11), Klick = Szene für alle Spieler freigeben.
- **Gegnerverwaltung**: Gegner anlegen (Volk, Werte, HP, Waffen, Resistenzen), auf der Karte platzieren, im Kampf steuern, kommentieren (Kurztext, den alle sehen).
- **Zugreihenfolge** festlegen und ändern.
- **Würfel-Kontrolle**: Schwierigkeit pro Wurf („Geschick 26+“ **[Excel]**) vorgeben, Ergebnisse aller sehen, Konsequenz (Erfolg/Misserfolg-Text) vorbereiten.
- **EP/Loot vergeben**, einzelne Spieler oder die ganze Gruppe. In der freien Erkundung jederzeit nach eigenem Ermessen (Abschnitt 25).
- **Geheime Notizen** (nur Spielleitung), z. B. Lösungen, versteckte Schätze.
- **Eingriffe**: HP/Stats eines Spielers direkt ändern, Statuseffekte setzen, Szene zurücknehmen.
- **Lotsen**: Hinweise einblenden, wenn die Gruppe stockt; löst Kampf/Item/EP aus, wenn Spieler „das Richtige“ tun.

## 9. Würfel
- Zwei Würfel auf jedem Handy: **W20 und W6**, dazu bei Bedarf W4/W8/W100 **[Excel kennt W100, W20, W8, W6, W4]**.
- Jeder würfelt auf dem eigenen Handy, **das Ergebnis erscheint bei allen** (Wer, was, Wurf, Zielwert, Erfolg/Misserfolg, Konsequenz).
- Würfel-Animation, kurze Pause, dann Anzeige (bringt Spannung).
- **[Idee]** Würfelzufall serverlos fair: Wurf wird beim Würfler erzeugt und in den Sync geschrieben (Zeitstempel, Seed), damit niemand nachwürfeln kann.
- **[Idee]** Vorteil/Nachteil (zwei Würfe, besten/schlechtesten nehmen) für Umgebungsboni.
- **[Frage]** Was ist ein „Erfolg“: Wurf + Stat ≥ Schwierigkeit (so wie in der Excel „Geschicklichkeits­wurf 26 oder mehr“)? Kritische 20/1?

## 10. EP, Level und Fortschritt
- Aus der Excel **[Excel]**: Level 1 bei 0–100 EP, Level 2 bis 150, Level 3 bis 200 usw. (immer +50 pro Level).
- EP gibt es für Kämpfe (Gruppe), Rätsel, Entdeckungen und Rollenspiel – auch in der freien Erkundung.
- Levelaufstieg → **Skillpunkte** und neue **Klassen-Skills/Zauber**. Skills als Liste je Klasse mit Voraussetzungen (Baum). **[Idee]** Pro Level 1 Skill zur Auswahl aus 2–3.
- Individuelle EP (Excel: Luise 80, Georg 80, …) und Gruppen-EP getrennt führbar.

## 11. Story / Kampagne
- Szenenbaum aus der Excel **[Excel]**: Schiff → Mörder suchen (W100) → Kampf mit 5 Räubern (3 Nahkampf, 2 Fernkampf) → Eisberg → Rennspiel → Insel Sudeki → Kälte/Feuer → Licht im Berg → Labyrinth/Lawine → Yeti. Das ist das **Beispielabenteuer „Sudeki“**, das als erstes Testabenteuer in die App kommt.
- Eine Szene besteht aus: Text/Vorlesetext, Typ (Erkundung, Kampf, Rätsel, Rennen …), Karte, Gegner, Würfelaufgaben, Folgeszenen (Verzweigung), Belohnung.
- Mehrere Spielfelder (Welt/Orte) und Reiserouten zwischen ihnen **[Idee]** (Verbindung zur Weltreise-Karte denkbar, aber eigene Fantasiekarte).
- Abenteuer als **JSON-Datei** importierbar/exportierbar, damit ihr alte Geschichten (die komplette Story von früher) nachträglich einpflegen könnt.
- **Wenn gewünscht**: Claude erzeugt aus eurem Text (oder der Excel) ein vollständiges Abenteuer-JSON.

## 12. Gegenstände, Waffen, Rüstung **[Excel: Blatt „Waffen“]**
- Waffen: Axt, Schwert, Dolch, Hammer (1H); Kampfstab, Speer, Hammer, Schwert (2H); Repetierpistole, Bogen, Armbrust, Steinschleuder (Range); Stab, Buch (Mage); Schilde (Turm, Stahl, Magie).
- Kleidung/Rüstung nach Slot: Kopf, Brust, Beine usw., mit Rüstungs- und Resistenzwerten.
- Je Gegenstand: Schaden je Art (Stich/Schnitt/Schlag/Magie), Rüstung, Widerstand, Hinweis (Trefferwert über Stärke/Geschick/Int.).
- Besonderheiten, z. B. Repetierpistole: nach dem Schuss eine Runde nachladen.
- Funde wie der **Frostdolch** (2 Stich, 1 Wasser) landen im Inventar.
- Daten-Datei `data/items.ts`, später per Migration erweiterbar.

## 13. Technik (nach eurem Standard)
- **React 18 + TypeScript + Vite + vite-plugin-pwa**, GitHub Pages über Actions, HashRouter, Vitest. Gerüst und Bausteine (`ui.tsx`, `Fehlergrenze.tsx`, Backup) aus den anderen Apps.
- **Sync über `Apps_privat`** wie bei Weltreise (`githubSync.ts`): Ordner `dnd/`, Token einmal in der App eingeben.
  - Wichtig: Es gibt mehrere Schreibende gleichzeitig (4–6 Handys). Eine einzige Datei führt zu Konflikten, darum **mehrere kleine Dateien**:
    - `dnd/charaktere/<id>.json` (schreibt nur der Besitzer)
    - `dnd/spiel.json` (schreibt nur die Spielleitung: Szene, Karte, Gegner, Reihenfolge, Zug)
    - `dnd/wuerfe/<zeit>.json` bzw. ein Log (jeder hängt eigene Würfe an)
  - Handys fragen alle paar Sekunden ab (Polling, GitHub-API-Limit beachten, z. B. 3–5 s nur im Kampf, sonst 15–30 s). Echtzeit ist damit „fast live“, nicht sofort.
  - **[Alternative falls zu langsam]** Kleiner Echtzeit-Dienst (z. B. Supabase/Firebase Free). Widerspricht dem „kein Server“-Prinzip, würde ich nur bei Bedarf einführen.
- Spielerzahl dynamisch: Gruppe = alle Dateien in `charaktere/`.
- Offline-fähig für Charakterblatt; Spielfeld braucht Verbindung.
- iOS/Android beachten: kein Ziehen als Pflicht (Bewegung per Tippen auf grüne Felder), große Tippflächen, Safe-Area.
- Karten als Raster in Canvas/SVG, Zoom per Pinch + Buttons. Kein MapLibre nötig.
- Datenschutz: nur Spiele-Daten, kein Problem für den Sync. Token mit Contents-Rechte nur auf `Apps_privat`.

## 14. Umsetzung in Phasen (Vorschlag)
1. **Gerüst + Rollenwahl** + Sync-Grundlage (Token, Ordner `dnd/`) + Datenmodell für Testmodus (Abschnitt 24).
2. **Charaktererstellung** (Völker, Klassen, Stats, Skillpunkte, Icons Stufe 1) + Charakter-Tab + Gruppen-Tab.
3. **Würfel** (W20/W6, Anzeige für alle).
4. **Spielfeld Erkundung** + Szenen-Steuerung durch die Spielleitung + Beispielabenteuer.
5. **Kampfkarte** (Raster, Reihenfolge, Bewegung, Angriffe, Schaden-Rechnung).
6. **EP, Level, Skills, Inventar/Waffen.**
7. **Spezialfelder** (Rätsel, Labyrinth, Rennen).
8. **Icons/Porträts mit Meshy**, Feinschliff, Backup-Export.

## 15. Entscheidungen von Philipp (15.12.)
- Start mit ca. 8 Völkern und 6–8 Klassen; später ausbauen.
- Kampf rundenbasiert: Jeder ist pro Runde einmal dran. Doppelzug nur über Skill/Item.
- Reihenfolge: Spielleitung legt sie fest **oder** sie wird über einen Stat berechnet (neuer Stat „Initiative“).
- Spielleitung darf einen NPC-Begleiter führen (Abschnitt 17).
- Tod hat Konsequenzen (Abschnitt 18).
- Sync „fast live“ reicht, alle sitzen am Tisch. **Wichtig:** Würfe sind bei jedem sichtbar (Anti-Schummeln).
- Karten: Kachel-Generator und/oder Meshy-Bilder.
- Mission 1 = „Sudeki“ (früher als Mission 2 bezeichnet). Missionsauswahl am Start, alter Charakter weiterspielen oder neuer, Levelfortschritt über Missionen hinweg (Abschnitt 19).
- Werte und Verhältnisse aus der Excel dürfen frei geändert werden.
- Das private Repo geben die Mitspielenden per Token frei, dort liegen die Dateien.

## 16. Vorschlag: neues Wertesystem (alles in einer Datei änderbar)
**Grundwerte (Skillpunkte verteilbar):** Stärke, Geschick, Intelligenz, Glauben, Charisma, Ausdauer, **Wahrnehmung** (neu: Entdecken, Fallen, Hinterhalt), **Initiative** (neu: Zugreihenfolge, Reaktion).
**Abgeleitet (automatisch):**
- Leben = Basis (Volk/Klasse) + Ausdauer × 3
- Mana = Basis + Intelligenz/Glauben × 2
- Bewegung = 3 + Ausdauer/3 (gerundet), Terrain kostet extra
- Rüstung = Summe Ausrüstung (Stich/Schnitt/Schlag/Magie getrennt)
- Erschöpfung als Zähler: Ausdauer-Abzug ab Stufe 2

**Würfelsystem (Vorschlag, so wird es lesbarer als „26 oder mehr“):**
- Probe: **W20 + Stat/2 ≥ Schwierigkeit** (leicht 8, mittel 12, schwer 16, extrem 20). 20 = kritischer Erfolg, 1 = Patzer.
- Schaden: Waffenwürfel (W4 leicht, W6 schwer, W8 sehr schwer) + Waffenbonus + Stat/3 − Rüstung der passenden Schadensart (mind. 1).
- Initiative je Kampf: W6 + Initiative-Stat (höchster zuerst), Spielleitung kann überschreiben.
- Startwerte 2–8, ca. 10 Startpunkte frei, pro Level 3 Punkte + 1 Skill. Level-Kurve wie bisher (100, 150, 200 …) oder etwas steiler.
- Alles als Zahlen in `data/balance.ts`, damit ihr nach dem ersten Spielabend nur Werte ändert.

## 17. NPC-Begleiter der Spielleitung
- Spielleitung kann einen NPC anlegen (volles Charakterblatt wie Spieler), der auf der Karte mitläuft, im Gruppen-Tab mit Label „NPC“ steht und von der Spielleitung gesteuert wird (Zug, Würfe, Aktionen).
- **Hinweis-Funktion:** Der NPC „sagt“ etwas als Sprechblase an alle oder flüstert einzelnen Spielern. Begrenzter Vorrat pro Mission (z. B. 3 Tipps), damit es nicht zum Dauer-Helfer wird. Spieler können den NPC aktiv „Fragen“ (Knopf), die Spielleitung antwortet.
- NPC kann ausfallen (verletzt, weg, später zurück) und bekommt keine EP, damit er die Spieler nicht überlevelt.
- Bleibt über Missionen erhalten, wenn gewünscht.

## 18. Tod und Strafen (Vorschlag)
1. **0 Leben = „am Boden“** (nicht sofort tot). Spieler setzt aus, Zug entfällt.
2. **Wiederbeleben im Kampf**: Mitspieler auf Nachbarfeld nutzt Item/Zauber (Heiltrank, Wiederbelebungstrank, Heil-Zauber) → steht mit ca. 25 % Leben wieder auf.
3. **Nach dem Kampf mit Item**: sofort wieder fit, keine Strafe.
4. **Nach dem Kampf ohne Item**: steht auf, bekommt aber leichte Strafe **„Geschwächt“** (z. B. −1 auf alle Proben und halbes Leben bis zur nächsten Rast), kann direkt weiterspielen.
5. **Alle am Boden**: Gruppe erwacht am letzten Rastpunkt/Checkpoint (Spielleitung setzt ihn), muss den Kampf **nochmal** machen, bekommt **„Gezeichnet“**: Bewegung/Initiative −1 bis zum Sieg oder zur nächsten Rast. Gegner starten wieder voll.
6. **Rastpunkte**: Lager, Dorf, Feuer (Verbindung zu „Feuer vor der Nacht“ aus Mission 2).

## 19. Missionen und Charakter-Fortschritt
- Startbildschirm nach Rollenwahl: **Mission wählen** (Mission 1 „Sudeki“ vorinstalliert, zugleich Testmission; weitere als JSON). Spielleitung wählt, Spieler folgen.
- Beim Start der Mission pro Spieler: **„Alten Charakter weiterspielen“** (Liste aller eigenen Charaktere) oder **„Neuen anlegen“**.
- Der Charakter lebt **unabhängig von der Mission** (eigene Datei) und trägt Level, EP, Skills, Inventar und eine **Missionshistorie** mit sich. Neue Mission = weiterleveln.
- Neue Charaktere in einer späteren Mission starten auf einem Level nahe dem Gruppenschnitt (Spielleitung bestimmt).
- Gerät merkt sich „wer bin ich“, aber wechselbar, falls jemand das Handy tauscht oder es kaputtgeht (Token + Charakterliste reichen zum Wiederfinden).

## 20. Würfel für alle sichtbar
- Jeder Wurf wird **auf allen Handys groß eingeblendet** (Name, Würfel, Zahl, Zielwert, Erfolg/Misserfolg), danach im Log nachlesbar.
- Wurf entsteht auf dem Gerät des Würflers, wird sofort ins Repo geschrieben, und verschwindet nicht mehr (keine Wiederholung ohne Freigabe der Spielleitung).
- Spielleitung kann **verdeckt würfeln** (für Gegner/Fallen), falls sie das möchte, sonst auch offen.

## 21. Daten, Token, Sicherheit (entschieden)
- Alle Daten liegen in `PhilippWagner94/Apps_privat` im Ordner `dnd/` (Struktur frei, Vorschlag unten). Die Mitspieler bekommen den Token fürs ganze Repo und tragen ihn einmal im Handy ein (nur Freunde, bewusst akzeptiert).
- Ordner: `dnd/charaktere/<id>.json`, `dnd/missionen/<id>/spiel.json`, `dnd/missionen/<id>/wuerfe.json`, `dnd/npc/<id>.json`.
- **Spielleiter-Geheimnisse** (versteckte Gegner, Lösungen, Schatzorte) bleiben lokal auf dem Spielleiter-Handy und gehen erst bei Freigabe in den gemeinsamen Spielstand. Spielleiter-Bereich mit PIN gegen versehentliche Wahl.
- Token als fine-grained Token mit Ablaufdatum anlegen. Eine App-eigene „Token testen“-Funktion wie bei Weltreise einbauen.

## 22. Alle Fragen geklärt (15.12.)
1. Daten in `Apps_privat`, Struktur frei wählbar.
2. „Geschwächt“/„Gezeichnet“ gelten, bis der verlorene Kampf gewonnen wurde (bzw. bis zur nächsten Rast bei „Geschwächt“).
3. Zugfolge immer nach Initiative; die Spielleitung kann sie zu Kampfbeginn nochmal ändern.
4. Neue Charaktere in späteren Missionen starten auf Gruppenschnitt.
5. Karten: Kachel-Generator zuerst, Meshy später.
6. **Mission 1 = die bisherige „Mission 2“ (Sudeki)** und zugleich Testmission. Alle weiteren bauen darauf auf. Story darf abgewandelt und erweitert werden.

## 24. Testmodus: allein als Spielleitung spielen
Ziel: Du kannst die App und jede Mission allein testen, ohne dass vier Freunde dabei sind.
- **Testmodus-Schalter** im Spielleiter-Bereich (standardmäßig aus). Im echten Spiel kann die Spielleitung niemanden übernehmen.
- **Testspieler anlegen**: Beliebig viele Dummy-Charaktere (mit „Test“-Kennzeichen), mit voller Erstellung oder per Schnellanlage (Zufallsvolk, Zufallsklasse, Standardwerte), alle auf deinem Gerät.
- **Umschalter in der Kopfzeile**: „Du spielst als: Spielleitung / Testspieler 1 / Testspieler 2 …“. Ein Tipp wechselt die Sicht (Charakter, Gruppe, Spielfeld, Würfel) auf diese Figur. Die Spielleiter-Sicht bleibt erreichbar.
- **Echte Spieler übernehmen** (nur im Testmodus, nur wenn der Spieler nicht gerade selbst am Zug ist oder zustimmt): Die Spielleitung kann den Charakter eines echten Spielers steuern, z. B. bei Verbindungsproblemen oder wenn jemand fehlt. Im Protokoll steht „gesteuert von Spielleitung“.
- **Automatische Zugfolge im Kampf**: Wenn ein Testspieler dran ist, schaltet die App auf ihn um (Option an/aus), damit man nicht dauernd manuell wechselt.
- **Würfeln als Testspieler**: Würfe erscheinen wie sonst bei allen, aber mit dem Zusatz „(Test)“. Optional ein „Würfel festlegen“-Knopf (nur im Testmodus), um gezielt Erfolg/Misserfolg, Patzer oder Kritisch zu prüfen.
- **Auto-Zug (optional, später)**: Ein Testspieler führt einen einfachen Zug selbst aus (auf nächsten Gegner zulaufen und angreifen), damit man Kämpfe schnell durchspielen kann.
- **Trennung von echten Daten**: Testcharaktere und Testmissionsstände sind markiert (`istTest: true`) und können mit einem Knopf („Testdaten löschen“) komplett entfernt werden. Sie zählen nicht für Level/EP echter Charaktere und werden nicht im Gruppen-Tab echter Spieler angezeigt, solange der Testmodus aus ist.
- **Gerätemodell**: Das Gerät speichert „aktive Rolle“ (Spielleitung oder Spieler-ID). Der Sync schreibt Änderungen immer mit der ID der gesteuerten Figur.
- **Umsetzung**: Datenmodell und Umschalter-Gerüst schon in Phase 1 vorsehen, die Bedienung wächst mit den Phasen 2 (Charaktere), 3 (Würfel) und 5 (Kampf).

## 23. Nächster Schritt
Phase 1 aus Abschnitt 14: Gerüst, Rollenwahl, Sync mit Token-Test, Missionsauswahl mit Mission 1.

## 25. Freie Belohnungen in der Erkundung (Wunsch Philipp, 16.12.)
Während der freien Erkundung (kein Kampf, kein Rätsel, kein Labyrinth, kein Rennen) laufen die Spieler beliebig herum und probieren Dinge aus. Die Spielleitung kann dabei **jederzeit nach eigenem Ermessen** belohnen, ohne dass es in der Szene vorbereitet sein muss.
- **EP** für gutes Spiel: etwas Kluges probiert, gute Idee, gutes Rollenspiel, Rätsel-Ansatz. Mit kurzem Grund („hat das Seil am Mast geprüft“), der beim Spieler und im Protokoll erscheint.
- **Stat-Punkte**, wahlweise
  - **temporär**: gilt bis zum Ende des **nächsten Kampfes** (z. B. +2 Stärke nach einem Kräutertrank), oder bis zur nächsten Rast bzw. bis Missionsende,
  - **dauerhaft**: zählt fest zum Charakter (seltener, für besondere Momente).
- **Gegenstände**: Waffen, Rüstung, Tränke, Schlüssel, Questgegenstände. Aus der Item-Liste (`data/items.ts`, Phase 6) oder frei eingetippt (Name, kurze Beschreibung, optional Werte).
- **Empfänger**: ein Spieler, mehrere oder die ganze Gruppe. Im Testmodus auch Testspieler.
- **Bedienung (Spielleitung)**: Knopf „Belohnen“ im Spielleiter-Bereich und an jeder Figur im Gruppen-Tab → Art wählen (EP / Stat / Gegenstand) → Wert → Grund → Empfänger → senden. Schnellknöpfe für häufige Fälle (+10 EP, +25 EP, +1 Stat bis nach dem Kampf).
- **Anzeige (Spieler)**: kurze Einblendung auf dem Handy („+10 EP – gute Idee mit dem Seil“), danach im Charakterblatt: EP-Balken, Stat mit Markierung „temporär bis nach dem Kampf“, Gegenstand im Inventar.
- **Datenmodell**: Am Charakter eine Liste `belohnungen` (id, zeit, art, wert, stat?, dauer?, gegenstand?, grund, von) als Protokoll und eine Liste `effekte` für temporäre Stat-Änderungen (`stat`, `wert`, `dauer: 'naechsterKampf' | 'rast' | 'mission'`). Temporäre Effekte verfallen automatisch beim jeweiligen Ereignis (Kampfende, Rast, Missionsende). Dauerhafte Punkte landen in den Charakterwerten. Grundformel aus Abschnitt 3.3 bleibt: `Gesamt = Volk + Klasse + Skillpunkte + dauerhafte Boni + temporäre Effekte`.
- **Sync**: Die Spielleitung schreibt die Belohnung in die Charakter-Datei des Empfängers (`dnd/charaktere/<id>.json`) mit Zusammenführen pro Eintrag (Vereinigung der Listen nach id), damit sie sich nicht mit Änderungen des Spielers überschneidet.
- **Umsetzung**: Datenmodell und Rechenregeln ab Phase 2 (Charakter), EP-Vergabe in Phase 4 (Erkundung), Gegenstände in Phase 6 (Inventar), Effekt-Ablauf „nächster Kampf“ in Phase 5 (Kampf).
