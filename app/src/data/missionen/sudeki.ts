import type { Mission } from './typen';

// Tutorial „Sudeki“ (früher Mission 1, davor „Mission 2“ der Excel-Liste).
// Szenenfolge nach docs/KONZEPT.md Abschnitt 11 und dem Phase-1-Auftrag, leicht ausgebaut.
// Proben sind auf das neue Wertesystem umgerechnet (W20 + Stat/2 ≥ Schwierigkeit, KONZEPT Abschnitt 16):
// aus „Intelligenz 21+“ (alte Rechnung W20 + voller Stat) wird „Intelligenz, schwer (16)“.

export const SUDEKI: Mission = {
  id: 'sudeki',
  version: 1,
  nummer: 0,
  tutorial: true,
  titel: 'Sudeki',
  untertitel: 'Flucht ins Eis',
  beschreibung:
    'Ein Flüchtlingsschiff auf dem Weg nach Norden, ein Prinz in Gefahr, Mörder an Bord – und am Ende eine eisige Insel, auf der ein Licht hinter dem Berg wartet.',
  spieler: { min: 3, max: 5 },
  startSzene: 'schiff',
  szenen: [
    {
      id: 'schiff',
      gebiet: 'meer',
      titel: 'An Bord der Morgenwind',
      typ: 'erkundung',
      vorlesetext:
        'Salz liegt in der Luft, das Deck knarrt unter euren Füßen. Die Morgenwind ist voll bis unter die Planken: Familien, Händler, Söldner, alle auf der Flucht vor dem Krieg im Süden. Ihr habt euch einen Platz an der Reling erkämpft. Am Horizont färbt sich das Meer grau – der Norden ist nicht mehr weit.',
      folgeszenen: ['ankunft'],
      proben: [
        {
          stat: 'wahrnehmung',
          schwierigkeit: 8,
          wofuer: 'Sich an Bord umsehen',
          erfolg: 'Ihr bemerkt eine Gruppe Männer, die sich auffällig von den anderen fernhält und Kisten bewacht.',
          misserfolg: 'Zu viele Menschen, zu viel Lärm. Nichts fällt euch auf.',
        },
      ],
      geheim: 'Die Männer bei den Kisten sind Teil der Räuberbande (später 5 Räuber). Nicht verraten, nur Neugier wecken.',
    },
    {
      id: 'ankunft',
      gebiet: 'meer',
      titel: 'Neue Gesichter',
      typ: 'gespraech',
      vorlesetext:
        'Die Morgenwind legt an einem letzten kleinen Hafen an, bevor es aufs offene Nordmeer geht. Neue Reisende kommen über die Planke – darunter Gestalten, die so gar nicht nach Flüchtlingen aussehen. Jetzt ist der Moment, euch vorzustellen: Wer seid ihr, woher kommt ihr, und warum seid ihr an Bord?',
      folgeszenen: ['bekanntmachung'],
      regeln: ['Hier kommen neue Charaktere ins Spiel (Charakterwahl ab Phase 2).', 'Jede Figur stellt sich mit zwei Sätzen vor.'],
    },
    {
      id: 'bekanntmachung',
      gebiet: 'meer',
      titel: 'Die Bekanntmachung',
      typ: 'gespraech',
      vorlesetext:
        'Die Glocke schlägt dreimal. Kapitänin Hjalmara steigt auf ein Fass: „Wir haben einen Ehrengast an Bord – Prinz Aniq vom Volk der Sudeki, das die Inseln im Norden bewohnt. Wer ihm Ärger macht, geht über Bord.“ Ein Raunen geht durch die Menge. Ein paar Flüchtlinge murren laut über das Essen, Fäuste fliegen. Mittendrin seht ihr, wie zwei Männer Blicke tauschen und in der Menge verschwinden.',
      folgeszenen: ['feier'],
      proben: [
        {
          stat: 'charisma',
          schwierigkeit: 12,
          wofuer: 'Die Unruhe beruhigen',
          erfolg: 'Die Menge hört auf euch. Die Kapitänin nickt euch anerkennend zu.',
          misserfolg: 'Ihr werdet überschrien, ein Becher fliegt euch an den Kopf.',
          folgen: [{ text: 'Ein Becher am Kopf', leben: 1 }],
        },
        {
          stat: 'wahrnehmung',
          schwierigkeit: 12,
          wofuer: 'Den beiden Männern folgen',
          erfolg: 'Ihr seht, wie sie unter Deck ein Messer aus einer Kiste nehmen.',
          misserfolg: 'Sie sind in der Menge verschwunden.',
        },
      ],
      belohnung: { ep: 10, text: 'Für eine gelungene Probe' },
    },
    {
      id: 'feier',
      gebiet: 'meer',
      titel: 'Das Fest an Deck',
      typ: 'ereignis',
      vorlesetext:
        'Am Abend lässt die Kapitänin Fässer öffnen. Musik, Tanz, Laternen im Wind. Prinz Aniq sitzt mit seinen Begleitern am Bug und lacht. Plötzlich: ein Schatten hinter ihm, eine Klinge blitzt im Laternenlicht!',
      folgeszenen: ['morgen'],
      proben: [
        {
          stat: 'initiative',
          schwierigkeit: 12,
          wofuer: 'Rechtzeitig reagieren',
          erfolg: 'Ihr seid schneller. Der Angreifer wird zurückgestoßen und springt über Bord in die Dunkelheit.',
          misserfolg: 'Der Prinz wird am Arm verletzt, bevor ihr den Angreifer vertreiben könnt.',
        },
      ],
      belohnung: { ep: 20, text: 'Prinz Aniq ist euch etwas schuldig.' },
      geheim: 'Der Angreifer ist ein Räuber. Er „ertrinkt“ nicht, sondern klettert über ein Seil wieder an Bord.',
    },
    {
      id: 'morgen',
      gebiet: 'meer',
      titel: 'Der Morgen danach',
      typ: 'erkundung',
      vorlesetext:
        'Ein Schrei weckt euch im Morgengrauen. Eines der Beiboote ist fort. In den Kojen der Sudeki liegen die Begleiter des Prinzen – reglos, kalt. Nur Aniq hat überlebt, weil er bei euch an Deck geschlafen hat. Sein Blick ist leer vor Zorn.',
      folgeszenen: ['moerder'],
    },
    {
      id: 'moerder',
      gebiet: 'meer',
      titel: '„Findet die Mörder!“',
      typ: 'erkundung',
      vorlesetext:
        '„Findet die Mörder!“, ruft Prinz Aniq. „Mein Volk wird euch reich belohnen.“ Die Kapitänin gibt euch freie Hand. Das Schiff ist groß, die Spuren sind frisch: Blut an der Treppe, ein abgebrochener Armbrustbolzen, eine aufgebrochene Kiste im Laderaum.',
      folgeszenen: ['kampf-raeuber'],
      proben: [
        {
          stat: 'wahrnehmung',
          schwierigkeit: 12,
          wofuer: 'Spuren untersuchen',
          erfolg: 'Die Blutspur führt zum Laderaum. Dort hat jemand frisch Stroh über den Boden gestreut.',
          misserfolg: 'Ihr findet nur den Bolzen.',
        },
        {
          stat: 'intelligenz',
          schwierigkeit: 12,
          wofuer: 'Den Bolzen deuten',
          erfolg: 'Ein Söldnerbolzen aus dem Süden – gekauft, nicht selbst gemacht. Es ist eine Bande.',
          misserfolg: 'Ein Bolzen ist ein Bolzen.',
        },
        {
          stat: 'charisma',
          schwierigkeit: 12,
          wofuer: 'Flüchtlinge befragen',
          erfolg: 'Eine alte Frau flüstert: „Die Männer mit den Kisten. Fünf sind es.“',
          misserfolg: 'Niemand will etwas gesehen haben.',
        },
      ],
      regeln: ['Excel-Vorlage: Suche mit W100 – frei wählbar, wer zuerst die richtige Spur findet.'],
    },
    {
      id: 'kampf-raeuber',
      gebiet: 'meer',
      boden: 'planken',
      titel: 'Kampf im Laderaum',
      typ: 'kampf',
      vorlesetext:
        'Im Halbdunkel des Laderaums stehen sie: fünf Männer, Waffen gezogen, hinter ihnen das gestohlene Gold der Sudeki. „Ihr hättet oben bleiben sollen“, knurrt der Anführer. Zwei von ihnen spannen ihre Armbrüste.',
      folgeszenen: ['eisberg'],
      gegner: [
        { gegner: 'raeuber_nahkampf', anzahl: 3, hinweis: 'Säbel und Knüppel, greifen direkt an' },
        { gegner: 'raeuber_fernkampf', anzahl: 2, hinweis: 'Armbrust, bleiben hinter Kisten in Deckung' },
      ],
      regeln: ['Umgebung: Kisten umwerfen (Stärke), Laterne zerschlagen (Dunkelheit), Seil kappen (Netz fällt).'],
      belohnung: { ep: 50, gegenstaende: ['Gold der Sudeki (zurück an den Prinzen)'], text: 'Der Prinz vertraut euch.' },
    },
    {
      id: 'eisberg',
      gebiet: 'meer',
      titel: 'Eisberg!',
      typ: 'ereignis',
      vorlesetext:
        'Kaum ist der letzte Räuber gefallen, kracht es. Das Schiff bäumt sich auf, Holz splittert. Die Räuber hatten die Seile des letzten Beiboots angesägt – es treibt davon. Und vor dem Bug ragt eine weiße Wand aus dem Nebel: ein Eisberg. Wasser schießt in den Laderaum. Die Morgenwind sinkt.',
      folgeszenen: ['von-bord', 'schiff-retten', 'sog'],
      wahl: [
        { text: 'Sofort von Bord springen', ziel: 'von-bord' },
        { text: 'Versuchen, das Schiff zu retten', ziel: 'schiff-retten' },
        { text: 'Zögern und noch etwas holen', ziel: 'sog' },
      ],
    },
    {
      id: 'von-bord',
      gebiet: 'meer',
      titel: 'Der Sprung',
      typ: 'ereignis',
      vorlesetext: 'Ihr springt. Das Wasser ist so kalt, dass es euch den Atem raubt. Hinter euch neigt sich das Schiff zur Seite.',
      folgeszenen: ['schwimmrennen'],
      proben: [
        {
          stat: 'ausdauer',
          schwierigkeit: 8,
          wofuer: 'Den Kälteschock überstehen',
          erfolg: 'Ihr kommt prustend an die Oberfläche.',
          misserfolg: '−2 Leben durch die Kälte.',
          folgen: [{ text: 'Kälteschock', leben: 2 }],
        },
      ],
    },
    {
      id: 'schiff-retten',
      gebiet: 'meer',
      titel: 'Gegen das Wasser',
      typ: 'raetsel',
      vorlesetext:
        'Ihr stemmt euch mit Fässern und Segeltuch gegen das Leck. Für einen Moment hält es. Dann bricht der Rumpf an einer zweiten Stelle. Das Schiff ist verloren – aber ihr habt Zeit gewonnen.',
      folgeszenen: ['schwimmrennen'],
      proben: [
        {
          stat: 'staerke',
          schwierigkeit: 16,
          wofuer: 'Das Leck lange genug halten',
          erfolg: 'Ihr rettet einen Beutel mit Zunder, Seil und Trockenfleisch.',
          misserfolg: 'Das Wasser reißt euch von den Füßen. −3 Leben.',
          folgen: [{ text: 'Vom Wasser umgerissen', leben: 3 }],
        },
      ],
      belohnung: { gegenstaende: ['Zunderbüchse', 'Seil (15 m)', 'Trockenfleisch'], text: 'Nur bei Erfolg' },
    },
    {
      id: 'sog',
      gebiet: 'meer',
      titel: 'Der Sog',
      typ: 'ereignis',
      vorlesetext: 'Ihr zögert einen Herzschlag zu lang. Das Schiff geht unter und reißt alles mit sich in die Tiefe – auch euch.',
      folgeszenen: ['schwimmrennen'],
      proben: [
        {
          stat: 'ausdauer',
          schwierigkeit: 16,
          wofuer: 'Gegen den Sog anschwimmen',
          erfolg: 'Mit letzter Kraft kommt ihr frei.',
          misserfolg: '−5 Leben, ihr startet das Rennen mit 10 Punkten Rückstand.',
          folgen: [{ text: 'Vom Sog in die Tiefe gerissen', leben: 5, rueckstand: 10 }],
        },
      ],
    },
    {
      id: 'schwimmrennen',
      gebiet: 'kueste',
      spezial: { typ: 'rennen', ziel: 100, stat: 'geschick', boostStat: 'ausdauer', was: 'Schwimmen', verfolger: { name: 'Schwertrobben', symbol: '🦈', ab: 2, bonus: 4, schaden: 'W6' }, folgen: [{ text: 'Die Schwertrobben erwischen euch kurz vor dem Ufer', leben: 5 }, { text: 'Halb erfroren an Land gespült', leben: 2, stat: 'ausdauer', wert: -1 }] },
      titel: 'Schwimmen um das Leben',
      typ: 'rennen',
      vorlesetext:
        'In der Ferne zeichnet sich eine Küste ab, schwarz und weiß gestreift. Dann seht ihr die Flossen: Schwertrobben, lange Knochenklingen am Kopf, und sie haben euch gewittert. Schwimmt!',
      folgeszenen: ['kueste'],
      gegner: [{ gegner: 'schwertrobbe', anzahl: 3, hinweis: 'Verfolger, steigen ab Runde 2 ein' }],
      regeln: [
        'Ziel: 100 Punkte.',
        'Jede Runde: W20 + Geschick/2 Punkte.',
        'Boost einmal pro Rennen: zusätzlich W6 + Ausdauer.',
        'Ab Runde 2 schwimmen die Schwertrobben mit (je Runde W20 + 4). Wer eingeholt wird, nimmt Schaden.',
      ],
      belohnung: { ep: 30 },
    },
    {
      id: 'kueste',
      gebiet: 'kueste',
      titel: 'Die Steinküste von Sudeki',
      typ: 'ereignis',
      vorlesetext:
        'Ihr zieht euch auf schwarze, eisüberzogene Felsen. Der Wind schneidet durch die nassen Kleider. Prinz Aniq kniet nieder: „Sudeki. Die Insel meiner Ahnen.“ Die Sonne sinkt schnell. Ohne Feuer überlebt hier niemand die Nacht.',
      folgeszenen: ['licht'],
      proben: [
        {
          stat: 'wahrnehmung',
          schwierigkeit: 12,
          wofuer: 'Treibholz finden',
          erfolg: 'Genug trockenes Holz unter einem Überhang.',
          misserfolg: 'Nur nasses Holz – das Feuer wird schwierig.',
        },
        {
          stat: 'geschick',
          schwierigkeit: 12,
          wofuer: 'Feuer entfachen (mit Zunderbüchse leicht: 8)',
          erfolg: 'Flammen! Wärme!',
          misserfolg: 'Kein Feuer vor der Nacht.',
          folgen: [{ text: 'Eine Nacht ohne Feuer', leben: 5, stat: 'ausdauer', wert: -1 }],
        },
      ],
      regeln: ['Kein Feuer vor der Nacht: jede Figur −5 Leben und erschöpft (Ausdauer −1). Steht als Konsequenz bereit, wenn die Probe misslingt.', 'Das Feuer ist ein Rastpunkt (KONZEPT Abschnitt 18).'],
    },
    {
      id: 'licht',
      gebiet: 'berge',
      titel: 'Ein Licht hinter dem Berg',
      typ: 'erkundung',
      vorlesetext:
        'Mitten in der Nacht weckt euch Aniq. Hinter dem Berg im Inland flackert ein bläuliches Licht, das kein Feuer sein kann. „Die Alten erzählen von einer Kammer im Eis“, flüstert er. Am Morgen macht ihr euch auf den Weg.',
      folgeszenen: ['tal'],
    },
    {
      id: 'tal',
      gebiet: 'tal',
      titel: 'Das Tal der Mauern',
      typ: 'erkundung',
      vorlesetext:
        'Hinter dem Pass öffnet sich ein Tal. Unten liegt ein Labyrinth aus Eis und uralten Steinmauern, mittendrin der Ursprung des Lichts. Links führt ein schmaler Pfad hoch am Hang um alles herum.',
      folgeszenen: ['labyrinth-eingang', 'pfad'],
      wahl: [
        { text: 'Mitten durchs Labyrinth', ziel: 'labyrinth-eingang' },
        { text: 'Den Pfad außen herum nehmen', ziel: 'pfad' },
      ],
    },
    {
      id: 'labyrinth-eingang',
      gebiet: 'tal',
      spezial: { typ: 'raetsel', frage: 'Das Tor trägt einen Ring aus Zeichen der Sudeki. Die Stimmen der Ahnen flüstern jedem von euch etwas anderes zu. Legt eure Sprüche zusammen – aber nicht jede Stimme meint es gut.' },
      titel: 'Am Tor des Labyrinths',
      typ: 'raetsel',
      vorlesetext:
        'Das Tor ist mit Zeichen der Sudeki bedeckt. Aniq kann einige lesen: „Nur wer dem Licht folgt, findet hinaus.“ Kaum seid ihr hindurch, grollt über euch der Berg.',
      folgeszenen: ['lawine'],
      proben: [
        {
          stat: 'intelligenz',
          schwierigkeit: 12,
          wofuer: 'Die Zeichen deuten',
          erfolg: 'Ihr wisst jetzt: Eisblaue Markierungen zeigen den Weg zur Mitte.',
          misserfolg: 'Die Zeichen bleiben rätselhaft.',
        },
      ],
    },
    {
      id: 'pfad',
      gebiet: 'berge',
      titel: 'Der Pfad am Hang',
      typ: 'erkundung',
      vorlesetext: 'Der Pfad ist schmal und vereist. Unter euch das Labyrinth, über euch eine Schneewechte, die verdächtig knackt.',
      folgeszenen: ['lawine'],
    },
    {
      id: 'lawine',
      gebiet: 'berge',
      titel: 'Lawine!',
      typ: 'ereignis',
      vorlesetext:
        'Ein Donnern, dann rollt eine weiße Wand den Hang hinab. Schnee, Eis und Felsen reißen alles mit sich. Als es still wird, seid ihr im Labyrinth – und der Weg zurück ist verschüttet.',
      folgeszenen: ['labyrinth'],
      proben: [
        {
          stat: 'geschick',
          schwierigkeit: 12,
          wofuer: 'Ausweichen',
          erfolg: 'Ihr rettet euch hinter einen Felsen.',
          misserfolg: '−4 Leben, verschüttet: ein Mitspieler muss euch ausgraben.',
          folgen: [{ text: 'Verschüttet, jemand muss graben', leben: 4 }],
        },
      ],
    },
    {
      id: 'labyrinth',
      gebiet: 'tal',
      spezial: { typ: 'labyrinth', waechter: 'Der Yeti' },
      titel: 'Im Eislabyrinth',
      typ: 'erkundung',
      vorlesetext:
        'Die Gänge sind eng, die Wände spiegeln euer Licht hundertfach. Ihr seht kaum weiter als einen Schritt. Irgendwo vor euch schnauft etwas Großes.',
      folgeszenen: ['yeti'],
      regeln: [
        'Reihum führt eine andere Figur die Gruppe: W6 + Wahrnehmung/4 Schritte, dann ist die nächste dran.',
        'Die Mitte öffnet sich erst, wenn alle 3 Siegel gefunden sind. Das Licht verrät nur die Richtung.',
        'Sackgasse: Der Rest des Zuges ist verloren.',
        'Der Yeti streift durchs Labyrinth. Erwischt er die Gruppe, trifft er die Figur, die gerade geführt hat (W6).',
      ],
    },
    {
      id: 'yeti',
      gebiet: 'eis',
      boden: 'schnee',
      titel: 'Der Wächter',
      typ: 'kampf',
      vorlesetext:
        'Aus dem Schneetreiben erhebt sich ein Yeti, doppelt so groß wie ein Mensch, die Fäuste wie Felsbrocken. Er steht zwischen euch und dem Licht. Mit einem Brüllen, das das Eis erzittern lässt, greift er an.',
      folgeszenen: ['schatz'],
      gegner: [{ gegner: 'yeti', anzahl: 1, hinweis: 'Schlag (ignoriert Rüstung), schwach gegen Feuer' }],
      regeln: ['Umgebung: Eiszapfen von der Decke brechen (Geschick 12) → Schaden am Yeti.'],
      belohnung: { ep: 80 },
    },
    {
      id: 'schatz',
      gebiet: 'hoehle',
      titel: 'Die Kammer im Eis',
      typ: 'erkundung',
      vorlesetext:
        'Hinter dem gefallenen Yeti liegt eine Kammer aus blauem Eis. Das Licht kommt von überall und nirgends. Auf den ersten Blick ist sie leer.',
      folgeszenen: [],
      proben: [
        {
          stat: 'intelligenz',
          schwierigkeit: 16,
          wofuer: 'Das Geheimnis der Kammer entdecken (früher Intelligenz 21+)',
          erfolg: 'Im Eis eingeschlossen liegt ein Dolch, dessen Klinge selbst leuchtet: der Frostdolch.',
          misserfolg: 'Die Kammer bleibt leer. (Aniq kann einmal einen Tipp geben.)',
        },
      ],
      belohnung: { ep: 40, gegenstaende: ['Frostdolch (2 Stich, 1 Wasser)'], text: 'Ende des Tutorials.' },
      geheim: 'Aniq erkennt den Frostdolch als Waffe seiner Ahnen. Mit Mission 1 beginnt eine neue Geschichte bei Level 1.',
    },
  ],
};
