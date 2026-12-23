import type { Mission } from './typen';

// Mission 1 „Die stumme Glocke“ (22.12.2026), erste echte Mission nach dem Tutorial „Sudeki“.
// Skript mit Hintergrund, Ablaufplan, Entscheidungen und Kampfwerten: docs/MISSION-1.md. Beides zusammen pflegen.
// Entscheidungen setzen Merker; spätere Szenen reagieren darauf (`wenn`, `leichter`).

export const GLOCKE: Mission = {
  id: 'glocke',
  version: 1,
  nummer: 1,
  titel: 'Die stumme Glocke',
  untertitel: 'Was unter dem Wald schläft',
  beschreibung:
    'Seit hundert Jahren läutet in Hollergrund jeden Abend die Alte Marthe. Heute schweigt sie. Aus den Feldern kriecht der Nebel, und etwas unter dem Wald beginnt sich zu regen.',
  spieler: { min: 3, max: 5 },
  neustart: true,
  startSzene: 'ankunft',
  szenen: [
    // ---------- Akt 1: Das Dorf ----------
    {
      id: 'ankunft',
      gebiet: 'wald',
      bild: 'szene-huegel',
      titel: 'Der Karren im Hohlweg',
      typ: 'gespraech',
      vorlesetext:
        'Spätherbst. Der Hohlweg nach Hollergrund ist ein einziger Schlammgraben, und mittendrin steckt ein Händlerkarren bis zur Achse fest. Der Händler, ein runder Mann namens Josk, redet abwechselnd auf sein Maultier und auf die Götter ein. Hinter ihm stauen sich die Reisenden, und das seid ihr. Weiter unten im Tal steigt Rauch auf, es riecht nach Bratäpfeln: das Erntefest. Ihr kennt euch noch nicht. Wer seid ihr, und was treibt euch in dieses Dorf am Ende der Straße?',
      folgeszenen: ['fest'],
      regeln: ['Jede Figur stellt sich mit zwei, drei Sätzen vor: Name, Aussehen, warum Hollergrund?', 'Danach entscheidet die Gruppe, was mit Josk passiert.'],
      entscheidungen: [
        {
          id: 'josk',
          frage: 'Josk steckt fest. Was tut ihr?',
          optionen: [
            {
              merker: 'josk-geholfen',
              text: 'Anpacken und den Karren herausziehen',
              ergebnis: 'Mit einem Schmatzen kommt der Karren frei. Ihr seid schlammig bis zu den Knien, aber Josk strahlt. „Das vergesse ich euch nicht!“',
              ep: 5,
              vorschau: 'Josk revanchiert sich in „Der Auftrag“ mit Heiltränken.',
            },
            {
              merker: 'josk-stehen',
              text: 'Vorbeigehen, das Fest wartet',
              ergebnis: 'Ihr drückt euch am Karren vorbei. Josk ruft euch etwas nach, das ihr lieber nicht verstanden habt.',
              vorschau: 'Keine Heiltränke, und Josk erzählt es im Dorf herum.',
            },
          ],
        },
      ],
    },
    {
      id: 'fest',
      gebiet: 'dorf',
      bild: 'szene-hollergrund',
      titel: 'Das Erntefest',
      typ: 'erkundung',
      vorlesetext:
        'Hollergrund ist kleiner, als der Lärm vermuten ließ: zwei Dutzend Häuser, ein Brunnen, ein schiefer Glockenturm. Zwischen den Buden hängen Lichterketten aus ausgehöhlten Rüben. Es gibt Holundersaft, der eindeutig kein Saft mehr ist. Eine alte Frau drückt euch Bratäpfel in die Hand. „Bleibt bis zum Läuten“, sagt sie. „Das ist das Schönste am ganzen Tag.“',
      folgeszenen: ['stille'],
      regeln: ['Jede Figur darf sich eine Sache aussuchen (Proben unten). Kurz halten, hier geht es ums Kennenlernen.'],
      proben: [
        {
          stat: 'staerke',
          schwierigkeit: 12,
          wofuer: 'Armdrücken gegen die Schmiedin',
          erfolg: 'Die Schmiedin schaut auf ihren Arm, dann auf dich. „Noch mal.“ Das halbe Dorf klopft dir auf die Schulter.',
          misserfolg: 'Dein Arm knallt auf den Tisch, und der Tisch gewinnt auch noch.',
          folgen: [{ text: 'Verdrehter Arm', stat: 'staerke', wert: -1 }],
        },
        {
          stat: 'charisma',
          schwierigkeit: 12,
          wofuer: 'Am Feuer eine Geschichte erzählen',
          erfolg: 'Erst lachen die Kinder, dann alle. Jemand flüstert dir zu: „So eine Geschichte hat hier zuletzt Runa erzählt, die Enkelin vom Glöckner.“',
          misserfolg: 'Die Pointe stirbt einen langsamen Tod. Ein Kind fängt an zu weinen.',
        },
        {
          stat: 'geschick',
          schwierigkeit: 12,
          wofuer: 'Hufeisen werfen',
          erfolg: 'Drei Würfe, drei Treffer. Du gewinnst eine Kette aus Holunderholz.',
          misserfolg: 'Das Hufeisen trifft. Leider den Bürgermeisterinnenhut.',
        },
        {
          stat: 'wahrnehmung',
          schwierigkeit: 12,
          wofuer: 'Die Leute beobachten',
          erfolg: 'Am Rand steht ein Mann mit einer Krähenfeder am Hut. Er trinkt nicht, er schaut nur immer wieder zum Turm. Als du blinzelst, ist er weg.',
          misserfolg: 'Du siehst vor allem Bratäpfel.',
        },
      ],
      belohnung: { ep: 10, text: 'Für alle, die mitgefeiert haben' },
      geheim: 'Der Mann mit der Feder gehört zur Krähenbande. Der Klöppel ist da schon gestohlen.',
    },
    {
      id: 'stille',
      gebiet: 'dorf',
      bild: 'szene-hollergrund',
      titel: 'Die Stille',
      typ: 'ereignis',
      vorlesetext:
        'Die Sonne berührt den Waldrand. Die Musik hört auf, alle drehen sich zum Turm. Hüte werden abgenommen. Ihr seht, wie das Seil sich spannt, wie die große Glocke schwingt, einmal, zweimal. Kein Ton. In die Stille hinein sagt ein Kind: „Warum singt die Marthe nicht?“ Dann kommt der Nebel. Er rollt nicht vom Fluss herauf, er steigt aus den Äckern, und in ihm bewegt sich etwas auf vielen kleinen Füßen.',
      folgeszenen: ['kampf-feld'],
      proben: [
        {
          stat: 'initiative',
          schwierigkeit: 12,
          wofuer: 'Rechtzeitig reagieren',
          erfolg: 'Du reißt jemanden zurück, bevor eine Wurzelhand nach seinem Knöchel greift.',
          misserfolg: 'Etwas packt dich am Bein und reißt dich zu Boden.',
          folgen: [{ text: 'Von Wurzeln umgerissen', leben: 2 }],
        },
        {
          stat: 'glauben',
          schwierigkeit: 12,
          wofuer: 'Spüren, was da kommt',
          erfolg: 'Kein Hass. Eher so, als würde jemand im Schlaf um sich schlagen.',
          misserfolg: 'Du spürst nur, dass dir kalt wird.',
        },
      ],
      entscheidungen: [
        {
          id: 'schutz',
          frage: 'Die Leute laufen durcheinander. Was zuerst?',
          optionen: [
            {
              merker: 'leute-gerettet',
              text: 'Erst alle in den Turm bringen, dann kämpfen',
              ergebnis: 'Ihr schiebt, tragt und brüllt, bis die Turmtür hinter dem Letzten zufällt. Dafür sind die Dinger im Nebel jetzt mehr geworden.',
              ep: 10,
              vorschau: 'Ein Wurzelwicht mehr im Kampf. Das Dorf vertraut euch, Odo redet leichter.',
            },
            {
              merker: 'sofort-kampf',
              text: 'Sofort dazwischengehen',
              ergebnis: 'Ihr werft euch in den Nebel, bevor er den Platz erreicht. Hinter euch schreit jemand auf: Der Müllerjunge hat es nicht mehr geschafft und ist verletzt.',
              vorschau: 'Weniger Gegner, aber der verletzte Müllerjunge kommt im Nachspiel wieder vor.',
            },
          ],
        },
      ],
    },
    {
      id: 'kampf-feld',
      gebiet: 'dorf',
      bild: 'szene-hollergrund',
      boden: 'erde',
      titel: 'Kampf im Rübenfeld',
      typ: 'kampf',
      vorlesetext:
        'Sie reichen euch bis zur Hüfte: Knäuel aus Wurzeln und nasser Erde, mit Löchern, wo Augen sein sollten. Wurzelwichte. Sie geben keinen Laut von sich, nur das Knarren von Holz ist zu hören. Dann stürmen sie los.',
      folgeszenen: ['auftrag'],
      gegner: [{ gegner: 'wurzelwicht', anzahl: 4, mehrAb: [1, 3], hinweis: 'schwach, kommen als Schar; Feuer tut ihnen weh' }],
      wenn: [{ merker: 'leute-gerettet', text: 'Aus dem Turmfenster leuchten euch die Dorfbewohner mit Laternen. Einer der Wichte war schon an der Tür.', gegner: [{ gegner: 'wurzelwicht', plus: 1 }] }],
      regeln: ['Umgebung: Rübenlaterne werfen (Geschick 12) → 3 Schaden an einem Wicht. Heuwagen umkippen (Stärke 12) → sperrt einen Weg.'],
      niederlage: 'Der Nebel zieht sich mit dem Mondaufgang zurück. Ihr wacht im Turm auf, jede Figur mit 5 Leben, und der Vorratsspeicher ist zerstört. Weiter mit „Der Auftrag“.',
    },
    {
      id: 'auftrag',
      gebiet: 'dorf',
      bild: 'szene-hollergrund',
      titel: 'Der Auftrag',
      typ: 'gespraech',
      vorlesetext:
        'Als der letzte Wicht zu Erde zerfällt, zieht sich der Nebel an den Waldrand zurück. Dort bleibt er stehen und wartet. Bürgermeisterin Berta Hollin, der Hut schief, die Stimme fest, bittet euch in ihre Stube. „Der Klöppel ist weg“, sagt sie. „Aus der Glocke gestohlen, letzte Nacht. Meine Großmutter hat immer gesagt: Solange die Marthe läutet, schläft der Wald. Ich habe das für ein Märchen gehalten.“ Sie sieht aus dem Fenster. „Bringt ihn zurück. Bitte. Morgen Abend kommt der Nebel wieder.“',
      folgeszenen: ['glockenturm'],
      wenn: [
        { merker: 'josk-geholfen', text: 'An der Tür räuspert sich Josk und drückt euch ein Kästchen in die Hand: „Für die Leute, die im Schlamm nicht vorbeigegangen sind.“', gegenstaende: ['Heiltrank', 'Heiltrank'] },
        { merker: 'josk-stehen', text: 'Josk steht in der Ecke und murmelt etwas von „feinen Herrschaften, die an einem vorbeigehen“.' },
        { merker: 'sofort-kampf', text: 'Nebenan wird der Müllerjunge verbunden. Berta sagt nichts dazu. Das ist schlimmer, als wenn sie etwas sagen würde.' },
      ],
      entscheidungen: [
        {
          id: 'lohn',
          frage: 'Was verlangt ihr dafür?',
          optionen: [
            {
              merker: 'lohn-ehre',
              text: 'Nichts. Wir helfen auch so.',
              ergebnis: 'Berta setzt sich. Zum ersten Mal an diesem Abend. „Dann seid ihr heute Nacht Gäste, keine Söldner.“ Es gibt Suppe, Decken und ein Dach.',
              ep: 10,
              heilen: 5,
              vorschau: '+5 Leben für alle. Das Dorf erinnert sich im Nachspiel daran.',
            },
            {
              merker: 'lohn-gold',
              text: 'Eine ordentliche Bezahlung',
              ergebnis: 'Berta nickt langsam und legt eine Anzahlung auf den Tisch, dazu die Schlüssel zur Waffenkammer. Viel ist nicht drin. Aber der Helm passt.',
              gegenstaende: ['Lederkappe'],
              vorschau: 'Jede Figur bekommt eine Lederkappe (Rüstung 1).',
            },
          ],
        },
      ],
      geheim: 'Berta weiß wirklich nichts Genaues. Wer die Wahrheit kennt, ist Odo, der Glöckner.',
    },
    {
      id: 'glockenturm',
      gebiet: 'dorf',
      bild: 'szene-glockenturm',
      titel: 'Im Glockenturm',
      typ: 'erkundung',
      vorlesetext:
        'Einundneunzig Stufen. Oben hängt die Alte Marthe, größer als ein Pferd, grün vom Alter. Rund um den Rand läuft eine Schrift, die niemand mehr lesen kann, und dazwischen ein eingegossenes Hirschgeweih. Wo der Klöppel hing, baumelt ein sauber durchgeschnittener Riemen. Auf einem Hocker sitzt Odo, der Glöckner, und starrt auf seine Hände.',
      folgeszenen: ['muehle', 'waldpfad'],
      proben: [
        {
          stat: 'wahrnehmung',
          schwierigkeit: 12,
          wofuer: 'Spuren suchen',
          erfolg: 'Zwei Spuren. Kleine Stiefel, sehr sicher auf der Treppe: Die kannten den Weg. Und eine schwarze Krähenfeder am Fenster.',
          misserfolg: 'Im Staub sind schon zu viele Leute herumgelaufen. Nur eine Krähenfeder am Fenster fällt dir auf.',
        },
        {
          stat: 'intelligenz',
          schwierigkeit: 12,
          wofuer: 'Glocke und Inschrift untersuchen',
          erfolg: '„Schlaf, König, schlaf.“ Und am Riemen klebt Silberstaub, darunter etwas wie Horn. Der Klöppel ist kein Metall.',
          misserfolg: 'Alte Zeichen. Ein Hirsch. Mehr gibt sie nicht her.',
        },
        {
          stat: 'geschick',
          schwierigkeit: 12,
          wofuer: 'Außen am Turm zum Fenster klettern',
          erfolg: 'Von hier siehst du es: Am alten Mühlrad brennt Licht. In der Mühle wohnt seit Jahren niemand mehr.',
          misserfolg: 'Ein Ziegel löst sich, und du gleich mit.',
          folgen: [{ text: 'Vom Turmdach abgerutscht', leben: 3 }],
        },
      ],
      wenn: [
        { merker: 'leute-gerettet', text: 'Odo hebt den Kopf. „Ihr habt meine Nachbarn die Treppe hochgetragen. Setzt euch.“' },
      ],
      entscheidungen: [
        {
          id: 'odo',
          frage: 'Odo verschweigt etwas. Wie geht ihr mit ihm um?',
          optionen: [
            {
              merker: 'odo-gut',
              text: 'Ihm Zeit lassen und zuhören',
              ergebnis:
                'Nach einer langen Weile sagt er: „Meine Enkelin Runa. Sie hört die Glocke anders als wir. Sie sagt, die Marthe singt nicht, sie droht. Dass darunter einer weint.“ Er wischt sich die Augen. „Der Klöppel ist aus einem Geweih. Aus seinem Geweih.“',
              ep: 10,
              vorschau: 'Die Gruppe kennt die Wahrheit über den Klöppel. Verhandeln mit dem Hollerkönig wird später leichter.',
            },
            {
              merker: 'odo-druck',
              text: 'Ihn unter Druck setzen',
              ergebnis: 'Odo zuckt zusammen. „Die Krähen! Die Krähenbande, in der alten Mühle! Drei, vier Leute, mehr weiß ich nicht!“ Er hält sich am Hocker fest. Dass er etwas weglässt, sieht man ihm an.',
              vorschau: 'Schnelle Auskunft über die Mühle, aber er verschweigt Runa und das Geweih.',
            },
          ],
        },
      ],
      wahl: [
        { text: 'Der Krähenfeder nach zur alten Mühle', ziel: 'muehle', vorschau: 'Kampf oder List gegen die Krähenbande' },
        { text: 'Den kleinen Stiefelspuren nach in den Wald', ziel: 'waldpfad', vorschau: 'Kampf gegen Nebelwölfe' },
      ],
    },

    // ---------- Akt 2: Die Spur ----------
    {
      id: 'muehle',
      gebiet: 'dorf',
      bild: 'szene-huegel',
      titel: 'Die alte Mühle',
      typ: 'erkundung',
      vorlesetext:
        'Das Mühlrad steht seit Jahren still, aber aus den Ritzen der Fensterläden fällt Licht. Drinnen lacht jemand. Über der Tür hängt eine tote Krähe als Zeichen: besetzt. Ihr hört Würfel klappern, und unter den Stimmen noch etwas anderes. Jemand klopft von innen gegen Holz. Dreimal kurz, Pause, dreimal kurz.',
      folgeszenen: ['muehle-list', 'kampf-muehle'],
      proben: [
        {
          stat: 'wahrnehmung',
          schwierigkeit: 12,
          wofuer: 'Durch die Ritzen spähen',
          erfolg: 'Ein paar Räuber beim Würfeln, die Armbrust lehnt an der Wand. Das Klopfen kommt aus der Kornkiste.',
          misserfolg: 'Du siehst nur Mehlstaub, und jetzt musst du niesen.',
        },
      ],
      wahl: [
        { text: 'Mit List hinein', ziel: 'muehle-list', vorschau: 'Kann den Kampf ersparen. Geht es schief, sind sie gewarnt.' },
        { text: 'Tür eintreten', ziel: 'kampf-muehle', vorschau: 'Direkter Kampf' },
      ],
    },
    {
      id: 'muehle-list',
      gebiet: 'dorf',
      bild: 'szene-huegel',
      titel: 'Durch die Hintertür',
      typ: 'ereignis',
      vorlesetext:
        'Es gibt eine Luke zum Mühlgraben, halb verfault, und es gibt den Vordereingang mit einem gelangweilten Wächter. Beides könnte klappen. Beides könnte sehr schiefgehen. Wie macht ihr es?',
      folgeszenen: ['runa', 'kampf-muehle'],
      regeln: ['Die Gruppe wählt eine der Proben, alle Beteiligten würfeln. Gelingt es mindestens der Hälfte, klappt der Plan.'],
      proben: [
        {
          stat: 'geschick',
          schwierigkeit: 12,
          wofuer: 'Durch die Luke schleichen',
          erfolg: 'Wie Schatten. Ihr hebt die Kornkiste an und tragt sie hinaus, während drinnen einer „Sechserpasch!“ brüllt.',
          misserfolg: 'Die Luke knarrt. Die Würfel verstummen.',
        },
        {
          stat: 'charisma',
          schwierigkeit: 12,
          wofuer: 'Sich als Käufer des Klöppels ausgeben',
          erfolg: '„Na endlich!“, sagt der Wächter. „Krall ist schon voraus. Nehmt die Kleine gleich mit, die nervt.“',
          misserfolg: '„Käufer? Der Käufer ist eine Frau, du Rübe.“ Er greift zum Messer.',
        },
      ],
      belohnung: { ep: 45, text: 'Wenn der Plan klappt (so viel wie der Kampf)' },
      wahl: [
        { text: 'Der Plan klappt', ziel: 'runa', merker: 'muehle-list', vorschau: 'Kein Kampf' },
        { text: 'Der Plan geht schief', ziel: 'kampf-muehle', merker: 'list-gescheitert', vorschau: 'Kampf, alle Räuber auf den Beinen (einer mehr)' },
      ],
    },
    {
      id: 'kampf-muehle',
      gebiet: 'dorf',
      bild: 'szene-huegel',
      boden: 'planken',
      titel: 'Kampf in der Mühle',
      typ: 'kampf',
      vorlesetext:
        'Stühle fliegen, Mehl wirbelt auf. „Krähen!“, brüllt einer und reißt seine Klinge hoch. Ein anderer springt hinter die Mahlsteine und spannt die Armbrust. Durch die Hintertür hört ihr noch ein Pferd davongaloppieren.',
      folgeszenen: ['runa'],
      gegner: [
        { gegner: 'raeuber_nahkampf', anzahl: 2, mehrAb: [1, 1], hinweis: 'gehen direkt drauf' },
        { gegner: 'raeuber_fernkampf', anzahl: 1, mehrAb: [1, 2], hinweis: 'bleibt in Deckung und schießt' },
      ],
      belohnung: { gegenstaende: ['Wurfaxt', 'Dietrich'], text: 'Beute der Krähen' },
      wenn: [{ merker: 'list-gescheitert', text: 'Sie haben auf euch gewartet. Alle.', gegner: [{ gegner: 'raeuber_nahkampf', plus: 1 }] }],
      regeln: ['Umgebung: Mehlsack zerschlagen (Geschick 12) → alle Räuber haben bis zum nächsten Zug Nachteil. Mahlstein lösen (Stärke 16) → 8 Schaden an einem Räuber.'],
      niederlage: 'Die Krähen nehmen euch die Tränke ab und verschwinden. Ihr wacht mit je 5 Leben auf, die Kornkiste steht noch da. Weiter mit „Runa“.',
      geheim: 'Der Reiter ist Krall, der Anführer, mit dem Klöppel. Er ist nicht einzuholen, das kommt später.',
    },
    {
      id: 'waldpfad',
      gebiet: 'wald',
      bild: 'szene-nebelwald',
      titel: 'Der Pfad im Nebel',
      typ: 'erkundung',
      vorlesetext:
        'Unter den Bäumen ist der Nebel so dicht, dass eure Laternen nur noch gelbe Flecken sind. Die kleinen Stiefelspuren laufen geradeaus, dann rennen sie. Dann sind da auf einmal noch andere Spuren. Viele. Links von euch heult es. Rechts antwortet etwas.',
      folgeszenen: ['kampf-woelfe'],
      proben: [
        {
          stat: 'wahrnehmung',
          schwierigkeit: 12,
          wofuer: 'Der Spur folgen',
          erfolg: 'Hier ist sie auf einen Baum geklettert. Und da oben sitzt sie noch und legt einen Finger an die Lippen.',
          misserfolg: 'Du folgst der Spur mitten in einen Dornbusch.',
          folgen: [{ text: 'Im Dornbusch gelandet', leben: 2 }],
        },
        {
          stat: 'glauben',
          schwierigkeit: 12,
          wofuer: 'Den Nebel deuten',
          erfolg: 'Diese Wölfe sind nicht aus Fleisch. Jemand träumt sie.',
          misserfolg: 'Nebel ist Nebel. Und er kommt näher.',
        },
      ],
      entscheidungen: [
        {
          id: 'woelfe',
          frage: 'Die Wölfe kreisen euch ein. Wie bereitet ihr euch vor?',
          optionen: [
            {
              merker: 'woelfe-gelockt',
              text: 'Den ganzen Proviant wegwerfen, um sie abzulenken',
              ergebnis: 'Einer der Schatten löst sich aus dem Kreis und folgt dem Geruch. Bleiben noch die anderen. Und ein leerer Magen.',
              folgen: [{ text: 'Mit leerem Magen unterwegs', stat: 'ausdauer', wert: -1 }],
              vorschau: 'Ein Wolf weniger, aber alle haben Ausdauer −1 bis nach dem Kampf.',
            },
            {
              merker: 'woelfe-feuer',
              text: 'Fackeln anzünden und Rücken an Rücken stellen',
              ergebnis: 'Im Feuerschein werden die Wölfe dünner, fast durchsichtig. Aber jetzt wissen sie genau, wo ihr seid.',
              vorschau: 'Alle Wölfe starten mit 20 % weniger Leben.',
            },
          ],
        },
      ],
    },
    {
      id: 'kampf-woelfe',
      gebiet: 'wald',
      bild: 'szene-nebelwald',
      boden: 'gras',
      titel: 'Die Nebelwölfe',
      typ: 'kampf',
      vorlesetext:
        'Sie kommen ohne einen Laut. Wölfe, so groß wie Kälber, und wo das Fell aufhört, fängt der Nebel an. Ihre Augen leuchten in einem kranken Grün. Der erste springt.',
      folgeszenen: ['runa'],
      gegner: [{ gegner: 'nebelwolf', anzahl: 3, mehrAb: [2, 3], hinweis: 'schnell, stürzen sich auf Einzelne; schwach gegen Licht' }],
      wenn: [
        { merker: 'woelfe-gelockt', text: 'Einer fehlt. Irgendwo im Unterholz schmatzt es.', gegner: [{ gegner: 'nebelwolf', plus: -1 }] },
        { merker: 'woelfe-feuer', text: 'Eure Fackeln brennen Löcher in sie hinein.', gegnerLeben: -20 },
      ],
      regeln: ['Umgebung: Auf einen Baum klettern (Geschick 12) → Wölfe erreichen dich erst, wenn du angreifst. Fackel schwenken (Glauben 12) → ein Wolf weicht 2 Felder zurück.'],
      belohnung: { gegenstaende: ['Wolfshaube'], text: 'Bleibt im Laub liegen, als der Nebel verweht' },
      niederlage: 'Runa springt vom Baum und singt. Die Wölfe lösen sich auf, sie hat euch gerettet. Jede Figur steht mit 5 Leben auf. Weiter mit „Runa“.',
    },
    {
      id: 'runa',
      gebiet: 'wald',
      bild: 'szene-nebelwald',
      titel: 'Runa',
      typ: 'gespraech',
      vorlesetext:
        'Runa ist Anfang zwanzig, dünn, voller Kratzer, und sie sieht euch an, als müsstet ihr euch erklären und nicht sie. „Ja, ich habe den Klöppel genommen. Ich wollte ihn zurückbringen. Dahin, wo er hingehört.“ Sie schluckt. „Unter dem Wald liegt der Hollerkönig. Unsere Urgroßeltern haben ihm das Geweih abgebrochen und in die Glocke gegossen, damit er schläft und sie roden konnten. Seit hundert Jahren zwingen wir ihn jeden Abend in denselben Albtraum. Ich höre ihn weinen.“ Dann leiser: „Krall von den Krähen hat versprochen, mir zu helfen. Er hat gelogen. Er will ihn verkaufen und reitet zur alten Brücke.“',
      folgeszenen: ['verfolgung'],
      proben: [
        {
          stat: 'charisma',
          schwierigkeit: 12,
          wofuer: 'Heraushören, ob sie die Wahrheit sagt',
          erfolg: 'Jedes Wort. Und sie hat große Angst, dass ihr ihr nicht glaubt.',
          misserfolg: 'Schwer zu sagen. Sie weicht deinem Blick aus.',
        },
      ],
      wenn: [
        { merker: 'odo-gut', text: '„Großvater hat es euch erzählt?“ Zum ersten Mal lächelt sie. „Dann glaubt er mir doch.“' },
        { merker: 'odo-druck', text: '„Ihr habt Großvater angeschrien“, sagt sie. „Das hört man bis in den Wald.“' },
      ],
      entscheidungen: [
        {
          id: 'runa',
          frage: 'Was macht ihr mit Runa?',
          optionen: [
            {
              merker: 'runa-vertraut',
              text: 'Ihr glauben und sie mitnehmen',
              ergebnis: 'Sie nickt nur, aber ihre Schultern sinken. „Ich kenne seine Lieder. Das kann uns unten helfen.“',
              ep: 10,
              vorschau: 'Hilft am Rätseltor (Tipp) und macht den Pakt mit dem Hollerkönig leichter.',
            },
            {
              merker: 'runa-heim',
              text: 'Sie nach Hause zu Odo schicken',
              ergebnis: 'Sie widerspricht, dann drückt sie euch ihre Tasche in die Hand: Brot, Verbandszeug, zwei Fläschchen. „Dann kommt wenigstens ihr zurück.“',
              heilen: 6,
              gegenstaende: ['Quellwasser'],
              vorschau: '+6 Leben für alle und je ein Quellwasser. Unten fehlt sie euch.',
            },
            {
              merker: 'runa-gefesselt',
              text: 'Sie als Diebin fesseln und dem Dorf übergeben',
              ergebnis: 'Sie wehrt sich nicht. Der Bote, der sie abholt, steckt euch Bertas Dank zu. Hinter euch im Wald wird das Knarren lauter, als hätte jemand zugehört.',
              gegenstaende: ['Heiltrank'],
              vorschau: 'Je ein Heiltrank. Der Hollerkönig nimmt es übel: Verhandeln wird schwerer, sein Kampf härter.',
            },
          ],
        },
      ],
      belohnung: { ep: 20, text: 'Die Wahrheit über die Glocke' },
    },
    {
      id: 'verfolgung',
      gebiet: 'wald',
      bild: 'szene-nebelwald',
      spezial: {
        typ: 'rennen',
        ziel: 80,
        stat: 'geschick',
        boostStat: 'ausdauer',
        was: 'Rennen',
        verfolger: { name: 'Die Nebelranken', symbol: '🌫️', ab: 2, bonus: 2, schaden: 'W4' },
        folgen: [
          { text: 'Die Ranken ziehen euch durchs Unterholz', leben: 4 },
          { text: 'Krall gewinnt Zeit und legt eine Falle an der Brücke', leben: 2, stat: 'initiative', wert: -1 },
        ],
      },
      titel: 'Der Nebel holt auf',
      typ: 'rennen',
      vorlesetext:
        'Hufspuren im Schlamm, frisch. Ihr rennt. Hinter euch kippt der Wald in Weiß: Der Nebel wartet nicht mehr bis zum Abend. Ranken schießen heraus, tasten nach euren Fersen, greifen nach allem, was sich bewegt. Bis zur alten Brücke ist es eine halbe Meile. Lauft!',
      folgeszenen: ['krall'],
      regeln: [
        'Ziel: 80 Punkte. Jede Runde W20 + Geschick/2, einmal Boost mit W6 + Ausdauer.',
        'Ab Runde 2 kommen die Nebelranken mit (W20 + 2). Wer eingeholt wird, nimmt W4 Schaden.',
        'Wer als Erstes ankommt, sieht Krall zuerst und darf bei „Krall“ die erste Probe mit Vorteil würfeln.',
      ],
      belohnung: { ep: 30 },
    },
    {
      id: 'krall',
      gebiet: 'wald',
      bild: 'szene-nebelwald',
      titel: 'Krall',
      typ: 'ereignis',
      vorlesetext:
        'Die Brücke ist noch da. Das Pferd auch, es zittert am ganzen Leib. Krall hängt zwischen zwei Eichen, bis zum Hals in Wurzeln, und sie ziehen sich zu. In der freien Hand hält er den Klöppel, Silber, unter dem es wie Horn schimmert. „Nehmt ihn!“, keucht er. „Nehmt das verfluchte Ding! Aber lasst mich nicht hier!“ Hinter ihm klafft ein Loch im Hang. Steine stehen darum herum wie Zähne.',
      folgeszenen: ['tor'],
      proben: [
        {
          stat: 'staerke',
          schwierigkeit: 12,
          wofuer: 'Die Wurzeln aufbiegen',
          erfolg: 'Es knackt, und zwar die Wurzel, nicht Krall.',
          misserfolg: 'Die Wurzeln merken, dass du da bist.',
          folgen: [{ text: 'Von Dornen aufgerissen', leben: 3 }],
        },
        {
          stat: 'intelligenz',
          schwierigkeit: 12,
          wofuer: 'Krall ausfragen: Wer wollte kaufen?',
          erfolg: '„Eine Frau in Grau. Sie sammelt Glocken. Sieben gibt es, sagt sie, und eine nach der anderen verstummt.“',
          misserfolg: 'Er redet nur noch wirres Zeug.',
        },
      ],
      entscheidungen: [
        {
          id: 'krall',
          frage: 'Der Klöppel gehört euch. Und Krall?',
          optionen: [
            {
              merker: 'krall-gerettet',
              text: 'Ihn losschneiden, auch wenn es wehtut',
              ergebnis: 'Die Wurzeln wehren sich, aber ihr bekommt ihn frei. Krall sitzt im Laub und atmet. „Warum?“, fragt er. Dann zieht er seinen Dolch und reicht ihn euch mit dem Griff voran.',
              ep: 15,
              folgen: [{ text: 'Die Wurzeln schlagen zurück', leben: 2 }],
              vorschau: 'Jede Figur −2 Leben. Krall warnt euch vor dem Moosgolem (startet geschwächt). Den Krähendolch vergibst du unten.',
            },
            {
              merker: 'krall-zurueck',
              text: 'Den Klöppel nehmen und gehen',
              ergebnis: 'Er schreit euch nach. Dann schreit er nicht mehr. Der Wald ist auf einmal sehr still.',
              vorschau: 'Kein Schaden. Aber Krall steht im nächsten Kampf wieder auf, von Wurzeln gelenkt.',
            },
          ],
        },
      ],
      belohnung: { ep: 10, gegenstaende: ['Krähendolch'], text: 'Dolch nur, wenn Krall gerettet wurde' },
    },

    // ---------- Akt 3: Unter dem Wald ----------
    {
      id: 'tor',
      gebiet: 'hoehle',
      bild: 'szene-wurzeltor',
      spezial: {
        typ: 'raetsel',
        frage: 'In den Torstein ist ein Ring aus Zeichen geritzt. Wer die Hand darauflegt, hört Stimmen, und jeder hört etwas anderes. Sagt laut, was ihr hört. Aber der Wald träumt schlecht: Eine der Stimmen lügt.',
        folgen: [
          { text: 'Das Tor nimmt sich Blutzoll und öffnet sich', leben: 3 },
          { text: 'Das Tor öffnet sich, doch die Stimmen bleiben im Kopf', stat: 'intelligenz', wert: -1 },
        ],
      },
      titel: 'Das Tor der Stimmen',
      typ: 'raetsel',
      vorlesetext:
        'Hinter den Steinzähnen führt ein Gang hinab, bis zu einem Tor aus einer einzigen, glatten Steinplatte. Kein Griff, kein Schloss. Als der Klöppel in eure Nähe kommt, beginnt er leise zu summen, und der Stein antwortet.',
      folgeszenen: ['wurzelhallen'],
      wenn: [
        { merker: 'runa-vertraut', text: 'Runa legt das Ohr an den Stein. „Ich kenne die Melodie. Eine Stimme singt falsch.“' },
        { merker: 'runa-vertraut', text: 'Gib im Rätsel den Tipp „Wo wird gelogen?“ frei, das ist Runas Hilfe.', nurSL: true },
      ],
      regeln: ['Scheitern ist kein Ende: Das Tor öffnet sich trotzdem, verlangt aber einen Preis (Konsequenz wählen).'],
      belohnung: { ep: 30 },
    },
    {
      id: 'wurzelhallen',
      gebiet: 'hoehle',
      bild: 'szene-wurzelhallen',
      spezial: {
        typ: 'labyrinth',
        waechter: 'Der Moosgolem',
        stil: 'wurzel',
        folgen: [
          { text: 'Der Golem treibt euch vor sich her', leben: 4 },
          { text: 'Stunden im Dunkeln, der Schlaf zieht an euch', stat: 'ausdauer', wert: -1 },
        ],
      },
      titel: 'Die Wurzelhallen',
      typ: 'erkundung',
      vorlesetext:
        'Dahinter beginnt eine Welt aus Wurzeln. Sie bilden Wände, Bögen, ganze Säle, und zwischen ihnen glimmt Moos in kaltem Grün. Überall liegt etwas Verlorenes: ein Kinderschuh, ein Pflug, eine Laterne von vor hundert Jahren. Der Boden bebt in einem langsamen Takt. Schritte.',
      folgeszenen: ['kampf-golem'],
      regeln: [
        'Reihum führt eine andere Figur: W6 + Wahrnehmung/4 Schritte.',
        'Drei Siegel öffnen die Mitte. Sackgassen beenden den Zug.',
        'Der Moosgolem streift umher und trifft, wer gerade geführt hat (W6).',
      ],
      belohnung: { ep: 30, gegenstaende: ['Falkenamulett', 'Buch der Ranken'], text: 'Verlorene Dinge zwischen den Wurzeln' },
    },
    {
      id: 'kampf-golem',
      gebiet: 'hoehle',
      bild: 'szene-wurzeltor',
      boden: 'stein',
      titel: 'Der Moosgolem',
      typ: 'kampf',
      vorlesetext:
        'Die Schritte hören auf. Was ihr für einen bewachsenen Felsen gehalten habt, richtet sich auf, bis es mit dem Rücken die Decke berührt. Moos, Stein, und in der Brust ein Klumpen, der pocht. Er ist kein Feind. Er ist ein Türsteher, der seit hundert Jahren niemanden durchgelassen hat.',
      folgeszenen: ['quelle'],
      gegner: [
        { gegner: 'moosgolem', anzahl: 1, lebenProSpieler: 30, hinweis: 'langsam, schlägt hart zu; Rüstung 2, schwach gegen Feuer' },
        { gegner: 'wurzelwicht', anzahl: 3, mehrAb: [2, 4], hinweis: 'lenken ab' },
      ],
      wenn: [
        { merker: 'krall-gerettet', text: '„In der Brust!“, hat Krall gesagt. „Da, wo es pocht.“ Ihr wisst, wohin ihr zielen müsst.', gegnerLeben: -20 },
        { merker: 'krall-zurueck', text: 'Neben dem Golem tritt noch jemand aus der Wand. Krall. Seine Augen sind grün, und in seinen Armen stecken Wurzeln statt Knochen.', gegner: [{ gegner: 'raeuber_nahkampf', plus: 1 }] },
      ],
      regeln: ['Umgebung: Leuchtmoos ins Gesicht (Geschick 12) → Golem verliert seinen nächsten Angriff. Wurzelsäule umreißen (Stärke 16) → 8 Schaden.', 'Taktik: Der Golem ist langsam (2 Felder). Abstand halten hilft.'],
      belohnung: { gegenstaende: ['Herzstein'], text: 'Der pochende Klumpen aus seiner Brust' },
      niederlage: 'Der Golem trägt euch vorsichtig vor das Tor zurück und legt euch ab. Jede Figur steht mit 5 Leben auf. Ihr dürft es noch einmal versuchen oder euch für −3 Leben an ihm vorbeischleichen (Geschick 16).',
    },
    {
      id: 'quelle',
      gebiet: 'hoehle',
      bild: 'szene-quelle',
      titel: 'Die Quelle',
      typ: 'erkundung',
      vorlesetext:
        'Hinter dem Golem wird es warm. In einer Mulde steht Wasser, so klar, dass ihr es erst bemerkt, als ihr hineintretet. Holunderblüten treiben darauf, mitten im Spätherbst, tief unter der Erde. Zum ersten Mal seit dem Fest ist nichts zu hören, was euch töten will.',
      folgeszenen: ['herz'],
      regeln: ['Rastpunkt vor dem Finale. Zeit für Gespräche, Ausrüstung, Level-Punkte und Skills.'],
      wenn: [{ merker: 'runa-vertraut', text: 'Runa kniet am Wasser. „Hier hat er früher getrunken“, sagt sie.' }],
      entscheidungen: [
        {
          id: 'quelle',
          frage: 'Was macht ihr mit der Quelle?',
          optionen: [
            {
              merker: 'quelle-getrunken',
              text: 'Trinken, baden, ausruhen',
              ergebnis: 'Die Schrammen schließen sich, die Müdigkeit fällt von euch ab. So gut ging es euch seit Wochen nicht.',
              heilen: 99,
              vorschau: 'Alle voll geheilt.',
            },
            {
              merker: 'quelle-abgefuellt',
              text: 'Einen Schluck nehmen und Flaschen füllen',
              ergebnis: 'Das Wasser glimmt in den Flaschen weiter. Einen Teil davon spürt ihr jetzt schon.',
              heilen: 10,
              gegenstaende: ['Quellwasser'],
              vorschau: '+10 Leben für alle und je ein Quellwasser (+10 Leben) für später.',
            },
            {
              merker: 'quelle-opfer',
              text: 'Nichts nehmen, sondern etwas Eigenes hineinlegen',
              ergebnis: 'Jeder von euch legt etwas ins Wasser, das ihm wichtig ist. Es sinkt nicht. Es treibt zwischen den Blüten, und tief unten holt jemand Luft.',
              ep: 10,
              heilen: 6,
              vorschau: 'Nur +6 Leben, aber der Hollerkönig hat es gespürt: Der Pakt wird leichter.',
            },
          ],
        },
      ],
    },
    {
      id: 'herz',
      gebiet: 'hoehle',
      bild: 'szene-koenigssaal',
      titel: 'Der Hollerkönig',
      typ: 'gespraech',
      vorlesetext:
        'Der letzte Saal ist rund, und ihr steht unter dem Dorf: Durch die Decke hängen die Wurzeln der Festlinde. In der Mitte liegt er. Ein Hirsch, größer als ein Haus, das Fell aus Moos und Rinde. Eine Hälfte seines Geweihs ragt bis zur Decke. Die andere ist abgebrochen. Seine Augen sind offen. „Ihr habt es bei euch“, sagt eine Stimme, die in euren Zähnen vibriert. „Was habt ihr damit vor?“ Der Klöppel in eurer Hand ist auf einmal sehr schwer. Und an ihm hängt etwas Dunkles, wie Rauch, das nicht will, dass ihr antwortet.',
      folgeszenen: ['kampf-koenig', 'kampf-schatten', 'pakt'],
      proben: [
        {
          stat: 'glauben',
          schwierigkeit: 12,
          wofuer: 'Das Dunkle am Klöppel erkennen',
          erfolg: 'Hundert Jahre Albträume. Sie stecken alle da drin, und sie haben Hunger. Wer den Klöppel zerbricht, lässt sie heraus.',
          misserfolg: 'Dir wird schwindlig, mehr nicht.',
        },
        {
          stat: 'intelligenz',
          schwierigkeit: 12,
          wofuer: 'Die drei Wege abwägen',
          erfolg: 'Läuten bindet ihn wieder, dafür müsst ihr ihn bezwingen. Zerbrechen befreit ihn, und den Schatten auch. Oder ihr redet: Ein neuer Vertrag, diesmal einer, den er mit unterschreibt.',
          misserfolg: 'Es gibt mehr als einen Weg hier heraus. Welcher der richtige ist, steht nirgends.',
        },
      ],
      wenn: [
        { merker: 'runa-gefesselt', text: '„Die mich gehört hat, habt ihr gebunden“, sagt der König. „Wie mich.“' },
        { merker: 'quelle-opfer', text: '„Ihr habt mir etwas geschenkt“, sagt er. „Das hat lange niemand getan.“' },
      ],
      wahl: [
        { text: 'Den Klöppel schlagen und ihn wieder in den Schlaf zwingen', ziel: 'kampf-koenig', merker: 'weg-binden', vorschau: 'Kampf gegen den Hollerkönig. Das Dorf ist sicher, der König leidet weiter.' },
        { text: 'Den Klöppel zerbrechen und ihn befreien', ziel: 'kampf-schatten', merker: 'weg-befreien', vorschau: 'Kampf gegen den Glockenschatten. Der Wald holt sich das Tal zurück.' },
        { text: 'Mit ihm verhandeln', ziel: 'pakt', merker: 'weg-pakt', vorschau: 'Schwere Proben, leichter durch gute Entscheidungen. Gelingt es, kämpft er mit euch.' },
      ],
    },
    {
      id: 'pakt',
      gebiet: 'hoehle',
      bild: 'szene-koenigssaal',
      titel: 'Ein neuer Vertrag',
      typ: 'gespraech',
      vorlesetext:
        '„Reden“, wiederholt der Hollerkönig, als müsste er sich erst an das Wort erinnern. „Die Letzten, die mit mir reden wollten, hatten eine Säge dabei.“ Er senkt den Kopf, bis sein Auge so groß vor euch steht wie ein Wagenrad. „Also. Warum sollte ich euch glauben? Und was bekommt der Wald?“',
      folgeszenen: ['kampf-schatten', 'kampf-koenig'],
      regeln: [
        'Lass die Gruppe wirklich verhandeln: Was bieten sie an? Gute Ideen geben Vorteil.',
        'Zwei Figuren würfeln (Wert frei wählbar). Eine gelungene Probe genügt.',
      ],
      proben: [
        {
          stat: 'charisma',
          schwierigkeit: 16,
          wofuer: 'Den König überzeugen',
          erfolg: '„Kein Baum fällt mehr ohne Frage. Und einmal im Jahr legt ihr etwas ins Wasser.“ Er schließt kurz die Augen. „Damit kann ich leben. Damit könnte ich schlafen, wenn ich will. Nicht, weil ich muss.“',
          misserfolg: '„Schöne Worte. Die hatten sie damals auch.“',
          leichter: [
            { merker: 'runa-vertraut', um: 4, weil: 'Runa spricht für euch' },
            { merker: 'odo-gut', um: 4, weil: 'Ihr kennt die Wahrheit von Odo' },
            { merker: 'quelle-opfer', um: 4, weil: 'Ihr habt der Quelle etwas geschenkt' },
            { merker: 'runa-gefesselt', um: -4, weil: 'Ihr habt Runa gefesselt' },
          ],
        },
        {
          stat: 'glauben',
          schwierigkeit: 16,
          wofuer: 'Bei allem schwören, was euch heilig ist',
          erfolg: 'Der Schwur bleibt in der Luft hängen, und die Wurzeln über euch werden weich.',
          misserfolg: 'Dein Schwur klingt hohl, sogar für dich.',
          leichter: [
            { merker: 'runa-vertraut', um: 4, weil: 'Runa schwört mit' },
            { merker: 'quelle-opfer', um: 4, weil: 'Ihr habt der Quelle etwas geschenkt' },
            { merker: 'runa-gefesselt', um: -4, weil: 'Ihr habt Runa gefesselt' },
          ],
        },
      ],
      belohnung: { ep: 20, text: 'Wenn der Pakt gelingt' },
      wahl: [
        { text: 'Der Pakt gelingt, der Klöppel zerbricht', ziel: 'kampf-schatten', merker: 'pakt', vorschau: 'Kampf gegen den Schatten, der König hilft (Schatten 25 % schwächer)' },
        { text: 'Der Pakt scheitert', ziel: 'kampf-koenig', merker: 'pakt-gescheitert', vorschau: 'Kampf gegen den enttäuschten König' },
      ],
    },
    {
      id: 'kampf-koenig',
      gebiet: 'hoehle',
      bild: 'szene-koenigssaal',
      boden: 'erde',
      titel: 'Der Zorn des Waldes',
      typ: 'kampf',
      vorlesetext:
        'Der Klöppel singt in eurer Hand, ein einziger schriller Ton, und der König schreit. Er stemmt sich hoch, Erde und Steine regnen von der Decke, und hundert Jahre Schlaf fallen von ihm ab wie altes Laub. „DANN“, sagt er, „KOMMT HER.“',
      folgeszenen: ['ende-gebunden'],
      gegner: [
        { gegner: 'hollerkoenig', anzahl: 1, lebenProSpieler: 30, hinweis: 'Geweihstoß mit Reichweite 2, schwach gegen Feuer' },
        { gegner: 'wurzelwicht', anzahl: 3, mehrAb: [2, 4], hinweis: 'schützen ihren König' },
      ],
      wenn: [
        { merker: 'runa-gefesselt', text: 'Aus den Wänden kriechen mehr Wichte, als ihr zählen wollt.', gegner: [{ gegner: 'wurzelwicht', plus: 1 }] },
        { merker: 'pakt-gescheitert', text: '„Ich hätte euch so gern geglaubt“, sagt er, und das ist das Schlimmste daran. Er zögert einen Moment zu lang.', gegnerLeben: -10 },
      ],
      regeln: ['Umgebung: Den Klöppel anschlagen (Glauben 12, statt Angriff) → 5 Schaden am König.', 'Bei 0 Leben stirbt er nicht. Er schläft ein.'],
      niederlage: 'Der König lässt euch liegen und geht hinauf ins Tal. Ihr überlebt mit 1 Leben, der Klöppel ist zerbrochen. Spielt „Freier Wald“ als Ende, aber ohne Dank.',
    },
    {
      id: 'kampf-schatten',
      gebiet: 'hoehle',
      bild: 'szene-koenigssaal',
      boden: 'erde',
      titel: 'Der Glockenschatten',
      typ: 'kampf',
      vorlesetext:
        'Der Klöppel zerspringt. Für einen Herzschlag ist alles still, dann strömt es heraus: schwarz, zäh, mit hundert Gesichtern, die alle denselben Traum schreien. Es hat die Form einer Glocke, und in ihr schlägt etwas. Bei jedem Schlag wird euer Licht kleiner.',
      folgeszenen: ['ende-frei', 'ende-pakt'],
      gegner: [
        { gegner: 'glockenschatten', anzahl: 1, lebenProSpieler: 30, hinweis: 'greift aus der Ferne an (Dunkelheit), schwach gegen Licht' },
        { gegner: 'wurzelwicht', anzahl: 3, mehrAb: [2, 4], hinweis: 'vom Schatten gelenkt' },
      ],
      wenn: [
        { merker: 'pakt', text: 'Der Hollerkönig senkt das halbe Geweih und stellt sich neben euch. „Den“, sagt er, „nehmen wir zusammen.“', gegnerLeben: -25 },
        { merker: 'weg-befreien', text: 'Der König ist frei, aber er taumelt. Diesen Kampf müsst ihr allein führen.' },
      ],
      regeln: ['Umgebung: Quellwasser auf den Schatten gießen (statt selbst zu trinken) → 10 Schaden. Laut gegen den Glockenschlag ansingen (Charisma 12) → Schatten verliert seinen nächsten Angriff.'],
      niederlage: 'Der Hollerkönig wirft sich dazwischen und trägt den Schatten in die Tiefe. Er kommt nicht zurück. Ihr überlebt mit 1 Leben. Spielt „Freier Wald“ als Ende, der Wald trauert.',
      wahl: [
        { text: 'Ihr habt ihn befreit, ohne Vertrag', ziel: 'ende-frei', nur: 'weg-befreien' },
        { text: 'Ihr habt den Pakt geschlossen', ziel: 'ende-pakt', nur: 'pakt' },
      ],
    },

    // ---------- Akt 4: Drei Enden ----------
    {
      id: 'ende-gebunden',
      gebiet: 'dorf',
      bild: 'szene-glockenturm',
      titel: 'Die Marthe läutet',
      typ: 'gespraech',
      vorlesetext:
        'Einundneunzig Stufen, zum zweiten Mal. Odo hängt den Klöppel ein, seine Hände zittern. Dann läutet die Alte Marthe, tief und warm, und der Nebel am Waldrand sinkt in sich zusammen. Unten jubelt das Dorf. Ihr steht direkt neben der Glocke. Nur ihr hört, was unter dem Klang liegt.',
      folgeszenen: ['heimkehr'],
      belohnung: { ep: 50, gegenstaende: ['Glockenhammer'], text: 'Ende „Gebunden“: Das Dorf ist sicher. Vorerst.' },
      geheim: 'Der König schläft wieder schlecht. In einer späteren Mission kann er aufwachen, und dann kennt er eure Gesichter.',
    },
    {
      id: 'ende-frei',
      gebiet: 'wald',
      bild: 'szene-wildnis',
      titel: 'Freier Wald',
      typ: 'gespraech',
      vorlesetext:
        'Der Hollerkönig geht an euch vorbei, die Hänge hinauf, und wo er auftritt, treibt es grün aus dem Herbstlaub. Er dreht sich nicht um. Am Morgen stehen in Hollergrund junge Birken auf den Feldern und eine mitten im Backhaus. Niemand ist verletzt. Aber ernten wird hier so bald keiner mehr.',
      folgeszenen: ['heimkehr'],
      belohnung: { ep: 50, gegenstaende: ['Geweihbogen'], text: 'Ende „Frei“: Der Wald lebt, das Dorf muss umziehen.' },
      geheim: 'Berta führt das Dorf fort. Der freie König schuldet euch einen Gefallen, auch wenn er es nicht sagt.',
    },
    {
      id: 'ende-pakt',
      gebiet: 'dorf',
      bild: 'szene-hollergrund',
      titel: 'Der zweite Vertrag',
      typ: 'gespraech',
      vorlesetext:
        'Am Abend steht das ganze Dorf am Waldrand. Aus dem Nebel tritt ein Hirsch, größer als der Glockenturm, und Berta Hollin geht ihm ganz allein entgegen. Sie verbeugt sich. Nach einem langen Moment tut er es auch. Dann läutet Odo die Alte Marthe, mit einem Klöppel aus einfachem Holz. Es ist kein schöner Klang. Aber er zwingt niemanden mehr.',
      folgeszenen: ['heimkehr'],
      belohnung: { ep: 60, gegenstaende: ['Hollerkranz'], text: 'Ende „Pakt“: Dorf und Wald teilen sich das Tal.' },
    },
    {
      id: 'heimkehr',
      gebiet: 'dorf',
      bild: 'szene-hollergrund',
      titel: 'Was bleibt',
      typ: 'gespraech',
      vorlesetext:
        'Das Fest wird nachgeholt, wie es sich gehört. Spät am Abend, als nur noch die Glut leuchtet, findet einer von euch ein gefaltetes Blatt in der eigenen Tasche. Niemand hat gesehen, wer es hineingesteckt hat. Darauf sind sieben kleine Glocken gezeichnet, im Kreis angeordnet. Eine ist durchgestrichen. Neben der zweiten steht ein Ortsname, den ihr nicht kennt, und darunter, die Tinte ist noch feucht, ein Satz: „Danke für die erste.“',
      folgeszenen: [],
      wenn: [
        { merker: 'josk-geholfen', text: 'Josk hat für euch angeschrieben. Er sagt nicht, bei wem.' },
        { merker: 'leute-gerettet', text: 'An eurem Tisch sitzen alle, die ihr in den Turm getragen habt. Es wird eng.' },
        { merker: 'sofort-kampf', text: 'Der Müllerjunge humpelt herüber und setzt sich dazu. „Wird schon“, sagt er. Er wird das Bein nachziehen.' },
        { merker: 'lohn-ehre', text: 'Berta nagelt eigenhändig ein Schild über die Tür der Gästekammer: „Für unsere Freunde. Immer.“' },
        { merker: 'lohn-gold', text: 'Berta zahlt euch aus, auf den Heller genau. Sie bedankt sich auch. Es ist nicht dasselbe.' },
        { merker: 'runa-vertraut', text: 'Runa packt ihre Tasche. „Die anderen Glocken“, sagt sie. „Da unten liegt bestimmt auch jemand.“ Es klingt wie eine Frage.' },
        { merker: 'runa-heim', text: 'Runa und Odo sitzen auf der Turmtreppe und reden, seit Stunden. Einmal hört ihr sie lachen.' },
        { merker: 'runa-gefesselt', text: 'Runas Platz bleibt leer. Man hat sie gehen lassen, noch in derselben Nacht. Niemand weiß, wohin.' },
        { merker: 'krall-gerettet', text: 'Am Rand steht ein Mann ohne Feder am Hut und hilft beim Abwasch. Krall hebt kurz die Hand.' },
        { merker: 'krall-zurueck', text: 'Jemand hat Kralls Pferd in den Stall gestellt. Es frisst nicht.' },
      ],
      belohnung: { ep: 20, text: 'Ende von Mission 1' },
      geheim: 'Aufhänger für Mission 2: Die Frau in Grau sammelt oder zerstört die sieben Glocken. Unter jeder schläft etwas.',
    },
  ],
};
