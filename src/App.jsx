import { useCallback, useEffect, useRef, useState } from 'react';
import { Cloud, Eraser, EyeOff, Eye, Image, Maximize, Minimize, LayoutGrid, PenLine, Presentation, Sticker as StickerIcon, Trash2, Upload, X } from 'lucide-react';
import { emptyBoard, findFreeSpot, placeRect, fromTemplate, loadSavedBoard, newId, newRounds, saveBoard, toTemplate } from './board.js';
import { BADGES, PHOTOS, SCHOOL_COLORS, STICKERS } from './data.js';
import { Sticker, useViewport, Widget } from './Frame.jsx';
import { Drawing } from './Drawing.jsx';
import { shrinkImage } from './image.js';
import { PicturePicker } from './Pictures.jsx';
import { DEFAULT_DOCK, WIDGETS } from './registry.js';
import { openStarter, STARTERS } from './starters.js';
import { loadCloud } from './cloudLoader.js';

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

const StickerPanel = ({ onAdd, onClose }) => {
  const [cat, setCat] = useState('Beröm');
  return (
    <Panel title="Klistermärken" className="bottom wide" onClose={onClose}>
      <div className="tabs">
        {[...Object.keys(STICKERS), 'Textmärken', 'Bildstöd'].map((c) => <button key={c} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      {cat === 'Textmärken' ? (
        <div className="badge-list">{BADGES.map(([text, tone]) => <button key={text} onClick={() => onAdd({ text, tone, size: 150 })}><span className={`badge ${tone}`}>{text}</span></button>)}</div>
      ) : cat === 'Bildstöd' ? (
        <PicturePicker onPick={(p) => onAdd(p.pic ? { pic: p.pic, size: 140 } : { emoji: p.icon, size: 96 })} />
      ) : (
        <div className="sticker-list">{STICKERS[cat].map((e) => <button key={e} onClick={() => onAdd({ emoji: e, size: 96 })}>{e}</button>)}</div>
      )}
    </Panel>
  );
};

const ToolsPanel = ({ open, dock, onToggle, onDock, onClose }) => {
  const [choosing, setChoosing] = useState(false);
  const cats = [...new Set(Object.values(WIDGETS).map((w) => w.cat))];
  return (
    <Panel title="Alla verktyg" className="bottom wide tools" onClose={onClose}>
      <div className="row">
        <p className="grow">{choosing ? 'Tryck på de verktyg som ska synas i raden längst ner.' : 'Tryck på ett verktyg för att visa eller dölja det.'}</p>
        <button className={`btn${choosing ? ' primary' : ''}`} onClick={() => setChoosing(!choosing)}>{choosing ? 'Klar' : 'Ändra raden'}</button>
      </div>
      <div className="tool-cats">
        {cats.map((cat) => (
          <section key={cat}><h3>{cat}</h3>
            <div className="tool-grid">
              {Object.entries(WIDGETS).filter(([, w]) => w.cat === cat).map(([key, { title, Icon, tint }]) => (
                <button key={key} className={tint} aria-pressed={choosing ? dock.includes(key) : open.includes(key)}
                  onClick={() => (choosing ? onDock(dock.includes(key) ? dock.filter((k) => k !== key) : [...dock, key]) : onToggle(key))}><Icon /><span>{title}</span></button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Panel>
  );
};

const DOCK_KEY = 'klassrum-rad';
const loadDock = () => {
  try { return JSON.parse(localStorage.getItem(DOCK_KEY)).filter((k) => WIDGETS[k]); } catch { return DEFAULT_DOCK; }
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
  const [drawing, setDrawing] = useState(false);
  const [dock, setDock] = useState(loadDock);
  const viewport = useViewport();
  const changeDock = (next) => {
    setDock(next);
    try { localStorage.setItem(DOCK_KEY, JSON.stringify(next)); } catch { /* raden gäller ändå tills sidan laddas om */ }
  };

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
      const data = toTemplate(latest.current, name, user.uid);
      if (new Blob([JSON.stringify(data)]).size > 1e6) {
        notify('Mallen är för stor att spara. Ta bort bilden eller välj en annan bakgrund.');
        return false;
      }
      const savedId = await (await loadCloud()).saveTemplate(id, data);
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
  const addSticker = (d) => {
    const id = newId();
    const n = board.stickers.length % 5; // sprid ut dem så att nya märken inte döljer varandra
    patch({ stickers: [...board.stickers, { id, x: viewport.w / 2 - d.size / 2 + (n - 2) * 150, y: viewport.h / 3 - d.size / 2, ...d }] });
    setSelected(id);
    setMenu(null);
  };
  const clear = () => {
    const before = board;
    setBoard({ ...emptyBoard(), bg: board.bg, namesList: board.namesList, schedule: board.schedule, rounds: newRounds() });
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
      setDrawing(false);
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

  // Raden visar de valda verktygen och allt som är öppet. Knapparna krymper så att raden får plats.
  const shown = Object.entries(WIDGETS).filter(([key]) => dock.includes(key) || board.open.includes(key));
  const buttonWidth = Math.max(38, Math.min(82, Math.floor((viewport.w - 130) / (shown.length + 3)) - 2));

  return (
    <div className="app">
      <div className="bg" style={board.bg.startsWith('#') ? { background: board.bg } : { backgroundImage: `url("${board.bg}")` }}
        onPointerDown={() => { setSelected(null); setMenu(null); }} />

      {board.stickers.map((s) => (
        <Sticker key={s.id} sticker={s} viewport={viewport} selected={selected === s.id} onSelect={() => { setSelected(s.id); setMenu(null); }}
          onRemove={() => patch({ stickers: board.stickers.filter((x) => x.id !== s.id) })}
          onChange={(d) => patch({ stickers: board.stickers.map((x) => (x.id === s.id ? { ...x, ...d } : x)) })} />
      ))}

      {Object.entries(WIDGETS).map(([key, { title, Content, strip }]) => board.open.includes(key) && (
        <Widget key={key} title={title} strip={strip} layout={board.layout[key]} viewport={viewport} zIndex={10 + stack.indexOf(key) + 1}
          selected={selected === key} onSelect={() => select(key)} onRaise={() => raise(key)} onClose={() => closeWidget(key)}
          onLayout={(r) => patch({ layout: { ...board.layout, [key]: r } })}>
          <Content board={board} patch={patch} selected={selected === key} />
        </Widget>
      ))}

      {!board.open.length && !board.stickers.length && !board.strokes.length && !clean && !drawing && (
        <div className="welcome">
          <h1>Dags för <em>lektion</em></h1>
          <p>Börja med en färdig tavla, eller välj verktyg längst ner.</p>
          <StarterTiles onStart={start} />
        </div>
      )}

      <Drawing strokes={board.strokes} active={drawing} onChange={(strokes) => patch({ strokes })} onDone={() => setDrawing(false)} />

      {drawing ? null : clean ? (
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

          <nav className={`dock${buttonWidth < 62 ? ' compact' : ''}`} style={{ '--bw': `${buttonWidth}px` }} aria-label="Verktyg">
            {shown.map(([key, { title, Icon, cat, tint }], i) => (
              <button key={key} className={`${tint}${i && shown[i - 1][1].cat !== cat ? ' sep' : ''}`} title={title} aria-label={title} aria-pressed={board.open.includes(key)} onClick={() => toggleWidget(key)}><Icon /><span>{title}</span></button>
            ))}
            <button className="gold sep" title="Rita" aria-label="Rita" onClick={() => { setDrawing(true); setMenu(null); setSelected(null); }}><PenLine /><span>Rita</span></button>
            <button className="gold" title="Märken" aria-label="Märken" aria-expanded={menu === 'stickers'} onClick={() => flip('stickers')}><StickerIcon /><span>Märken</span></button>
            <button className="green" title="Alla verktyg" aria-label="Alla verktyg" aria-expanded={menu === 'tools'} onClick={() => flip('tools')}><LayoutGrid /><span>Alla verktyg</span></button>
          </nav>
        </>
      )}

      {menu === 'templates' && (
        <TemplatesPanel onStart={start} user={user} templates={templates} current={board.template} onLogin={login} onLogout={logout}
          onSave={saveAs} onOpen={openTemplate} onDelete={removeTemplate} onClose={() => setMenu(null)} />
      )}
      {menu === 'bg' && <BackgroundPanel onPick={(bg) => { patch({ bg }); setMenu(null); }} onClose={() => setMenu(null)} notify={notify} />}
      {menu === 'stickers' && <StickerPanel onAdd={addSticker} onClose={() => setMenu(null)} />}
      {menu === 'tools' && <ToolsPanel open={board.open} dock={dock} onDock={changeDock} onToggle={(k) => { toggleWidget(k); setMenu(null); }} onClose={() => setMenu(null)} />}

      {toast && (
        <div className="toast" role="status">{toast.text}
          {toast.undo && <button onClick={() => { toast.undo(); setToast(null); }}>Ångra</button>}
        </div>
      )}
    </div>
  );
};
