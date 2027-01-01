import { useEffect, useState } from 'react';
import { loadCloud } from './cloudLoader.js';
import { MOODS } from './data.js';

const useSend = (kind, boardId) => {
  const [status, setStatus] = useState('idle');
  useEffect(() => {
    loadCloud().then((c) => c.ensureUser()).catch(() => {});
  }, []);
  const send = async (data) => {
    setStatus('sending');
    try {
      const cloud = await loadCloud();
      await cloud.ensureUser();
      await cloud.sendAnswer(kind, { boardId, ...data });
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };
  return [status, send];
};

const Page = ({ boardId, status, sentText, children }) => (
  <main className="student">
    {!boardId ? <p className="student-msg">Länken är inte komplett. Skanna QR-koden på tavlan igen.</p>
      : status === 'sent' ? <p className="student-msg" role="status">{sentText}</p>
      : children}
    {status === 'error' && <p className="student-error" role="alert">Svaret skickades inte. Kolla nätet och försök igen.</p>}
  </main>
);

export const StudentCheckIn = ({ boardId, question }) => {
  const [status, send] = useSend('checkins', boardId);
  return (
    <Page boardId={boardId} status={status} sentText="Tack för ditt svar! ✨">
      <h1>{question || 'Hur mår du idag?'}</h1>
      <div className="student-moods">
        {MOODS.map(({ emoji, label }) => (
          <button key={emoji} aria-label={label} disabled={status === 'sending'} onClick={() => send({ emoji })}>{emoji}</button>
        ))}
      </div>
    </Page>
  );
};

export const StudentPoll = ({ boardId, question, options }) => {
  const [status, send] = useSend('checkins', boardId);
  return (
    <Page boardId={boardId} status={status} sentText="Tack för din röst!">
      <h1>{question}</h1>
      <div className="student-options">
        {options.slice(0, 6).map((o, i) => (
          <button key={i} disabled={status === 'sending'} onClick={() => send({ emoji: 'ABCDEF'[i] })}><b>{'ABCDEF'[i]}</b> {o}</button>
        ))}
      </div>
    </Page>
  );
};

export const StudentExitTicket = ({ boardId, question }) => {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [status, send] = useSend('exittickets', boardId);
  const ready = name.trim() && text.trim() && status !== 'sending';
  return (
    <Page boardId={boardId} status={status} sentText="Skickat! Kolla på tavlan. 📌">
      <h1>{question || 'Din kommentar?'}</h1>
      <form onSubmit={(e) => { e.preventDefault(); if (ready) send({ name: name.trim(), text: text.trim() }); }}>
        <label>Ditt namn
          <input value={name} maxLength={60} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
        </label>
        <label>Ditt svar
          <textarea value={text} maxLength={600} rows={5} onChange={(e) => setText(e.target.value)} />
        </label>
        <button className="btn primary" disabled={!ready}>{status === 'sending' ? 'Skickar...' : 'Skicka in'}</button>
      </form>
    </Page>
  );
};
