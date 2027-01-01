import { useEffect, useRef, useState } from 'react';
import { Check, Eraser, Highlighter, PenLine, Trash2, Undo2 } from 'lucide-react';
import { newId } from './board.js';

const COLORS = ['#2A3325', '#C8372B', '#1F6FB2', '#3F8A37', '#EDB32E', '#FFFFFF'];
const toPath = (pts) => `M${pts[0].join(' ')}${pts.length === 1 ? 'h.1' : pts.slice(1).map((p) => `L${p.join(' ')}`).join('')}`;

const Stroke = ({ s, ...rest }) => (
  <path d={s.d} stroke={s.c} strokeWidth={s.w} opacity={s.m ? 0.4 : 1} fill="none" strokeLinecap="round" strokeLinejoin="round" {...rest} />
);

// Ritlager över hela tavlan. När man inte ritar går klick rakt igenom.
export const Drawing = ({ strokes, active, onChange, onDone }) => {
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState(COLORS[1]);
  const [width, setWidth] = useState(6);
  const [live, setLive] = useState(null);
  const pts = useRef(null);
  const pointer = useRef(null);
  const latest = useRef(strokes);
  useEffect(() => { latest.current = strokes; }, [strokes]);

  const change = (next) => { latest.current = next; onChange(next); };
  const make = () => ({ d: toPath(pts.current), c: color, w: tool === 'marker' ? width * 4 : width, m: tool === 'marker' });
  const erase = (e) => {
    const id = document.elementFromPoint(e.clientX, e.clientY)?.dataset?.stroke;
    if (id) change(latest.current.filter((s) => String(s.id) !== id));
  };
  const down = (e) => {
    if (pointer.current !== null || e.button > 0) return;
    pointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'eraser') return erase(e);
    pts.current = [[Math.round(e.clientX), Math.round(e.clientY)]];
    setLive(make());
  };
  const move = (e) => {
    if (e.pointerId !== pointer.current) return;
    if (tool === 'eraser') return erase(e);
    const p = [Math.round(e.clientX), Math.round(e.clientY)];
    const last = pts.current.at(-1);
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 3) return;
    pts.current.push(p);
    setLive(make());
  };
  const up = (e) => {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    if (pts.current) change([...latest.current, { id: newId(), ...make() }]);
    pts.current = null;
    setLive(null);
  };

  const tools = [['pen', PenLine, 'Penna'], ['marker', Highlighter, 'Överstrykning'], ['eraser', Eraser, 'Sudda']];
  return (
    <>
      <svg className={`drawing${active ? ' active' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {strokes.map((s) => <Stroke key={s.id} s={s} data-stroke={s.id} pointerEvents={active && tool === 'eraser' ? 'stroke' : 'none'} />)}
        {live && <Stroke s={live} pointerEvents="none" />}
      </svg>
      {active && (
        <div className="draw-bar" role="toolbar" aria-label="Rita">
          {tools.map(([key, Icon, name]) => <button key={key} aria-pressed={tool === key} aria-label={name} title={name} onClick={() => setTool(key)}><Icon /></button>)}
          <i />
          {COLORS.map((c, i) => <button key={c} className="ink" aria-pressed={color === c} aria-label={['Svart', 'Röd', 'Blå', 'Grön', 'Gul', 'Vit'][i]} onClick={() => { setColor(c); if (tool === 'eraser') setTool('pen'); }}><span style={{ background: c }} /></button>)}
          <i />
          {[[3, 'Tunn'], [6, 'Mellan'], [12, 'Tjock']].map(([w, name]) => <button key={w} className="nib" aria-pressed={width === w} aria-label={name} title={name} onClick={() => setWidth(w)}><span style={{ width: w + 4, height: w + 4 }} /></button>)}
          <i />
          <button onClick={() => change(strokes.slice(0, -1))} disabled={!strokes.length} aria-label="Ångra streck" title="Ångra streck"><Undo2 /></button>
          <button onClick={() => change([])} disabled={!strokes.length} aria-label="Ta bort allt ritat" title="Ta bort allt ritat"><Trash2 /></button>
          <button className="done" onClick={onDone}><Check /> Klar</button>
        </div>
      )}
    </>
  );
};
