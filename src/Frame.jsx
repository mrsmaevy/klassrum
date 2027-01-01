import { useEffect, useRef, useState } from 'react';
import { GripHorizontal, X } from 'lucide-react';
import { fitRect, placeRect } from './board.js';
import { pictogramUrl } from './pictograms.js';

const INTERACTIVE = 'button, a, input, textarea, select, iframe, label, [data-nodrag]';

// Gemensam dragning för mus, penna och finger.
const trackPointer = (e, onMove, onEnd) => {
  if (e.button > 0 || !e.isPrimary) return;
  const el = e.currentTarget;
  const { clientX, clientY, pointerId } = e;
  let moved = false;
  const move = (ev) => {
    if (ev.pointerId !== pointerId) return;
    const dx = ev.clientX - clientX, dy = ev.clientY - clientY;
    if (!moved) {
      if (Math.hypot(dx, dy) < 5) return;
      moved = true;
      el.setPointerCapture?.(pointerId); // så att YouTube-rutor inte sväljer rörelsen
    }
    onMove(dx, dy);
  };
  const stop = (ev) => {
    if (ev.pointerId !== pointerId) return;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', stop);
    window.removeEventListener('pointercancel', stop);
    onEnd(moved);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
};

// Visar ändringen direkt men sparar den först när man släpper.
const useLiveRect = (rect, onChange) => {
  const [live, setLive] = useState(null);
  const latest = useRef(null);
  const change = (next) => { latest.current = next; setLive(next); };
  const commit = (moved) => {
    if (moved && latest.current) onChange(latest.current);
    setLive(null);
  };
  return [live || rect, change, commit];
};

export const Widget = ({ title, layout, viewport, zIndex, selected, onSelect, onRaise, onClose, onLayout, strip, children }) => {
  const [rect, change, commit] = useLiveRect(placeRect(layout, viewport), onLayout);

  const drag = (e) => {
    if (e.target.closest(INTERACTIVE) && !e.target.closest('.widget-bar')) return;
    if (e.target.closest('button')) return;
    onRaise();
    const start = rect;
    trackPointer(e, (dx, dy) => change(fitRect({ ...start, x: start.x + dx, y: start.y + dy }, viewport)), commit);
  };
  const resize = (e) => {
    e.stopPropagation();
    const start = rect;
    trackPointer(e, (dx, dy) => change({
      ...start,
      w: Math.min(Math.max(220, start.w + dx), viewport.w - start.x - 8),
      h: Math.min(Math.max(160, start.h + dy), viewport.h - start.y - 8),
    }), commit);
  };

  // Verktygsraden ligger ovanför rutan, eller under/inuti när det inte får plats.
  const bar = rect.y >= 112 ? 'above' : rect.y + rect.h <= viewport.h - 140 ? 'below' : 'inside';

  return (
    <section
      className={`widget${selected ? ' selected' : ''}`}
      aria-label={title}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, zIndex }}
      onPointerDown={drag}
      onClick={(e) => { if (selected || !e.target.closest('button, a')) onSelect(); }}
    >
      <div className={`widget-body${strip ? ' has-strip' : ''}`}>{strip && <div className="strip"><GripHorizontal size={16} /> {title}</div>}<div className="widget-fill">{children}</div></div>
      {selected && (
        <>
          <div className={`widget-bar ${bar}`}>
            <GripHorizontal size={18} />
            <span>{title}</span>
            <button onClick={(e) => { e.stopPropagation(); onClose(); }} aria-label={`Stäng ${title}`}><X size={18} /></button>
          </div>
          <div className="resize" data-nodrag onPointerDown={resize} title="Dra för att ändra storlek" />
        </>
      )}
    </section>
  );
};

export const Sticker = ({ sticker, viewport, selected, onSelect, onRemove, onChange }) => {
  const size = sticker.size || 72;
  const [rect, change, commit] = useLiveRect(
    placeRect({ x: sticker.x, y: sticker.y, w: size, h: size }, viewport),
    (r) => onChange({ x: r.x, y: r.y, size: r.w }),
  );
  const drag = (e) => {
    if (e.target.closest('button, [data-nodrag]')) return;
    const start = rect;
    trackPointer(e, (dx, dy) => change(fitRect({ ...start, x: start.x + dx, y: start.y + dy }, viewport)), commit);
  };
  const resize = (e) => {
    e.stopPropagation();
    const start = rect;
    trackPointer(e, (dx, dy) => {
      const s = Math.max(36, Math.min(320, start.w + Math.max(dx, dy)));
      change({ ...start, w: s, h: s });
    }, commit);
  };
  return (
    <div
      className={`sticker${selected ? ' selected' : ''}`}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.w, fontSize: rect.w * 0.8 }}
      onPointerDown={drag}
      onClick={onSelect}
    >
      {sticker.text ? <span className={`badge ${sticker.tone}`}>{sticker.text}</span> : sticker.pic ? <img src={pictogramUrl(sticker.pic)} alt="" draggable={false} /> : sticker.emoji}
      {selected && (
        <>
          <button className="sticker-x" onClick={(e) => { e.stopPropagation(); onRemove(); }} aria-label="Ta bort klistermärke"><X size={16} /></button>
          <div className="resize" data-nodrag onPointerDown={resize} title="Dra för att ändra storlek" />
        </>
      )}
    </div>
  );
};

export const useViewport = () => {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
};
