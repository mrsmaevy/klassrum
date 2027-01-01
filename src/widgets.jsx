import { useEffect, useMemo, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';
import {
  AlarmClock, CalendarCheck, Clock, Dices, GripVertical, Hourglass, Image, MessageSquareText, NotebookPen,
  Pause, Pencil, Play, Plus, RotateCcw, Shuffle, SmilePlus, Trash2, Users, Volume2, MonitorPlay, Check, AudioLines, Trophy, TrafficCone, Minus, Mic, MicOff,
} from 'lucide-react';
import { AGENDA_ICONS, MOODS, PICTURE_SUPPORT, WORK_FORMATS } from './data.js';
import { idleTimer, newRounds, parseNames } from './board.js';
import { loadCloud } from './cloudLoader.js';

/* ---------- Hjälpare ---------- */

const pad = (n) => String(n).padStart(2, '0');
const fmt = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

let audio;
const unlockAudio = () => {
  audio ??= window.AudioContext ? new AudioContext() : null;
  audio?.resume();
};
const chime = () => {
  if (!audio) return;
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const t = audio.currentTime + i * 0.28;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 1.3);
  });
};

// Räknar mot ett klockslag i stället för att räkna ner steg för steg.
// Då går tiden rätt även om fliken ligger i bakgrunden eller sidan laddas om.
const useCountdown = (run, setRun, total) => {
  const [, tick] = useState(0);
  const running = run.endAt !== null;
  const left = running ? Math.max(0, Math.ceil((run.endAt - Date.now()) / 1000)) : run.left;
  const finish = useRef();
  finish.current = () => { setRun(idleTimer(0)); chime(); };

  useEffect(() => {
    if (!running) return;
    const check = () => (Date.now() >= run.endAt ? finish.current() : tick((n) => n + 1));
    const id = setInterval(check, 250);
    return () => clearInterval(id);
  }, [running, run.endAt]);

  const start = () => {
    unlockAudio();
    setRun({ left, endAt: Date.now() + (left || total) * 1000 });
  };
  return {
    left,
    running,
    toggle: () => (running ? setRun(idleTimer(left)) : start()),
    reset: () => setRun(idleTimer(total)),
    // Ändrad tid: en pågående timer fortsätter med den nya tiden.
    adjust: (newTotal, delta) =>
      setRun(running ? { left, endAt: Math.max(Date.now() + 1000, run.endAt + delta * 1000) } : idleTimer(newTotal)),
  };
};

/* ---------- Widgetar ---------- */

const ClockWidget = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="center">
      <div className="clock-time">{now.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</div>
      <div className="clock-date">{now.toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
    </div>
  );
};

const TimerButtons = ({ t, steps, onStep }) => (
  <>
    <div className="row timer-steps">
      {steps.map((m) => (
        <button key={m} className="btn" onClick={() => onStep(m)}>{m > 0 ? '+' : '−'}{Math.abs(m)} min</button>
      ))}
    </div>
    <div className="row">
      <button className={`btn grow ${t.running ? 'gold' : 'primary'}`} onClick={t.toggle}>
        {t.running ? <><Pause /> Paus</> : <><Play /> Starta</>}
      </button>
      <button className="btn" onClick={t.reset} aria-label="Börja om" title="Börja om"><RotateCcw /></button>
    </div>
  </>
);

const TimerWidget = ({ board, patch }) => {
  const total = board.timerSeconds;
  const t = useCountdown(board.timerRun, (timerRun) => patch({ timerRun }), total);
  const step = (mins) => {
    const next = Math.max(60, total + mins * 60);
    patch({ timerSeconds: next });
    t.adjust(next, next - total);
  };
  return (
    <div className="col">
      <div className={`timer-time${t.left === 0 ? ' done' : ''}`} role="timer">{fmt(t.left)}</div>
      <TimerButtons t={t} steps={[-1, 1, 5]} onStep={step} />
    </div>
  );
};

