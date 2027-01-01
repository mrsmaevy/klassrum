import { useCallback, useEffect, useRef, useState } from 'react';
import { Cloud, Eraser, EyeOff, Eye, Image, Maximize, Minimize, Presentation, Sticker as StickerIcon, Trash2, Upload, X } from 'lucide-react';
import { emptyBoard, findFreeSpot, placeRect, fromTemplate, loadSavedBoard, newRounds, saveBoard, toTemplate } from './board.js';
import { PHOTOS, SCHOOL_COLORS, STICKERS } from './data.js';
import { Sticker, useViewport, Widget } from './Frame.jsx';
import { WIDGETS } from './widgets.jsx';
import { openStarter, STARTERS } from './starters.js';
import { loadCloud } from './cloudLoader.js';

const shrinkImage = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new window.Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    const scale = Math.min(1, 1280 / img.width);
    const canvas = document.createElement('canvas');
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    resolve(canvas.toDataURL('image/jpeg', 0.55));
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bild')); };
  img.src = url;
});

const Panel = ({ title, className, onClose, children }) => (
  <div className={`panel ${className}`} role="dialog" aria-label={title}>
    <header><h2>{title}</h2><button className="ghost" onClick={onClose} aria-label="Stäng"><X size={20} /></button></header>
    {children}
  </div>
);

const BackgroundPanel = ({ onPick, onClose, notify }) => {
  const upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try { onPick(await shrinkImage(file)); } catch { notify('Bilden gick inte att läsa. Prova en jpg eller png.'); }
  };
  return (
    <Panel title="Bakgrund" className="right" onClose={onClose}>
      <h3>Skolans färger</h3>
      <div className="swatches">
        {SCHOOL_COLORS.map((c) => (
          <button key={c.hex} style={{ background: c.hex, color: c.dark ? '#fff' : '#2A3325' }} onClick={() => onPick(c.hex)}>{c.name}</button>
        ))}
      </div>
      <h3>Foton</h3>
      <div className="photos">
        {PHOTOS.map((p, i) => (
          <button key={p.full} onClick={() => onPick(p.full)} aria-label={`Foto ${i + 1}`}><img src={p.thumb} alt="" loading="lazy" /></button>
        ))}
      </div>
      <label className="btn primary wide"><Upload /> Ladda upp egen bild
        <input type="file" accept="image/*" hidden onChange={upload} />
      </label>
    </Panel>
  );
};

const StarterTiles = ({ onStart }) => (
  <div className="starters">
    {STARTERS.map((s) => (
      <button key={s.name} className={s.tone} onClick={() => onStart(s)}>
        <span className="starter-icon">{s.icon}</span><b>{s.name}</b><small>{s.about}</small>
      </button>
    ))}
  </div>
);

const TemplatesPanel = ({ onStart, user, templates, current, onLogin, onLogout, onSave, onOpen, onDelete, onClose }) => {
  const [name, setName] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const save = async (id, n) => {
    setBusy(true);
    if (await onSave(id, n)) setName('');
    setBusy(false);
  };
  if (!user) {
    return (
      <Panel title="Mallar" className="right" onClose={onClose}>
        <p>Logga in för att spara tavlor som mallar och öppna dem på vilken dator som helst.</p>
        <button className="btn primary wide" onClick={onLogin}>Logga in med Google</button>
        <h3>Färdiga tavlor</h3>
        <StarterTiles onStart={onStart} />
      </Panel>
    );
  }
  return (
    <Panel title="Mallar" className="right" onClose={onClose}>
      {current && <button className="btn primary wide" disabled={busy} onClick={() => save(current.id, current.name)}>Spara ändringar i ”{current.name}”</button>}
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (name.trim()) save(null, name.trim()); }}>
        <input className="field grow" value={name} onChange={(e) => setName(e.target.value)} placeholder="Namn, t.ex. Svenska åk 7" aria-label="Namn på ny mall" />
        <button className={`btn${current ? '' : ' primary'}`} disabled={busy || !name.trim()}>Spara ny</button>
      </form>
      <h3>Sparade mallar</h3>
      {!templates.length && <p>Inga mallar än.</p>}
      <ul className="templates">
        {templates.map((t) => (
          <li key={t.id} className={current?.id === t.id ? 'on' : ''}>
            {deleting === t.id ? (
              <><span>Ta bort ”{t.name}”?</span>
                <button className="btn danger" onClick={() => { setDeleting(null); onDelete(t.id); }}>Ta bort</button>
                <button className="btn" onClick={() => setDeleting(null)}>Behåll</button></>
            ) : (
              <><span>{t.name}</span>
                <button className="btn" onClick={() => onOpen(t)}>Öppna</button>
                <button className="ghost" onClick={() => setDeleting(t.id)} aria-label={`Ta bort ${t.name}`}><Trash2 size={18} /></button></>
            )}
          </li>
        ))}
      </ul>
      <h3>Färdiga tavlor</h3>
      <StarterTiles onStart={onStart} />
      <footer><span>{user.displayName || user.email}</span><button className="link" onClick={onLogout}>Logga ut</button></footer>
    </Panel>
  );
};

