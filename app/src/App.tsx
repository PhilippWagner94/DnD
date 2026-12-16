import { useEffect } from 'react';
import { HashRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { Einblendung } from './features/wuerfel/Einblendung';
import { BelohnungEinblendung } from './features/spiel/BelohnungEinblendung';
import { LevelEinblendung } from './features/spiel/LevelEinblendung';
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
import { useKampf } from './store/kampf';
import { kampfDran } from './features/kampf/KampfAnsicht';
import { starteAbfrage, tageBisAblauf, useSync } from './store/sync';

interface Tab {
  to: string;
  ico: string;
  label: string;
  end?: boolean;
}

const TABS_SPIELLEITUNG: Tab[] = [
  { to: '/', ico: '📜', label: 'Missionen', end: true },
  { to: '/leitung', ico: '👑', label: 'Pult' },
  { to: '/spielfeld', ico: '🗺️', label: 'Karte' },
  { to: '/gruppe', ico: '👥', label: 'Team' },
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
  // Hooks vor jedem frühen return
  useEffect(() => {
    starteAbfrage();
  }, []);
  // Handel: Geschenke anderer an eigene Figuren übernehmen (nur das Handy des Besitzers schreibt seine Figur)
  useEffect(() => {
    const { daten: d, geraet: g } = holeStand();
    for (const c of d.charaktere) {
      if (c.besitzer !== g.id) continue;
      const neu = geschenkeUebernehmen(c, d.charaktere);
      if (neu !== c) charakterSpeichern(neu);
    }
  }, [daten.charaktere]);

  if (!geraet.rolle) return <Rollenwahl />;
  if (geraet.rolle === 'spielleitung' && !entsperrt) return geraet.pinHash ? <PinSperre /> : <Rollenwahl />;

  const tabs = geraet.aktiveRolle.art === 'spielleitung' ? TABS_SPIELLEITUNG : TABS_SPIELER;
  const tage = tageBisAblauf(syncInfo.tokenAblauf);
  const kampfIco = kampf.stand && !kampf.stand.ende ? (kampfDran(geraet, kampf.stand) ? '❗' : '⚔️') : undefined;
  const warnung = sync.status === 'fehler' || (token && tage !== undefined && tage <= 14);

  return (
    <HashRouter>
      <KopfzeilenZusatz.Provider value={<RollenLeiste />}>
        <div className="app">
          <Routes>
            <Route path="/" element={geraet.aktiveRolle.art === 'spielleitung' ? <MissionenPage /> : <Navigate to="/spielfeld" replace />} />
            <Route path="/verlauf" element={<VerlaufPage />} />
            <Route path="/mission/:id" element={<MissionPage />} />
            <Route path="/charakter" element={<CharakterPage />} />
            <Route path="/charakter/neu" element={<ErstellungPage />} />
            <Route path="/charakter/erstellen/:id" element={<ErstellungPage />} />
            <Route path="/gruppe" element={<GruppePage />} />
            <Route path="/spielfeld" element={<SpielfeldPage />} />
            <Route path="/leitung" element={geraet.rolle === 'spielleitung' ? <PultPage /> : <MissionenPage />} />
            <Route path="/mehr" element={<EinstellungenPage />} />
            <Route path="*" element={<MissionenPage />} />
          </Routes>
          <Einblendung />
          <BelohnungEinblendung />
          <LevelEinblendung />
          <nav className="nav">
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'active' : '')}>
                <span className="ico">{t.to === '/mehr' && warnung ? '⚠️' : t.to === '/spielfeld' && kampfIco ? kampfIco : t.ico}</span>
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </KopfzeilenZusatz.Provider>
    </HashRouter>
  );
}
