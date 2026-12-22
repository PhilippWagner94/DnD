# Mission 1: Die stumme Glocke – Skript für die Spielleitung

Für 3–5 Spieler, Start auf Level 1, Dauer grob ein bis zwei Abende. Die Texte zum Vorlesen, Proben und Knöpfe stehen in der App (Pult);
hier stehen Hintergrund, Ablauf und alle Folgen auf einen Blick. Daten: `app/src/data/missionen/glocke.ts` (beides zusammen pflegen).

**Achtung, komplett verspoilert. Nur für die Spielleitung.**

## Worum es wirklich geht
Vor hundert Jahren hungerte Hollergrund. Um den Wald roden zu können, brachen die Gründer dem Hollerkönig, dem Hüter des Waldes, das halbe
Geweih ab und gossen es in eine Glocke. Der Klöppel ist der Kern davon. Jedes Läuten zwingt den König in denselben Albtraum, und all diese
Albträume haben sich im Klöppel gesammelt: der Glockenschatten.

Runa, die Enkelin des Glöckners, hört das Weinen unter dem Klang. Sie stiehlt den Klöppel, um ihn zurückzugeben. Krall von der Krähenbande
verspricht Hilfe, betrügt sie und will ihn an eine Frau in Grau verkaufen, die Glocken sammelt. Ohne Läuten wird der König wach, und sein
schlechter Traum läuft als Nebel, Wichte und Wölfe durchs Tal.

**Es gibt keinen Bösewicht im Dorf.** Die Frage der Mission ist: Wie viel Unrecht nimmt man hin, damit es einem gut geht?

## Figuren
| Name | Wer | Wie spielen |
|---|---|---|
| Berta Hollin | Bürgermeisterin | praktisch, trocken, hat Angst und zeigt sie nicht |
| Odo | Glöckner, Runas Großvater | leise, schuldbewusst, redet nur, wenn man ihn lässt |
| Runa | Anfang zwanzig, hört die Glocke | trotzig, müde, meint es ernst |
| Josk | Händler | redet zu viel, vergisst nichts |
| Krall | Anführer der Krähenbande | großes Maul, bis es ernst wird |
| Hollerkönig | Hirsch, größer als ein Haus | langsam, uralt, eher traurig als wütend |
| Frau in Grau | taucht nur als Erwähnung auf | Aufhänger für Mission 2 |

## Ablauf
```mermaid
flowchart TD
  A[Karren im Hohlweg] --> B[Erntefest] --> C[Die Stille] --> K1[[Kampf 1: Rübenfeld]]
  K1 --> D[Der Auftrag] --> E[Glockenturm]
  E -->|Krähenfeder| F[Alte Mühle]
  E -->|Stiefelspuren| G[Pfad im Nebel]
  F -->|List| FL[Hintertür]
  F -->|Tür eintreten| K2a[[Kampf 2a: Mühle]]
  FL -->|klappt| R
  FL -->|geht schief| K2a
  G --> K2b[[Kampf 2b: Nebelwölfe]]
  K2a --> R[Runa]
  K2b --> R
  R --> V((Rennen: Nebelranken)) --> KR[Krall]
  KR --> T((Rätsel: Tor der Stimmen)) --> W((Labyrinth: Wurzelhallen)) --> K3[[Kampf 3: Moosgolem]]
  K3 --> Q[Die Quelle] --> H[Hollerkönig]
  H -->|läuten| K4a[[Kampf 4a: Hollerkönig]]
  H -->|zerbrechen| K4b[[Kampf 4b: Glockenschatten]]
  H -->|verhandeln| P[Pakt]
  P -->|gelingt| K4b
  P -->|scheitert| K4a
  K4a --> E1[Ende: Gebunden]
  K4b --> E2[Ende: Frei]
  K4b --> E3[Ende: Pakt]
  E1 --> Z[Was bleibt]
  E2 --> Z
  E3 --> Z
```
Je Durchgang 3–4 Kämpfe (sechs sind gebaut), ein Rennen, ein Rätsel, ein Labyrinth. Wer die Mühle mit List löst, spart einen Kampf.