export const App = () => {
  const [board, setBoard] = useState(loadSavedBoard);
  const [selected, setSelected] = useState(null); // widgetnyckel eller klistermärkets id
  const [stack, setStack] = useState([]); // senast använda rutan ligger överst
  const [menu, setMenu] = useState(null);
  const [toast, setToast] = useState(null);
  const [user, setUser] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [clean, setClean] = useState(false);
  const [full, setFull] = useState(false);
  const viewport = useViewport();

  const patch = useCallback((d) => setBoard((b) => ({ ...b, ...d })), []);
  const notify = useCallback((text, undo) => setToast({ text, undo }), []);

  /* Autospar i den här webbläsaren */
  const latest = useRef(board);
  latest.current = board;
  useEffect(() => {
    const id = setTimeout(() => saveBoard(board), 400);
    return () => clearTimeout(id);
  }, [board]);
  useEffect(() => {
    const flush = () => saveBoard(latest.current);
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.undo ? 10000 : 5000);
    return () => clearTimeout(id);
  }, [toast]);

  /* Moln */
  useEffect(() => {
    let stop = () => {};
    let gone = false;
    loadCloud().then((c) => { if (!gone) stop = c.watchUser(setUser); }).catch(() => {});
    return () => { gone = true; stop(); };
  }, []);
  useEffect(() => {
    if (!user) return setTemplates([]);
    let stop = () => {};
    let gone = false;
    loadCloud().then((c) => {
      if (!gone) stop = c.watchTemplates(user.uid, (list) => setTemplates(list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'sv'))), () => notify('Mallarna kunde inte hämtas.'));
    }).catch(() => {});
    return () => { gone = true; stop(); };
  }, [user, notify]);

  const login = async () => {
    try { await (await loadCloud()).login(); } catch (e) {
      if (!/popup-closed|cancelled-popup/.test(e?.code)) notify('Inloggningen misslyckades. Kolla nätet och att popup-fönster är tillåtna.');
    }
  };
  const logout = async () => {
    await (await loadCloud()).logout();
    patch({ template: null });
  };
  const saveAs = async (id, name) => {
    try {
      const savedId = await (await loadCloud()).saveTemplate(id, toTemplate(latest.current, name, user.uid));
      patch({ template: { id: savedId, name } });
      notify(`”${name}” är sparad.`);
      return true;
    } catch (e) {
      notify(`Mallen sparades inte: ${e.message}`);
      return false;
    }
  };
  const removeTemplate = async (id) => {
    try {
      await (await loadCloud()).deleteTemplate(id);
      if (latest.current.template?.id === id) patch({ template: null });
    } catch { notify('Mallen kunde inte tas bort.'); }
  };
  const openTemplate = (t) => {
    const before = latest.current;
    setBoard(fromTemplate(t, before));
    setSelected(null);
    setMenu(null);
    notify(`”${t.name}” är öppnad.`, () => setBoard(before));
  };

  const start = (s) => {
    const before = latest.current;
    setBoard(openStarter(s, before, viewport));
    setSelected(null);
    setMenu(null);
    notify(`”${s.name}” är öppnad.`, () => setBoard(before));
  };

  /* Tavlan */
  const raise = (key) => setStack((s) => (s.at(-1) === key ? s : [...s.filter((k) => k !== key), key]));
  const select = (key) => { setSelected(key); raise(key); setMenu(null); };
  const closeWidget = (key) => {
    patch({ open: board.open.filter((k) => k !== key) });
    setSelected(null);
  };
  const toggleWidget = (key) => {
    if (board.open.includes(key)) return closeWidget(key);
    const spot = findFreeSpot(board.layout[key], board.open.map((k) => placeRect(board.layout[k], viewport)), viewport);
    patch({ open: [...board.open, key], layout: { ...board.layout, [key]: spot } });
    select(key);
  };
  const addSticker = (emoji) => {
    const id = Date.now();
    patch({ stickers: [...board.stickers, { id, emoji, x: viewport.w / 2 - 48, y: viewport.h / 2 - 48, size: 96 }] });
    setSelected(id);
    setMenu(null);
  };
  const clear = () => {
    const before = board;
    setBoard({ ...emptyBoard(), bg: board.bg, namesList: board.namesList, rounds: newRounds() });
    setSelected(null);
    setMenu(null);
    notify('Tavlan är rensad.', () => setBoard(before));
  };

  /* Helskärm och tangentbord */
  useEffect(() => {
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setMenu(null);
      setSelected(null);
      setClean(false);
    };
    document.addEventListener('fullscreenchange', onFull);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFull);
      document.removeEventListener('keydown', onKey);
    };
  }, []);
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {});
  const flip = (m) => { setMenu(menu === m ? null : m); setSelected(null); };

  return (
    <div className="app">
      <div className="bg" style={board.bg.startsWith('#') ? { background: board.bg } : { backgroundImage: `url("${board.bg}")` }}
        onPointerDown={() => { setSelected(null); setMenu(null); }} />

      {board.stickers.map((s) => (
        <Sticker key={s.id} sticker={s} viewport={viewport} selected={selected === s.id} onSelect={() => { setSelected(s.id); setMenu(null); }}
          onRemove={() => patch({ stickers: board.stickers.filter((x) => x.id !== s.id) })}
          onChange={(d) => patch({ stickers: board.stickers.map((x) => (x.id === s.id ? { ...x, ...d } : x)) })} />
      ))}

      {Object.entries(WIDGETS).map(([key, { title, Content }]) => board.open.includes(key) && (
        <Widget key={key} title={title} layout={board.layout[key]} viewport={viewport} zIndex={10 + stack.indexOf(key) + 1}
          selected={selected === key} onSelect={() => select(key)} onRaise={() => raise(key)} onClose={() => closeWidget(key)}
          onLayout={(r) => patch({ layout: { ...board.layout, [key]: r } })}>
          <Content board={board} patch={patch} selected={selected === key} />
        </Widget>
      ))}

      {!board.open.length && !board.stickers.length && !clean && (
        <div className="welcome">
          <h1>Dags för <em>lektion</em></h1>
          <p>Börja med en färdig tavla, eller välj verktyg längst ner.</p>
          <StarterTiles onStart={start} />
        </div>
      )}

      {clean ? (
        <button className="chip show-menus" onClick={() => setClean(false)}><Eye /> Visa menyer</button>
      ) : (
        <>
          <div className="topbar">
            <div className="chip brand"><Presentation /> <b>Klassrumsskärm</b>{board.template && <span>{board.template.name}</span>}</div>
            <nav className="chip" aria-label="Tavlan">
              <button aria-expanded={menu === 'templates'} onClick={() => flip('templates')}><Cloud /> Mallar</button>
              <button aria-expanded={menu === 'bg'} onClick={() => flip('bg')}><Image /> Bakgrund</button>
              <button onClick={clear}><Eraser /> Rensa</button>
              <button onClick={() => { setClean(true); setMenu(null); setSelected(null); }}><EyeOff /> Dölj menyer</button>
              <button onClick={toggleFull}>{full ? <Minimize /> : <Maximize />} {full ? 'Avsluta helskärm' : 'Helskärm'}</button>
            </nav>
          </div>

          <nav className="dock" aria-label="Verktyg">
            {Object.entries(WIDGETS).map(([key, { title, Icon, group, tint }]) => (
              <button key={key} className={`${tint}${group ? ' sep' : ''}`} aria-pressed={board.open.includes(key)} onClick={() => toggleWidget(key)}><Icon /><span>{title}</span></button>
            ))}
            <button className="gold" aria-expanded={menu === 'stickers'} onClick={() => flip('stickers')}><StickerIcon /><span>Märken</span></button>
          </nav>
        </>
      )}

      {menu === 'templates' && (
        <TemplatesPanel onStart={start} user={user} templates={templates} current={board.template} onLogin={login} onLogout={logout}
          onSave={saveAs} onOpen={openTemplate} onDelete={removeTemplate} onClose={() => setMenu(null)} />
      )}
      {menu === 'bg' && <BackgroundPanel onPick={(bg) => { patch({ bg }); setMenu(null); }} onClose={() => setMenu(null)} notify={notify} />}
      {menu === 'stickers' && (
        <Panel title="Klistermärken" className="bottom" onClose={() => setMenu(null)}>
          {Object.entries(STICKERS).map(([cat, list]) => (
            <div key={cat}><h3>{cat}</h3><div className="sticker-list">{list.map((e) => <button key={e} onClick={() => addSticker(e)}>{e}</button>)}</div></div>
          ))}
        </Panel>
      )}

      {toast && (
        <div className="toast" role="status">{toast.text}
          {toast.undo && <button onClick={() => { toast.undo(); setToast(null); }}>Ångra</button>}
        </div>
      )}
    </div>
  );
};
