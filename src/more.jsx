// Fler verktyg: schema, kalender, nedräkning, stoppur, omröstning, bild, PDF, bädda in, länk och QR-kod.
import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Eye, EyeOff, FileUp, ImagePlus, Pause, Pencil, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { CloudError, fmt, pad, Qr, RoundButtons, studentUrl, useAnswers } from './widgets.jsx';
import { newId, newRounds } from './board.js';
import { Picture, PicturePicker, SidePanel } from './Pictures.jsx';
import { shrinkImage } from './image.js';
import { embedUrl, webUrl } from './links.js';

const useNow = (ms) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
};

/* ---------- Tid ---------- */

const toMin = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
const toTime = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;

export const ScheduleWidget = ({ board, patch, selected }) => {
  const now = useNow(5000);
  const [picking, setPicking] = useState(null);
  const rows = board.schedule;
  const set = (schedule) => patch({ schedule });
  const edit = (id, d) => set(rows.map((r) => (r.id === id ? { ...r, ...d } : r)));
  const minute = now.getHours() * 60 + now.getMinutes();
  const add = () => {
    const start = rows.length ? toMin(rows.at(-1).end) : 8 * 60;
    set([...rows, { id: newId(), start: toTime(start), end: toTime(Math.min(start + 50, 1439)), text: '', pic: null }]);
  };

  const row = selected && rows.find((r) => r.id === picking);
  if (selected) {
    return (
      <div className="col schedule editing">
        <ul className="scroll" data-nodrag>
          {rows.map((r) => (
            <li key={r.id}>
              <input type="time" className="field time" value={r.start} onChange={(e) => edit(r.id, { start: e.target.value })} aria-label="Börjar" />
              <input type="time" className="field time" value={r.end} onChange={(e) => edit(r.id, { end: e.target.value })} aria-label="Slutar" />
              <button className="pic-button" onClick={() => setPicking(r.id)} aria-label="Välj bild">{r.pic || r.icon ? <Picture item={r} /> : <ImagePlus />}</button>
              <input className="field grow" value={r.text} onChange={(e) => edit(r.id, { text: e.target.value })} placeholder="Lektion" aria-label="Lektion" />
              <button className="ghost" onClick={() => set(rows.filter((x) => x.id !== r.id))} aria-label={`Ta bort ${r.text}`}><Trash2 /></button>
            </li>
          ))}
        </ul>
        <button className="btn primary" onClick={add}><Plus /> Lägg till rad</button>
        {row && (
          <SidePanel title="Välj bild" layout={board.layout.schedule} onClose={() => setPicking(null)}>
            <button className="btn" onClick={() => { edit(picking, { pic: null, icon: null }); setPicking(null); }}>Ingen bild</button>
            <PicturePicker isOn={(p) => Boolean(p.pic) && p.pic === row.pic} onPick={(p) => { edit(picking, { pic: p.pic ?? null, icon: p.icon ?? null, text: row.text || p.label }); setPicking(null); }} />
          </SidePanel>
        )}
      </div>
    );
  }
  if (!rows.length) {
    return <div className="col middle"><p className="hint">Inget schema än.</p><button className="btn primary" onClick={add}><Plus /> Lägg till första lektionen</button></div>;
  }
  return (
    <div className="col schedule">
      <ul className="scroll">
        {[...rows].sort((a, b) => toMin(a.start) - toMin(b.start)).map((r) => {
          const start = toMin(r.start), end = toMin(r.end);
          const on = minute >= start && minute < end;
          return (
            <li key={r.id} className={on ? 'now' : minute >= end ? 'past' : ''} aria-current={on || undefined}>
              <span className="when">{r.start}–{r.end}</span>
              {(r.pic || r.icon) && <Picture item={r} />}
              <span className="what">{r.text}{on && <small>{end - minute} min kvar</small>}</span>
              {on && <i className="progress" style={{ width: `${((minute - start) / (end - start)) * 100}%` }} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const weekNumber = (d) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
};

export const CalendarWidget = () => {
  const now = useNow(60000);
  const [offset, setOffset] = useState(0);
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const weeks = Array.from({ length: Math.ceil((lead + days) / 7) }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => new Date(first.getFullYear(), first.getMonth(), w * 7 + d - lead + 1)));
  return (
    <div className="col calendar">
      <div className="cal-head">
        <button className="btn" onClick={() => setOffset(offset - 1)} aria-label="Förra månaden"><ChevronLeft /></button>
        <button className="cal-title" onClick={() => setOffset(0)} title="Gå till i dag">{first.toLocaleDateString('sv-SE', { month: 'long', year: 'numeric' })}</button>
        <button className="btn" onClick={() => setOffset(offset + 1)} aria-label="Nästa månad"><ChevronRight /></button>
      </div>
      <table>
        <thead><tr><th>v.</th>{['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön'].map((d) => <th key={d}>{d}</th>)}</tr></thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={+week[0]}>
              <th>{weekNumber(week[0])}</th>
              {week.map((d) => (
                <td key={+d} className={`${d.getMonth() !== first.getMonth() ? 'other' : ''}${d.getDay() === 0 ? ' sun' : ''}${d.toDateString() === now.toDateString() ? ' today' : ''}`}><span>{d.getDate()}</span></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const CountdownWidget = ({ board, patch, selected }) => {
  const now = useNow(60000);
  const { title, date } = board.countdown;
  const set = (d) => patch({ countdown: { ...board.countdown, ...d } });
  if (selected || !date) {
    return (
      <div className="col middle">
        <label className="label">Vad räknar ni ner till?
          <input className="field" value={title} onChange={(e) => set({ title: e.target.value })} placeholder="T.ex. sportlovet" />
        </label>
        <label className="label">Datum
          <input type="date" className="field" value={date} onChange={(e) => set({ date: e.target.value })} />
        </label>
      </div>
    );
  }
  const [y, m, d] = date.split('-').map(Number);
  const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return (
    <div className="center countdown">
      {days === 0 ? <div className="count-big word">I dag!</div> : <div className="count-big">{Math.abs(days)}</div>}
      <p>{days > 0 ? `${days === 1 ? 'dag' : 'dagar'} till` : days < 0 ? `${days === -1 ? 'dag' : 'dagar'} sedan` : ''} {title || new Date(y, m - 1, d).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long' })}</p>
    </div>
  );
};

export const StopwatchWidget = ({ board, patch }) => {
  const { startAt, sum } = board.stopwatch;
  const running = startAt !== null;
  const [, tick] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => tick((n) => n + 1), 100);
    return () => clearInterval(id);
  }, [running]);
  const ms = sum + (running ? Date.now() - startAt : 0);
  const set = (stopwatch) => patch({ stopwatch });
  return (
    <div className="col">
      <div className="timer-time stopwatch" role="timer"><span>{fmt(Math.floor(ms / 1000))}<small>,{Math.floor(ms / 100) % 10}</small></span></div>
      <div className="row">
        <button className={`btn grow ${running ? 'gold' : 'primary'}`} onClick={() => set(running ? { startAt: null, sum: ms } : { startAt: Date.now(), sum })}>
          {running ? <><Pause /> Stopp</> : <><Play /> {sum ? 'Fortsätt' : 'Starta'}</>}
        </button>
        <button className="btn" onClick={() => set({ startAt: null, sum: 0 })} aria-label="Nollställ" title="Nollställ"><RotateCcw /></button>
      </div>
    </div>
  );
};

/* ---------- Omröstning ---------- */

const LETTERS = 'ABCDEF';

export const PollWidget = ({ board, patch, selected }) => {
  const { question, options, active, hidden } = board.poll;
  const { rounds } = board;
  const set = (d) => patch({ poll: { ...board.poll, ...d } });
  // Rösterna ligger i samma samling som incheckningen: emoji är alternativets bokstav.
  const { answers, error, owner } = useAnswers('checkins', rounds.poll, active);
  const filled = options.filter((o) => o.trim());

  if (!active) {
    return (
      <form className="col poll-form" onSubmit={(e) => { e.preventDefault(); set({ options: filled, active: true }); patch({ rounds: { ...rounds, poll: newRounds().poll } }); }}>
        <input className="field" value={question} maxLength={200} onChange={(e) => set({ question: e.target.value })} placeholder="Fråga" aria-label="Fråga" />
        <div className="scroll grow poll-options" data-nodrag>
          {options.map((o, i) => (
            <div key={i} className="row">
              <b>{LETTERS[i]}</b>
              <input className="field grow" value={o} maxLength={80} onChange={(e) => set({ options: options.map((x, n) => (n === i ? e.target.value : x)) })} placeholder={`Alternativ ${i + 1}`} aria-label={`Alternativ ${LETTERS[i]}`} />
              {options.length > 2 && <button type="button" className="ghost" onClick={() => set({ options: options.filter((_, n) => n !== i) })} aria-label={`Ta bort alternativ ${LETTERS[i]}`}><Trash2 /></button>}
            </div>
          ))}
          {options.length < 6 && <button type="button" className="btn" onClick={() => set({ options: [...options, ''] })}><Plus /> Alternativ</button>}
        </div>
        <button className="btn primary" disabled={!question.trim() || filled.length < 2}><Play /> Starta</button>
      </form>
    );
  }
  const counts = options.map((_, i) => answers.filter((a) => a.emoji === LETTERS[i]).length);
  const total = counts.reduce((a, b) => a + b, 0);
  return (
    <div className="col">
      <div className="exit-head">
        <div><h2 className="question">{question}</h2><p className="hint">{total} {total === 1 ? 'röst' : 'röster'}</p></div>
        <Qr value={studentUrl('poll', rounds.poll, owner, question, options)} label="QR-kod till omröstningen" />
      </div>
      <div className="poll-bars">
        {options.map((o, i) => (
          <div key={i}>
            {!hidden && <i style={{ width: `${total ? (counts[i] / total) * 100 : 0}%` }} />}
            <span><b>{LETTERS[i]}</b> {o}</span>{!hidden && <b>{counts[i]}</b>}
          </div>
        ))}
      </div>
      {error && <CloudError />}
      <button className="btn" onClick={() => set({ hidden: !hidden })}>{hidden ? <><Eye /> Visa resultat</> : <><EyeOff /> Dölj resultat</>}</button>
      {selected && <RoundButtons onEdit={() => set({ active: false })} onNew={() => patch({ rounds: { ...rounds, poll: newRounds().poll } })} />}
    </div>
  );
};

/* ---------- Media ---------- */

const FileButton = ({ accept, onFile, children }) => (
  <label className="btn primary">{children}
    <input type="file" hidden accept={accept} onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) onFile(f); }} />
  </label>
);

export const ImageWidget = ({ board, patch, selected }) => {
  const [bad, setBad] = useState(false);
  const load = async (file) => {
    try { patch({ imageData: await shrinkImage(file, 1000, 'image/webp', 0.75) }); setBad(false); } catch { setBad(true); }
  };
  return (
    <div className={`col ${board.imageData ? '' : 'middle'}`}>
      {board.imageData
        ? <img className="picture-file" src={board.imageData} alt="Uppladdad bild" draggable={false} />
        : <p className="hint">Visa ett foto, en karta eller en sida ur en bok.</p>}
      {bad && <p className="error" role="alert">Bilden gick inte att läsa. Prova en jpg eller png.</p>}
      {(selected || !board.imageData) && <FileButton accept="image/*" onFile={load}><ImagePlus /> {board.imageData ? 'Byt bild' : 'Välj bild'}</FileButton>}
    </div>
  );
};

let openPdf = null; // ligger bara i minnet: pdf:er är för stora att spara med tavlan
export const PdfWidget = ({ selected }) => {
  const [pdf, setPdf] = useState(openPdf);
  const [bad, setBad] = useState(false);
  const load = (file) => {
    if (file.type !== 'application/pdf') return setBad(true);
    if (openPdf) URL.revokeObjectURL(openPdf);
    openPdf = URL.createObjectURL(file);
    setPdf(openPdf);
    setBad(false);
  };
  return (
    <div className={`col ${pdf ? '' : 'middle'}`}>
      {pdf ? <iframe className="video paper" src={pdf} title="PDF" /> : <p className="hint">Filen stannar på datorn. Den sparas inte med tavlan, så välj den igen nästa gång.</p>}
      {bad && <p className="error" role="alert">Filen är inte en PDF.</p>}
      {(selected || !pdf) && <FileButton accept="application/pdf" onFile={load}><FileUp /> {pdf ? 'Byt PDF' : 'Välj PDF'}</FileButton>}
    </div>
  );
};

const LinkForm = ({ label, hint, placeholder, onSave, parse }) => {
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  return (
    <form className="col middle" onSubmit={(e) => { e.preventDefault(); const url = parse(text); if (url) onSave(url); else setBad(true); }}>
      <label className="label">{label}
        <input className="field" value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} placeholder={placeholder} />
      </label>
      {bad ? <p className="error" role="alert">Länken går inte att använda. Kontrollera att den är rätt kopierad.</p> : hint && <p className="hint">{hint}</p>}
      <button className="btn primary" disabled={!text.trim()}>Visa</button>
    </form>
  );
};

export const EmbedWidget = ({ board, patch, selected }) => {
  const url = embedUrl(board.embed);
  if (!url) {
    return <LinkForm label="Länk eller inbäddningskod" placeholder="https://" parse={embedUrl} onSave={(embed) => patch({ embed })}
      hint="Fungerar med till exempel Google Presentationer, Padlet och Genially. Vissa sidor tillåter inte att de visas här." />;
  }
  return (
    <div className="col">
      <iframe className="video paper" src={url} title="Inbäddad sida" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation" allow="autoplay; fullscreen; encrypted-media" allowFullScreen />
      {selected && (
        <div className="row">
          <a className="btn grow" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink /> Öppna i egen flik</a>
          <button className="btn" onClick={() => patch({ embed: '' })}>Byt sida</button>
        </div>
      )}
    </div>
  );
};

export const LinkWidget = ({ board, patch, selected }) => {
  const { url, title } = board.link;
  const safe = webUrl(url);
  const set = (d) => patch({ link: { ...board.link, ...d } });
  if (!safe) return <LinkForm label="Länk" placeholder="https://" parse={webUrl} onSave={(u) => set({ url: u })} />;
  return (
    <div className="col">
      <a className="big-link" href={safe} target="_blank" rel="noopener noreferrer"><span><b>{title || new URL(safe).hostname.replace(/^www\./, '')}</b> <ExternalLink /></span></a>
      {selected && (
        <div className="row">
          <input className="field grow" value={title} onChange={(e) => set({ title: e.target.value })} placeholder="Text på knappen" aria-label="Text på knappen" />
          <button className="btn" onClick={() => set({ url: '' })}>Byt länk</button>
        </div>
      )}
    </div>
  );
};

export const QrWidget = ({ board, patch, selected }) => {
  const { url, title } = board.qr;
  const value = useMemo(() => webUrl(url), [url]);
  const set = (d) => patch({ qr: { ...board.qr, ...d } });
  if (!value) return <LinkForm label="Länk som eleverna ska öppna" placeholder="https://" parse={(t) => (t.length < 1000 ? webUrl(t) : null)} onSave={(u) => set({ url: u })} />;
  return (
    <div className="col qr-widget">
      <Qr value={value} label="QR-kod" />
      {!selected && title && <h2 className="question">{title}</h2>}
      {selected && (
        <div className="row">
          <input className="field grow" value={title} onChange={(e) => set({ title: e.target.value })} placeholder="Text under koden" aria-label="Text under koden" />
          <button className="btn" onClick={() => set({ url: '' })}><Pencil /> Byt</button>
        </div>
      )}
    </div>
  );
};