const TimeTimerWidget = ({ board, patch }) => {
  const mins = board.timeTimerMinutes;
  const t = useCountdown(board.timeTimerRun, (timeTimerRun) => patch({ timeTimerRun }), mins * 60);
  const step = (d) => {
    const next = Math.max(1, Math.min(60, mins === 1 && d > 0 ? d : mins + d));
    patch({ timeTimerMinutes: next });
    t.adjust(next * 60, (next - mins) * 60);
  };
  const part = Math.min(1, t.left / 3600);
  const a = part * 2 * Math.PI;
  const R = 74;
  return (
    <div className="col">
      <svg className="tt-face" viewBox="0 0 200 200" role="img" aria-label={`${fmt(t.left)} kvar`}>
        <circle cx="100" cy="100" r={R} className="tt-bg" />
        {part >= 1
          ? <circle cx="100" cy="100" r={R} className="tt-red" />
          : part > 0 && <path className="tt-red" d={`M100 100V${100 - R}A${R} ${R} 0 ${part > 0.5 ? 1 : 0} 1 ${100 + R * Math.sin(a)} ${100 - R * Math.cos(a)}Z`} />}
        {Array.from({ length: 60 }, (_, i) => (
          <line key={i} x1="100" x2="100" y1="22" y2={i % 5 ? 25 : 29} className="tt-tick" transform={`rotate(${i * 6} 100 100)`} />
        ))}
        {Array.from({ length: 12 }, (_, i) => {
          const r = (i * Math.PI) / 6;
          return <text key={i} x={100 + 89 * Math.sin(r)} y={100 - 89 * Math.cos(r)}>{i * 5 || 60}</text>;
        })}
        <circle cx="100" cy="100" r="6" className="tt-hub" />
      </svg>
      <div className={`tt-time${t.left === 0 ? ' done' : ''}`}>{fmt(t.left)}</div>
      <TimerButtons t={t} steps={[-5, 5]} onStep={step} />
    </div>
  );
};

