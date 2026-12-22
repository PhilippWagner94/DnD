# DnD

Private Pen-and-Paper-PWA für unsere Runde (Spielleitung + 3–5 Spieler), jedes Handy hat die App.
App: https://philippwagner94.github.io/DnD/

- Neuer Chat: [`START-PROMPT.md`](START-PROMPT.md) kopieren, Einstieg [`UEBERGABE.md`](UEBERGABE.md)
- Konzept: [`docs/KONZEPT.md`](docs/KONZEPT.md)
- Skript Mission 1 (Spoiler, nur Spielleitung): [`docs/MISSION-1.md`](docs/MISSION-1.md)
- Stand, Entscheidungen, Konventionen: [`PROJEKT-BACKUP.md`](PROJEKT-BACKUP.md)

## Entwickeln
```
cd app
npm ci
npm run dev      # lokal
npm test         # Unit-Tests
npm run build    # Produktions-Build (base /DnD/)
npm run smoke    # Browser-Test mit Playwright
```

Daten liegen lokal im Browser und werden über einen GitHub-Token mit `PhilippWagner94/Apps_privat` (Ordner `dnd/`) abgeglichen.
Der Token wird nur in der App eingegeben und bleibt auf dem Gerät.
