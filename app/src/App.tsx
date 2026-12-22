import { useEffect } from 'react';
import { HashRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { Einblendung } from './features/wuerfel/Einblendung';
import { BelohnungEinblendung } from './features/spiel/BelohnungEinblendung';
import { LevelEinblendung } from './features/spiel/LevelEinblendung';
import { HinweisEinblendung } from './features/spiel/HinweisEinblendung';
import { useSpiel } from './store/spiel';
import { offeneWuensche } from './lib/spielstand';
import { RollenLeiste } from './components/RollenLeiste';
import { KopfzeilenZusatz } from './components/ui';
import ErstellungPage from './features/charakter/ErstellungPage';
import EinstellungenPage from './features/einstellungen/EinstellungenPage';
import PultPage from './features/leitung/PultPage';
import MissionenPage from './features/missionen/MissionenPage';
import MissionPage from './features/missionen/MissionPage';
import CharakterPage from './features/spieler/CharakterPage';
import GruppePage from './features/spieler/GruppePage';
import SpielfeldPage, { VerlaufPage } from './features/spieler/SpielfeldPage';
import PinSperre from './features/start/PinSperre';
import Rollenwahl from './features/start/Rollenwahl';
import { charakterSpeichern, holeStand, useStand } from './store/store';
import { geschenkeUebernehmen } from './lib/inventar';
import { istGeloescht, lebenAnrechnen, nachAbstiegKorrigieren } from './lib/team';
import { neustartAusfuehren } from './lib/neustart';
import { useKampf } from './store/kampf';
import { kampfDran } from './features/kampf/KampfAnsicht';
import { starteAbfrage, tageBisAblauf, useSync } from './store/sync';

interface Tab {
  to: string;
  ico: string;
  label: string;
  end?: boolean;
}

// Missionsauswahl, Testmodus und WLAN liegen unter „Mehr“ (Wunsch Philipp 16.12. abends)
const TABS_SPIELLEITUNG: Tab[] = [
  { to: '/leitung', ico: '👑', label: 'Pult' },
  { to: '/gruppe', ico: '👥', label: 'Team' },
  { to: '/spielfeld', ico: '🗺️', label: 'Karte' },
  { to: '/verlauf', ico: '📖', label: 'Verlauf' },
  { to: '/mehr', ico: '⚙️', label: 'Mehr' },
];

// Spieler brauchen keine Missionsauswahl (die wählt die Spielleitung), dafür den Verlauf (Wunsch Philipp 16.12.)
const TABS_SPIELER: Tab[] = [
  { to: '/charakter', ico: '🛡️', label: 'Charakter' },
  { to: '/gruppe', ico: '👥', label: 'Team' },
  { to: '/spielfeld', ico: '🗺️', label: 'Karte' },
  { to: '/verlauf', ico: '📖', label: 'Verlauf' },
  { to: '/mehr', ico: '⚙️', label: 'Mehr' },
];

export default function App() {
  const { geraet, entsperrt, token, syncInfo, daten } = useStand();
  const sync = useSync();
  const kampf = useKampf();
  const spiel = useSpiel();
  // Hooks vor jedem frühen return
  useEffect(() => {
    starteAbfrage();
  }, []);
  // Handel: Geschenke anderer an eigene Figuren übernehmen (nur das Handy des Besitzers schreibt seine Figur)
  useEffect(() => {
    const { daten: d, geraet: g } = holeStand();
    for (const c of d.charaktere) {
      if (c.besitzer !== g.id) continue;
      if (c.geloescht) continue;
      // Geschenke und Heilungen übernehmen, Leben-Einträge anrechnen, nach einer Strafe Skills/Punkte kappen,
      // von der Spielleitung gelöschte Charaktere auch selbst als gelöscht markieren.
      let neu = nachAbstiegKorrigieren(lebenAnrechnen(neustartAusfuehren(geschenkeUebernehmen(c, d.charaktere))));
      if (istGeloescht(neu)) neu = { ...neu, geloescht: true };
      if (JSON.stringify(neu) !== JSON.stringify(c)) charakterSpeichern(neu);
    }
  }, [daten.charaktere]);

  if (!geraet.rolle) return <Rollenwahl />;
  if (geraet.rolle === 'spielleitung' && !entsperrt) return geraet.pinHash ? <PinSperre /> : <Rollenwahl />;

  const tabs = geraet.aktiveRolle.art === 'spielleitung' ? TABS_SPIELLEITUNG : TABS_SPIELER;
  const tage = tageBisAblauf(syncInfo.tokenAblauf);
  const missionGewaehlt = !!(sync.tisch?.missionId ?? geraet.missionId);
  const kampfIco = kampf.stand && !kampf.stand.ende ? (kampfDran(geraet, kampf.stand) ? '❗' : '⚔️') : undefined;
  const wunschZahl = geraet.aktiveRolle.art === 'spielleitung' && spiel.spielstand ? offeneWuensche(spiel.wuensche, spiel.spielstand).length : 0;
  const warnung = sync.status === 'fehler' || (token && tage !== undefined && tage <= 14);

  return (
    <HashRouter>
      <KopfzeilenZusatz.Provider value={<RollenLeiste />}>
        <div className="app">
          <Routes>
            <Route path="/" element={<Navigate to={geraet.aktiveRolle.art === 'spielleitung' ? (missionGewaehlt ? '/leitung' : '/missionen') : '/spielfeld'} replace />} />
            <Route path="/missionen" element={<MissionenPage />} />
            <Route path="/verlauf" element={<VerlaufPage />} />
            <Route path="/mission/:id" element={<MissionPage />} />
            <Route path="/charakter" element={<CharakterPage />} />
            <Route path="/charakter/neu" element={<ErstellungPage />} />
            <Route path="/charakter/erstellen/:id" element={<ErstellungPage />} />
            <Route path="/gruppe" element={<GruppePage />} />
            <Route path="/spielfeld" element={<SpielfeldPage />} />
            <Route path="/leitung" element={geraet.rolle === 'spielleitung' ? <PultPage /> : <MissionenPage />} />
            <Route path="/mehr" element={<EinstellungenPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Einblendung />
          <BelohnungEinblendung />
          <LevelEinblendung />
          <HinweisEinblendung />
          <nav className="nav">
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'active' : '')}>
                <span className="ico">{t.to === '/mehr' && warnung ? '⚠️' : t.to === '/spielfeld' && kampfIco ? kampfIco : t.ico}</span>
                {t.to === '/leitung' && wunschZahl ? (
                  <span className="zahl" data-test="pult-zahl">
                    {wunschZahl}
                  </span>
                ) : null}
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </KopfzeilenZusatz.Provider>
    </HashRouter>
  );
}