## Entscheidungen und Folgen
| Szene | Entscheidung | Sofort | Später |
|---|---|---|---|
| Hohlweg | Josk helfen | +5 EP | 2 Heiltränke bei „Der Auftrag“ |
| | vorbeigehen | – | Josk lästert, keine Tränke |
| Stille | erst die Leute retten | +10 EP | ein Wicht mehr in Kampf 1, Odo ist offener |
| | sofort kämpfen | – | Müllerjunge verletzt, bleibt im Nachspiel |
| Auftrag | umsonst helfen | +10 EP, +5 Leben | Ehrenplatz im Nachspiel |
| | Lohn verlangen | je eine Lederkappe | kühler Abschied |
| Turm | Odo Zeit lassen | +10 EP, Wahrheit über das Geweih | Pakt (Charisma) um 4 leichter |
| | Odo unter Druck | Hinweis auf die Mühle | Runa nimmt es übel |
| Nebelpfad | Proviant opfern | alle Ausdauer −1 | ein Wolf weniger |
| | Fackeln | – | Wölfe mit 20 % weniger Leben |
| Mühle | List klappt | kein Kampf, 45 EP | – |
| | List scheitert | – | ein Räuber mehr |
| Runa | vertrauen | +10 EP | Tipp am Rätseltor, Pakt um 4 leichter |
| | heimschicken | +6 Leben, je ein Quellwasser | versöhnt sich mit Odo |
| | fesseln | je ein Heiltrank | Pakt um 4 schwerer, ein Wicht mehr beim König |
| Krall | losschneiden | −2 Leben, +15 EP, Krähendolch | Golem und Wichte mit 20 % weniger Leben |
| | liegen lassen | – | Krall kämpft in Kampf 3 gegen euch |
| Quelle | trinken | voll geheilt | – |
| | abfüllen | +10 Leben | je ein Quellwasser |
| | etwas opfern | +10 EP, +6 Leben | Pakt um 4 leichter |
| König | läuten / zerbrechen / verhandeln | bestimmt Kampf 4 | bestimmt das Ende |

Der Pakt braucht Charisma oder Glauben 16. Mit Runa, Odo und Quelle sinkt Charisma bis auf 8. Gute Argumente am Tisch geben Vorteil.
Die App rechnet das alles mit: Gegnerzahl, Leben, Schwierigkeit und Zusatztexte ändern sich von selbst.

## Drei Enden
- **Gebunden:** Dorf sicher, der König leidet weiter. Beute: Glockenhammer. Er kann in einer späteren Mission aufwachen.
- **Frei:** Der Wald holt sich das Tal, das Dorf muss umziehen. Beute: Geweihbogen. Der König schuldet euch etwas.
- **Pakt:** Dorf und Wald teilen sich das Tal. Beute: Hollerkranz, 10 EP mehr. Braucht gute Entscheidungen.

## Kämpfe
Gegnerzahlen für 3 / 4 / 5 Spieler, ohne Änderungen durch Entscheidungen.

| Kampf | Gegner | Siege (Simulation) | Runden |
|---|---|---|---|
| 1 Rübenfeld | 4 / 5 / 7 Wurzelwichte | 100 % | 3 |
| 2a Mühle | 2+1 / 3+2 / 3+3 Räuber (Nah + Fern) | 98–100 % | 4–5 |
| 2b Nebelwölfe | 3 / 5 / 6 Nebelwölfe | 100 % | 3 |
| 3 Moosgolem | Golem + 3 / 5 / 7 Wichte | 98–100 % | 6–7 |
| 4a Hollerkönig | König + 3 / 5 / 7 Wichte | 83 / 93 / 99 % | 6–8 |
| 4b Glockenschatten | Schatten + 3 / 5 / 7 Wichte | 88 / 95 / 99 % | 6–8 |

Golem, König und Schatten haben je Spieler über drei 30 % mehr Leben. Simulation: je 1000 Durchgänge mit zufälligen Helden und Entscheidungen
(`SIM=1 npx vitest run src/lib/simulation.test.ts` in `app/`). Die simulierten Helden nutzen weder Umgebung noch Absprachen, dafür stimmen
Labyrinth und Rätsel dort nur ungefähr. Verlieren ist nie das Ende: Im Pult steht bei jedem Kampf, wie es weitergeht.

**Zu leicht oder zu schwer?** Im Kampf eine Figur antippen und ihr Leben ändern, oder über Team → Heilen helfen.

## Beute
Mühle: Wurfaxt, Dietrich · Wölfe: Wolfshaube · Wurzelhallen: Falkenamulett, Buch der Ranken · Golem: Herzstein · dazu die Beute der Enden.
Vergibst du im Pult mit „Vergeben“; mehr fertige Gegenstände findest du unter Belohnen → Gegenstand.

## Level
Vor Kampf 2 Level 1, beim Golem Level 2–3, im Finale Level 3, am Ende etwa Level 4. Die EP der Szenen vergibst du mit „Vergeben“.

## Ausblick auf Mission 2
Sieben Glocken, eine ist durchgestrichen: „Danke für die erste.“ Unter jeder schläft etwas, und die Frau in Grau ist schneller als ihr.