const PictureWidget = ({ board, patch, selected }) => {
  const data = board.bildstodData;
  const set = (d) => patch({ bildstodData: { ...data, ...d } });
  const [editing, setEditing] = useState(false);
  if (selected && editing) {
    return (
      <div className="col">
        <div className="row">
          <input className="field tag-field" value={data.tag} onChange={(e) => set({ tag: e.target.value })} aria-label="Liten rubrik" placeholder="NU" />
          <input className="field grow" value={data.label} onChange={(e) => set({ label: e.target.value })} aria-label="Text" placeholder="Text" />
          <button className="btn primary" onClick={() => setEditing(false)}>Klar</button>
        </div>
        <div className="picture-grid scroll" data-nodrag>
          {PICTURE_SUPPORT.map((p) => (
            <button key={p.label} className={p.icon === data.icon ? 'on' : ''} onClick={() => set(p)}>
              <span>{p.icon}</span>{p.label}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="center picture">
      {data.tag && <span className="pill">{data.tag}</span>}
      <div className="picture-icon">{data.icon}</div>
      <h2>{data.label}</h2>
      {selected && <button className="btn corner" onClick={() => setEditing(true)}><Pencil /> Ändra</button>}
    </div>
  );
};

const youTubeId = (url) =>
  url?.match(/(?:youtu\.be\/|\/(?:v|embed|shorts|live)\/|[?&]v=)([\w-]{11})(?![\w-])/)?.[1] ?? null;

const YouTubeWidget = ({ board, patch, selected }) => {
  const [input, setInput] = useState('');
  const [bad, setBad] = useState(false);
  const id = youTubeId(board.youtubeUrl);
  if (!id) {
    const show = (e) => {
      e.preventDefault();
      if (youTubeId(input)) patch({ youtubeUrl: input.trim() });
      else setBad(true);
    };
    return (
      <form className="col middle" onSubmit={show}>
        <label className="label">Länk till YouTube-video
          <input className="field" value={input} onChange={(e) => { setInput(e.target.value); setBad(false); }} placeholder="https://www.youtube.com/watch?v=..." />
        </label>
        {bad && <p className="error" role="alert">Länken känns inte igen. Kopiera den från YouTube och försök igen.</p>}
        <button className="btn primary"><Play /> Visa video</button>
      </form>
    );
  }
  return (
    <div className="col">
      <iframe
        className="video"
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
        title="YouTube-video"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
      {selected && <button className="btn" onClick={() => { setInput(''); patch({ youtubeUrl: '' }); }}>Byt video</button>}
    </div>
  );
};

const AgendaWidget = ({ board, patch, selected }) => {
  const items = board.agendaItems;
  const setItems = (agendaItems) => patch({ agendaItems });
  const edit = (i, d) => setItems(items.map((it, n) => (n === i ? { ...it, ...d } : it)));
  const [text, setText] = useState('');
  const [icon, setIcon] = useState('📋');
  const [dragId, setDragId] = useState(null);
  const list = useRef();

  const move = (from, to) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    setItems(next);
  };
  const dragOver = (e) => {
    if (dragId === null) return;
    const from = items.findIndex((it) => it.id === dragId);
    const rows = [...list.current.children].map((r) => r.getBoundingClientRect());
    // Byt plats först när pekaren passerat grannens mitt, annars fladdrar raderna.
    if (from > 0 && e.clientY < rows[from - 1].top + rows[from - 1].height / 2) move(from, from - 1);
    else if (from < items.length - 1 && e.clientY > rows[from + 1].top + rows[from + 1].height / 2) move(from, from + 1);
  };
  const add = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setItems([...items, { id: Date.now(), icon, text: text.trim(), done: false }]);
    setText('');
  };
  const icons = (value) => [...new Set([value, ...AGENDA_ICONS])].map((ic) => <option key={ic}>{ic}</option>);

  return (
    <div className={`col agenda${selected ? ' editing' : ''}`}>
      <ul className="scroll" ref={list} data-nodrag={selected || undefined}>
        {items.map((it, i) => (
          <li key={it.id} className={`${it.done ? 'done' : ''}${dragId === it.id ? ' dragging' : ''}`}>
            {selected && (
              <button
                className="grip"
                aria-label={`Flytta ${it.text}. Använd piltangenterna upp och ner.`}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDragId(it.id); }}
                onPointerMove={dragOver}
                onPointerUp={() => setDragId(null)}
                onPointerCancel={() => setDragId(null)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp') { e.preventDefault(); move(i, i - 1); }
                  if (e.key === 'ArrowDown') { e.preventDefault(); move(i, i + 1); }
                }}
              ><GripVertical /></button>
            )}
            <button className="check" role="checkbox" aria-checked={it.done} aria-label={`${it.text} klar`} onClick={() => edit(i, { done: !it.done })}>
              {it.done && <Check strokeWidth={3} />}
            </button>
            {selected
              ? <select className="icon-select" value={it.icon} onChange={(e) => edit(i, { icon: e.target.value })} aria-label="Symbol">{icons(it.icon)}</select>
              : <span className="agenda-icon">{it.icon}</span>}
            {selected
              ? <input className="field grow" value={it.text} onChange={(e) => edit(i, { text: e.target.value })} aria-label="Aktivitet" />
              : <span className="agenda-text">{it.text}</span>}
            {selected && <button className="ghost" onClick={() => setItems(items.filter((_, n) => n !== i))} aria-label={`Ta bort ${it.text}`}><Trash2 /></button>}
          </li>
        ))}
      </ul>
      {!items.length && !selected && <p className="hint">Klicka här för att lägga till aktiviteter.</p>}
      {selected && (
        <form className="row" onSubmit={add}>
          <select className="icon-select" value={icon} onChange={(e) => setIcon(e.target.value)} aria-label="Symbol för ny aktivitet">{icons(icon)}</select>
          <input className="field grow" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ny aktivitet" aria-label="Ny aktivitet" />
          <button className="btn primary" aria-label="Lägg till"><Plus /></button>
        </form>
      )}
    </div>
  );
};

const NotesWidget = ({ board, patch }) => (
  <textarea className="notes" value={board.notesText} onChange={(e) => patch({ notesText: e.target.value })} placeholder="Skriv här..." aria-label="Anteckningar" />
);

const DOTS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const rollDie = () => 1 + Math.floor(Math.random() * 6);

