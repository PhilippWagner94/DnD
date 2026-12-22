import { useEffect, useState } from 'react';
import { Button, ChipAuswahl, Sheet, TextField } from '../../components/ui';
import { STATS } from '../../data/balance';
import { probeAnfordern } from '../../lib/spielstand';
import { folgeWirkung } from '../../lib/folgen';
import type { Folge, StatId } from '../../lib/typen';
import { SCHWIERIGKEITEN } from '../../lib/wuerfel';
import { spielAendern } from '../../store/spiel';
import { holeStand, neueId } from '../../store/store';
import { Empfaenger, useMitspieler } from './gemeinsam';

export interface ProbeVorgabe {
  stat?: StatId;
  schwierigkeit?: number;
  anlass?: string;
  an?: string[];
  /** angekündigte Konsequenzen bei Misserfolg */
  folgen?: Folge[];
}

/** Spielleitung fordert eine Probe an; die Spieler würfeln auf ihrem Handy (W20 + Wert/2). */
export function ProbeSheet({ offen, onClose, vorgabe, fertig }: { offen: boolean; onClose: () => void; vorgabe?: ProbeVorgabe; fertig?: (t: string) => void }) {
  const liste = useMitspieler();
  const [stat, setStat] = useState<StatId>('wahrnehmung');
  const [schwierigkeit, setSchwierigkeit] = useState(12);
  const [anlass, setAnlass] = useState('');
  const [an, setAn] = useState<string[]>([]);

  useEffect(() => {
    if (!offen) return;
    setStat(vorgabe?.stat ?? 'wahrnehmung');
    setSchwierigkeit(vorgabe?.schwierigkeit ?? 12);
    setAnlass(vorgabe?.anlass ?? '');
    setAn(vorgabe?.an ?? []);
  }, [offen, vorgabe]);

  function anfordern() {
    spielAendern((s) => (s ? probeAnfordern(s, { stat, schwierigkeit, anlass, an, folgen: vorgabe?.folgen }, holeStand().geraet.id, neueId()) : s));
    fertig?.('Probe angefordert.');
    onClose();
  }

  return (
    <Sheet offen={offen} onClose={onClose} titel="Probe anfordern">
      <div data-test="probe-sheet">
        <span className="feldname">Wert</span>
        <ChipAuswahl<StatId> optionen={STATS.map((s) => ({ value: s.id, label: s.name }))} wert={stat} onChange={setStat} />
        <span className="feldname">Schwierigkeit</span>
        <ChipAuswahl<number> optionen={SCHWIERIGKEITEN.map((s) => ({ value: s.wert, label: `${s.name} ${s.wert}` }))} wert={schwierigkeit} onChange={setSchwierigkeit} />
        <TextField label="Wofür?" value={anlass} onChange={setAnlass} placeholder="z. B. Spuren im Schnee finden" />
        <span className="feldname">Wer würfelt?</span>
        <Empfaenger liste={liste} wert={an} onChange={setAn} />
        <p className="muted klein">
          Bei Misserfolg schlägt dir das Pult Konsequenzen vor
          {vorgabe?.folgen?.length ? `: ${vorgabe.folgen.map((f) => folgeWirkung(f) || f.text).join(' oder ')}` : ''}.
        </p>
        <Button block onClick={anfordern}>
          <span data-test="probe-senden">Anfordern</span>
        </Button>
      </div>
    </Sheet>
  );
}
