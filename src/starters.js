// Färdiga tavlor. Rutorna anges som andelar av ytan mellan menyerna: [x, y, bredd, höjd].
import { DEFAULT_LAYOUT, fromTemplate } from './board.js';

const agenda = (...rows) => rows.map(([icon, text], i) => ({ id: i + 1, icon, text, done: false }));

export const STARTERS = [
  { icon: '👋', name: 'Lektionsstart', about: 'Klocka, agenda och välkomsttext', tone: 'gold',
    boxes: { clock: [0, 0, .36, .38], notes: [0, .38, .36, .62], agenda: [.36, 0, .64, 1] },
    data: { notesText: 'Välkomna!\n\nTa fram bok och penna.', agendaItems: agenda(['📖', 'Tyst läsning'], ['🗣️', 'Genomgång'], ['✍️', 'Eget arbete'], ['⭐', 'Avslutning']) } },
  { icon: '😊', name: 'Incheckning', about: 'Hur mår klassen i dag?', tone: 'green',
    boxes: { checkin: [0, 0, .62, 1], clock: [.62, 0, .38, .4], bildstod: [.62, .4, .38, .6] },
    data: { bildstodData: { tag: 'NU', icon: '👂', pic: 6572, label: 'Lyssna' } } },
  { icon: '🤫', name: 'Tyst arbete', about: 'Time Timer, arbetssätt och klocka', tone: 'red',
    boxes: { timetimer: [0, 0, .46, 1], workformat: [.46, 0, .54, .55], clock: [.46, .55, .54, .45] },
    data: { workFormatIdx: 0, timeTimerMinutes: 20 } },
  { icon: '👥', name: 'Grupparbete', about: 'Grupper, timer och arbetssätt', tone: 'green',
    boxes: { group: [0, 0, .58, 1], timer: [.58, 0, .42, .5], workformat: [.58, .5, .42, .5] },
    data: { workFormatIdx: 3, timerSeconds: 900, numGroups: 4 } },
  { icon: '📝', name: 'Prov', about: 'Klocka, 60 minuter och regler', tone: 'red',
    boxes: { timetimer: [0, 0, .46, 1], clock: [.46, 0, .54, .42], notes: [.46, .42, .54, .58] },
    data: { timeTimerMinutes: 60, notesText: 'Arbeta tyst.\nRäck upp handen om du behöver hjälp.\nLäs igenom dina svar innan du lämnar in.' } },
  { icon: '🏆', name: 'Tävling', about: 'Poängtavla, timer och slump', tone: 'gold',
    boxes: { score: [0, 0, .62, 1], timer: [.62, 0, .38, .5], randomizer: [.62, .5, .38, .5] },
    data: { timerSeconds: 60 } },
  { icon: '🤸', name: 'Hjärnpaus', about: 'Kasta tärningen och rör på er', tone: 'gold',
    boxes: { notes: [0, 0, .55, 1], dice: [.55, 0, .45, .55], timer: [.55, .55, .45, .45] },
    data: { timerSeconds: 180, diceCount: 1, notesText: '1  Hoppa 10 gånger\n2  Stå på ett ben\n3  Sträck dig mot taket\n4  Snurra ett varv\n5  Skaka loss\n6  Gör en high five' } },
  { icon: '📌', name: 'Avslutning', about: 'Exit ticket och städlista', tone: 'green',
    boxes: { exitticket: [0, 0, .6, 1], agenda: [.6, 0, .4, 1] },
    data: { agendaItems: agenda(['✍️', 'Svara på exit ticket'], ['📋', 'Plocka undan'], ['🔔', 'Ställ upp stolen']) } },
];

export const openStarter = (starter, current, vp) => {
  const gap = 14, left = 24, top = 76;
  const W = vp.w - 2 * left + gap, H = vp.h - top - 104 + gap;
  const layout = { ...DEFAULT_LAYOUT };
  for (const [key, [x, y, w, h]] of Object.entries(starter.boxes)) {
    layout[key] = { x: left + x * W, y: top + y * H, w: w * W - gap, h: h * H - gap };
  }
  const board = fromTemplate({ bg: current.bg, activeWidgets: Object.keys(starter.boxes), widgetLayout: layout, ...starter.data }, current);
  return { ...board, template: null };
};
