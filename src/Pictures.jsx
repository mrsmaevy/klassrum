import { useState } from 'react';
import { createPortal } from 'react-dom';
import { newId } from './board.js';
import { Check, Pencil, X } from 'lucide-react';
import { PICTURE_SUPPORT } from './data.js';
import { PICTOGRAMS, pictogramUrl } from './pictograms.js';

const LIBRARY = [
  ...Object.entries(PICTOGRAMS).map(([name, list]) => ({ name, items: list.map(([label, pic]) => ({ label, pic })) })),
  { name: 'Emoji', items: PICTURE_SUPPORT },
];

export const Picture = ({ item }) =>
  item.pic ? <img className="pictogram" src={pictogramUrl(item.pic)} alt="" draggable={false} /> : <span className="pictogram emoji">{item.icon}</span>;

// Bildbiblioteket, med sökning och kategorier.
export const PicturePicker = ({ isOn, onPick }) => {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState(LIBRARY[0].name);
  const q = search.trim().toLowerCase();
  const items = q ? LIBRARY.flatMap((c) => c.items).filter((p) => p.label.toLowerCase().includes(q)) : LIBRARY.find((c) => c.name === cat).items;
  return (
    <>
      <input className="field" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Sök bild" aria-label="Sök bild" />
      {!q && <div className="tabs">{LIBRARY.map((c) => <button type="button" key={c.name} aria-pressed={c.name === cat} onClick={() => setCat(c.name)}>{c.name}</button>)}</div>}
      <div className="picture-grid scroll" data-nodrag>
        {items.map((p) => (
          <button type="button" key={`${p.pic || p.icon}`} className={isOn?.(p) ? 'on' : ''} onClick={() => onPick(p)}><Picture item={p} />{p.label}</button>
        ))}
        {!items.length && <p className="hint">Ingen bild heter så.</p>}
      </div>
      <p className="credit">Bilder: Sergio Palao, ARASAAC, CC BY-NC-SA. Ägare: Aragoniens regering.</p>
    </>
  );
};

// Bildväljaren öppnas bredvid rutan, så att den får plats även när rutan är liten.
export const SidePanel = ({ title, layout, onClose, children }) => {
  const keep = (e) => e.stopPropagation(); // annars tror rutan att man drar i eller klickar på den
  const left = layout.x + layout.w / 2 > window.innerWidth / 2;
  return createPortal(
    <div className={`panel side ${left ? 'left' : 'right'}`} role="dialog" aria-label={title} onPointerDown={keep} onClick={keep}>
      <header><h2>{title}</h2><button className="btn primary" onClick={onClose}>Klar</button></header>
      {children}
    </div>,
    document.body,
  );
};

const same = (a, b) => (a.pic ? a.pic === b.pic : !b.pic && a.icon === b.icon);

export const PictureWidget = ({ board, patch, selected }) => {
  const data = board.bildstodData;
  // Äldre mallar har en enda bild direkt i bildstodData.
  const cards = data.cards?.length ? data.cards : [{ id: 1, icon: data.icon, pic: data.pic ?? null, label: data.label }];
  const many = Boolean(data.many);
  const [editing, setEditing] = useState(false);
  const save = (next, d) => {
    const first = next[0];
    patch({ bildstodData: { ...data, ...d, cards: next, icon: first.icon ?? null, pic: first.pic ?? null, label: first.label } });
  };
  const pick = (p) => {
    const card = { id: newId(), icon: p.icon ?? null, pic: p.pic ?? null, label: p.label };
    if (!many) return save([card]);
    const without = cards.filter((c) => !same(c, p));
    if (without.length < cards.length) { if (without.length) save(without); } else if (cards.length < 12) save([...cards, card]);
  };
  const edit = (id, d) => save(cards.map((c) => (c.id === id ? { ...c, ...d } : c)));

  const editor = selected && editing && (
    <SidePanel title="Bildstöd" layout={board.layout.bildstod} onClose={() => setEditing(false)}>
      <div className="segment">
        <button className={many ? '' : 'on'} onClick={() => save(cards.slice(0, 1), { many: false })}>En bild</button>
        <button className={many ? 'on' : ''} onClick={() => save(cards, { many: true })}>Flera bilder</button>
      </div>
      <div className="row">
        <input className="field tag-field" value={data.tag} onChange={(e) => save(cards, { tag: e.target.value })} aria-label="Liten rubrik" placeholder="Rubrik" />
        {!many && <input className="field grow" value={cards[0].label} onChange={(e) => edit(cards[0].id, { label: e.target.value })} aria-label="Text" placeholder="Text" />}
      </div>
      {many && (
        <ol className="chosen-cards" data-nodrag>
          {cards.map((c) => (
            <li key={c.id}><Picture item={c} /><input value={c.label} onChange={(e) => edit(c.id, { label: e.target.value })} aria-label="Text" />
              <button onClick={() => cards.length > 1 && save(cards.filter((x) => x.id !== c.id))} disabled={cards.length < 2} aria-label={`Ta bort ${c.label}`}><X size={15} /></button></li>
          ))}
        </ol>
      )}
      <PicturePicker isOn={(p) => cards.some((c) => same(c, p))} onPick={pick} />
    </SidePanel>
  );

  // Så många kolumner att bilderna blir så stora som möjligt i rutan.
  const { w, h } = board.layout.bildstod;
  const cols = cards.map((_, i) => i + 1).reduce((best, c) => {
    const size = (n) => Math.min(w / n, (h - 40) / Math.ceil(cards.length / n) / 1.25);
    return size(c) > size(best) ? c : best;
  }, 1);
  return (
    <div className="picture-view">
      {data.tag && <span className="pill">{data.tag}</span>}
      <div className={`picture-cards${cards.length > 1 ? ' many' : ''}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {cards.map((c) => (cards.length > 1
          ? <button key={c.id} className={c.done ? 'done' : ''} aria-pressed={Boolean(c.done)} title="Klicka när det är klart" onClick={() => edit(c.id, { done: !c.done })}><Picture item={c} /><h2>{c.label}</h2>{c.done && <Check className="card-check" strokeWidth={3} />}</button>
          : <div key={c.id}><Picture item={c} /><h2>{c.label}</h2></div>))}
      </div>
      {editor}
      {selected && !editing && <button className="btn corner" onClick={() => setEditing(true)}><Pencil /> Ändra</button>}
    </div>
  );
};