const DiceWidget = ({ board, patch }) => {
  const [both, setVals] = useState([3, 5]);
  const vals = both.slice(0, board.diceCount);
  const [rolling, setRolling] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearInterval(timer.current), []);

  const roll = () => {
    let n = 0;
    setRolling(true);
    timer.current = setInterval(() => {
      setVals((v) => v.map(rollDie));
      if (++n >= 10) { clearInterval(timer.current); setRolling(false); }
    }, 60);
  };
  return (
    <div className="col">
      <div className="segment">
        {[1, 2].map((n) => (
          <button key={n} className={vals.length === n ? 'on' : ''} disabled={rolling} onClick={() => patch({ diceCount: n })}>
            {n} {n === 1 ? 'tärning' : 'tärningar'}
          </button>
        ))}
      </div>
      <div className={`dice${rolling ? ' rolling' : ''}`}>
        {vals.map((v, i) => (
          <svg key={i} viewBox="0 0 100 100" role="img" aria-label={String(v)}>
            <rect x="3" y="3" width="94" height="94" rx="20" />
            {DOTS[v].map((d) => <circle key={d} cx={26 + (d % 3) * 24} cy={26 + Math.floor(d / 3) * 24} r="9" />)}
          </svg>
        ))}
      </div>
      {vals.length > 1 && <div className="sum">Summa <b>{rolling ? '–' : vals[0] + vals[1]}</b></div>}
      <button className="btn primary" onClick={roll} disabled={rolling}><Dices /> Kasta</button>
    </div>
  );
};

const WorkFormatWidget = ({ board, patch, selected }) => {
  const current = WORK_FORMATS[board.workFormatIdx] || WORK_FORMATS[0];
  return (
    <div className="col">
      <div className={`work ${current.tone}`}>
        <div className="work-icon">{current.icon}</div>
        <h2>{current.title}</h2>
        <p>{current.sub}</p>
      </div>
      {selected && (
        <div className="work-pick">
          {WORK_FORMATS.map((f, i) => (
            <button key={f.title} className={`btn${f === current ? ' on' : ''}`} onClick={() => patch({ workFormatIdx: i })}>{f.icon} {f.title}</button>
          ))}
        </div>
      )}
    </div>
  );
};

const NamesEditor = ({ board, patch, onDone }) => (
  <div className="col">
    <label className="label grow">Klasslista, ett namn per rad eller med kommatecken
      <textarea className="field grow" value={board.namesList} onChange={(e) => patch({ namesList: e.target.value, remaining: null, randomizerChosen: null })} />
    </label>
    <button className="btn primary" onClick={onDone}>Klar</button>
  </div>
);

const RandomizerWidget = ({ board, patch, selected }) => {
  const [editing, setEditing] = useState(false);
  const [spin, setSpin] = useState(null);
  const timer = useRef();
  useEffect(() => () => clearInterval(timer.current), []);

  const all = parseNames(board.namesList);
  const pool = board.remaining ?? all;

  const pick = () => {
    const from = pool.length ? pool : all; // alla har varit: börja om
    if (!from.length) return;
    const i = Math.floor(Math.random() * from.length);
    let n = 0;
    setSpin(from[0]);
    timer.current = setInterval(() => {
      if (++n < 12) return setSpin(from[Math.floor(Math.random() * from.length)]);
      clearInterval(timer.current);
      setSpin(null);
      patch({ randomizerChosen: from[i], remaining: from.filter((_, k) => k !== i) });
    }, 60);
  };

  if (selected && editing) return <NamesEditor board={board} patch={patch} onDone={() => setEditing(false)} />;
  return (
    <div className="col">
      <div className={`chosen${spin ? ' spinning' : ''}`} aria-live="polite">{spin || board.randomizerChosen || 'Vem blir det?'}</div>
      <p className="hint">{pool.length ? `${pool.length} av ${all.length} kvar` : all.length ? 'Alla har varit. Nästa gång börjar det om.' : 'Klasslistan är tom.'}</p>
      <div className="row">
        <button className="btn primary grow" onClick={pick} disabled={Boolean(spin) || !all.length}><Shuffle /> Slumpa</button>
        {selected && <button className="btn" onClick={() => setEditing(true)} aria-label="Ändra klasslistan" title="Ändra klasslistan"><Pencil /></button>}
        <button className="btn" onClick={() => patch({ remaining: null, randomizerChosen: null })} disabled={Boolean(spin)} aria-label="Börja om" title="Börja om"><RotateCcw /></button>
      </div>
    </div>
  );
};

const GroupWidget = ({ board, patch, selected }) => {
  const names = parseNames(board.namesList);
  const make = () => {
    const groups = Array.from({ length: board.numGroups }, () => []);
    shuffle(names).forEach((n, i) => groups[i % groups.length].push(n));
    patch({ createdGroups: groups.filter((g) => g.length) });
  };
  if (!board.createdGroups.length) {
    return (
      <div className="col">
        <label className="label grow">Klasslista, {names.length} namn
          <textarea className="field grow" value={board.namesList} onChange={(e) => patch({ namesList: e.target.value, remaining: null, randomizerChosen: null })} />
        </label>
        <label className="label">Antal grupper: {board.numGroups}
          <input type="range" min="2" max="12" value={board.numGroups} onChange={(e) => patch({ numGroups: Number(e.target.value) })} />
        </label>
        <button className="btn primary" onClick={make} disabled={!names.length}><Shuffle /> Skapa grupper</button>
      </div>
    );
  }
  return (
    <div className="col">
      <div className="groups scroll">
        {board.createdGroups.map((g, i) => (
          <div key={i}><h3>Grupp {i + 1}</h3><ul>{g.map((n, k) => <li key={k}>{n}</li>)}</ul></div>
        ))}
      </div>
      {selected && (
        <div className="row">
          <button className="btn primary grow" onClick={make}><Shuffle /> Blanda om</button>
          <button className="btn" onClick={() => patch({ createdGroups: [] })}>Ändra</button>
        </div>
      )}
    </div>
  );
};

const SoundWidget = ({ board, patch, selected }) => {
  const [level, setLevel] = useState(null); // null = mikrofonen är av
  const [blocked, setBlocked] = useState(false);
  const stop = useRef(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; stop.current?.(); };
  }, []);

  // Ljudet mäts bara här i webbläsaren. Inget spelas in eller skickas.
  const start = async () => {
    setBlocked(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { autoGainControl: false, noiseSuppression: false, echoCancellation: false } });
      const ctx = new AudioContext();
      const end = () => { stream.getTracks().forEach((t) => t.stop()); ctx.close(); };
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      await ctx.resume();
      if (!alive.current) return end();
      const data = new Float32Array(analyser.fftSize);
      let smooth = 0;
      const id = setInterval(() => {
        analyser.getFloatTimeDomainData(data);
        const db = 20 * Math.log10(Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length) || 1e-6);
        const now = Math.max(0, Math.min(100, ((db + 65) / 55) * 100)); // -65 dB är tyst, -10 dB är fullt
        smooth += (now - smooth) * (now > smooth ? 0.35 : 0.12);
        setLevel(Math.round(smooth));
      }, 100);
      stop.current = () => { clearInterval(id); source.disconnect(); end(); stop.current = null; };
      setLevel(0);
    } catch {
      setBlocked(true);
    }
  };

  if (level === null) {
    return (
      <div className="col middle">
        <p className="hint">Visar hur högt det låter i klassrummet. Inget spelas in.</p>
        {blocked && <p className="error" role="alert">Mikrofonen går inte att använda. Tillåt den i webbläsarens adressfält och försök igen.</p>}
        <button className="btn primary" onClick={start}><Mic /> Starta mikrofonen</button>
      </div>
    );
  }
  const limit = board.soundLimit;
  const state = level > limit ? 'high' : level > limit * 0.75 ? 'mid' : 'low';
  return (
    <div className="col">
      <div className={`sound-text ${state}`}>{{ low: 'Lagom', mid: 'Börjar bli högt', high: 'För högt' }[state]}</div>
      <div className="meter" role="meter" aria-label="Ljudnivå" aria-valuenow={level} aria-valuemin={0} aria-valuemax={100}>
        {Array.from({ length: 20 }, (_, i) => {
          const v = i * 5;
          return <i key={i} className={`${v > limit ? 'high' : v > limit * 0.75 ? 'mid' : 'low'}${level > v ? ' lit' : ''}`} style={{ height: `${35 + i * 3.4}%` }} />;
        })}
      </div>
      {selected && (
        <div className="row sound-set">
          <label className="label grow">Gräns för hög nivå
            <input type="range" min="15" max="95" step="5" value={limit} onChange={(e) => patch({ soundLimit: Number(e.target.value) })} />
          </label>
          <button className="btn" onClick={() => { stop.current?.(); setLevel(null); }}><MicOff /> Stäng av</button>
        </div>
      )}
    </div>
  );
};

const ScoreWidget = ({ board, patch, selected }) => {
  const teams = board.teams;
  const edit = (id, d) => patch({ teams: teams.map((t) => (t.id === id ? { ...t, ...d } : t)) });
  return (
    <div className="col">
      <div className="teams">
        {teams.map((t, i) => (
          <div key={t.id} className={`team t${i % 4}`}>
            {selected
              ? <input className="field" value={t.name} onChange={(e) => edit(t.id, { name: e.target.value })} aria-label="Lagets namn" />
              : <h3>{t.name}</h3>}
            <div className="points">{t.points}</div>
            <div className="row">
              <button className="btn" onClick={() => edit(t.id, { points: Math.max(0, t.points - 1) })} aria-label={`Minus ett till ${t.name}`}><Minus /></button>
              <button className="btn grow" onClick={() => edit(t.id, { points: t.points + 1 })} aria-label={`Plus ett till ${t.name}`}><Plus /></button>
            </div>
          </div>
        ))}
      </div>
      {selected && (
        <div className="row">
          <button className="btn grow" disabled={teams.length >= 6} onClick={() => patch({ teams: [...teams, { id: Date.now(), name: `Lag ${teams.length + 1}`, points: 0 }] })}><Plus /> Lag</button>
          <button className="btn grow" disabled={teams.length <= 1} onClick={() => patch({ teams: teams.slice(0, -1) })}><Minus /> Lag</button>
          <button className="btn grow" onClick={() => patch({ teams: teams.map((t) => ({ ...t, points: 0 })) })}><RotateCcw /> Nolla</button>
        </div>
      )}
    </div>
  );
};

const LightWidget = ({ board, patch }) => (
  <div className="light" role="radiogroup" aria-label="Trafikljus">
    {['Rött', 'Gult', 'Grönt'].map((name, i) => (
      <button key={name} role="radio" aria-checked={board.light === i} aria-label={name} className={`lamp l${i}`} onClick={() => patch({ light: i })} />
    ))}
  </div>
);

/* ---------- Elevsvar ---------- */

const useAnswers = (kind, boardId, active) => {
  const [state, setState] = useState({ answers: [], error: false });
  useEffect(() => {
    if (!active) return;
    let stop = () => {};
    let gone = false;
    setState({ answers: [], error: false });
    const fail = () => setState((s) => ({ ...s, error: true }));
    (async () => {
      const cloud = await loadCloud();
      await cloud.ensureUser().catch(() => {});
      if (gone) return;
      stop = cloud.watchAnswers(kind, boardId, (answers) => setState({ answers, error: false }), fail);
    })().catch(fail);
    return () => { gone = true; stop(); };
  }, [kind, boardId, active]);
  return state;
};

const QrCode = ({ student, boardId, question }) => {
  const url = `${location.href.split(/[?#]/)[0]}?${new URLSearchParams({ student, boardId, q: question })}`;
  const { size, path } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
    return { size: n + 4, path: d };
  }, [url]);
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label="QR-kod till elevernas svarssida" data-url={url}>
      <rect width={size} height={size} fill="#fff" /><path d={path} fill="#1d241a" />
    </svg>
  );
};

const QuestionForm = ({ label, value, onChange, onStart }) => (
  <form className="col middle" onSubmit={(e) => { e.preventDefault(); onStart(); }}>
    <label className="label">{label}
      <textarea className="field" rows={2} maxLength={200} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
    <button className="btn primary" disabled={!value.trim()}><Play /> Starta</button>
  </form>
);

const RoundButtons = ({ onEdit, onNew }) => (
  <div className="row">
    <button className="btn" onClick={onEdit}><Pencil /> Ändra frågan</button>
    <button className="btn" onClick={onNew} title="Börja om med noll svar och en ny QR-kod"><RotateCcw /> Ny omgång</button>
  </div>
);

const CloudError = () => <p className="error" role="alert">Svaren kan inte hämtas just nu. Kolla nätet och ladda om sidan.</p>;

const CheckInWidget = ({ board, patch, selected }) => {
  const { checkInQuestion: question, checkInActive: active, rounds } = board;
  const { answers, error } = useAnswers('checkins', rounds.checkin, active);
  if (!active) {
    return <QuestionForm label="Fråga till eleverna" value={question} onChange={(q) => patch({ checkInQuestion: q })} onStart={() => patch({ checkInActive: true })} />;
  }
  const counts = MOODS.map((m) => answers.filter((a) => a.emoji === m.emoji).length);
  const max = Math.max(...counts, 4);
  return (
    <div className="col">
      <h2 className="question">{question}</h2>
      <div className="checkin">
        <QrCode student="checkin" boardId={rounds.checkin} question={question} />
        <div className="bars">
          {MOODS.map((m, i) => (
            <div key={m.emoji} aria-label={`${m.label}: ${counts[i]}`}>
              <b>{counts[i]}</b>
              <div className="bar-track"><div className="bar" style={{ height: `${(counts[i] / max) * 100}%` }} /></div>
              <span>{m.emoji}</span>
            </div>
          ))}
        </div>
      </div>
      {error && <CloudError />}
      {selected && <RoundButtons onEdit={() => patch({ checkInActive: false })} onNew={() => patch({ rounds: { ...rounds, checkin: newRounds().checkin } })} />}
    </div>
  );
};

const millis = (t) => t?.toMillis?.() ?? 0;

const ExitTicketWidget = ({ board, patch, selected }) => {
  const { exitTicketQuestion: question, exitTicketActive: active, rounds } = board;
  const { answers, error } = useAnswers('exittickets', rounds.exitticket, active);
  const tickets = useMemo(() => [...answers].sort((a, b) => millis(a.timestamp) - millis(b.timestamp)), [answers]);
  if (!active) {
    return <QuestionForm label="Fråga till eleverna" value={question} onChange={(q) => patch({ exitTicketQuestion: q })} onStart={() => patch({ exitTicketActive: true })} />;
  }
  return (
    <div className="col">
      <div className="exit-head">
        <div><h2 className="question">{question}</h2><p className="hint">{tickets.length} svar</p></div>
        <QrCode student="exitticket" boardId={rounds.exitticket} question={question} />
      </div>
      <div className="tickets scroll">
        {tickets.map((t) => <div key={t.id} className="ticket"><b>{t.name}</b><p>{t.text}</p></div>)}
        {!tickets.length && !error && <p className="hint">Väntar på svar...</p>}
      </div>
      {error && <CloudError />}
      {selected && <RoundButtons onEdit={() => patch({ exitTicketActive: false })} onNew={() => patch({ rounds: { ...rounds, exitticket: newRounds().exitticket } })} />}
    </div>
  );
};

// Ordningen här är ordningen i dockan. group: true ger en avdelare före knappen, tint är ikonens färg.
export const WIDGETS = {
  clock: { title: 'Klocka', Icon: Clock, Content: ClockWidget, tint: 'gold' },
  timer: { title: 'Timer', Icon: AlarmClock, Content: TimerWidget, tint: 'gold' },
  timetimer: { title: 'Time Timer', Icon: Hourglass, Content: TimeTimerWidget, tint: 'gold' },
  agenda: { title: 'Agenda', Icon: CalendarCheck, Content: AgendaWidget, tint: 'green', group: true },
  notes: { title: 'Anteckning', Icon: NotebookPen, Content: NotesWidget, tint: 'green' },
  bildstod: { title: 'Bildstöd', Icon: Image, Content: PictureWidget, tint: 'green' },
  youtube: { title: 'YouTube', Icon: MonitorPlay, Content: YouTubeWidget, tint: 'green' },
  workformat: { title: 'Arbetssätt', Icon: Volume2, Content: WorkFormatWidget, tint: 'red', group: true },
  sound: { title: 'Ljudnivå', Icon: AudioLines, Content: SoundWidget, tint: 'red' },
  light: { title: 'Trafikljus', Icon: TrafficCone, Content: LightWidget, tint: 'red' },
  randomizer: { title: 'Slumpa elev', Icon: Shuffle, Content: RandomizerWidget, tint: 'blue', group: true },
  group: { title: 'Grupper', Icon: Users, Content: GroupWidget, tint: 'blue' },
  dice: { title: 'Tärning', Icon: Dices, Content: DiceWidget, tint: 'blue' },
  score: { title: 'Poäng', Icon: Trophy, Content: ScoreWidget, tint: 'blue' },
  checkin: { title: 'Incheckning', Icon: SmilePlus, Content: CheckInWidget, tint: 'green', group: true },
  exitticket: { title: 'Exit ticket', Icon: MessageSquareText, Content: ExitTicketWidget, tint: 'green' },
};
