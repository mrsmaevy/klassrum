// Tavlans innehåll: startvärden, autospar i webbläsaren och mallformatet i molnet.
const STORAGE_KEY = 'klassrum-tavla';

export const DEFAULT_LAYOUT = {
  clock: { x: 50, y: 80, w: 260, h: 180 },
  timer: { x: 330, y: 80, w: 300, h: 240 },
  timetimer: { x: 50, y: 280, w: 290, h: 360 },
  bildstod: { x: 360, y: 300, w: 320, h: 340 },
  youtube: { x: 700, y: 80, w: 460, h: 330 },
  agenda: { x: 50, y: 280, w: 380, h: 400 },
  notes: { x: 700, y: 430, w: 380, h: 260 },
  dice: { x: 400, y: 460, w: 280, h: 300 },
  workformat: { x: 700, y: 400, w: 330, h: 300 },
  randomizer: { x: 1050, y: 80, w: 320, h: 280 },
  group: { x: 1050, y: 420, w: 400, h: 400 },
  checkin: { x: 400, y: 150, w: 420, h: 440 },
  exitticket: { x: 450, y: 150, w: 520, h: 460 },
  score: { x: 400, y: 120, w: 460, h: 320 },
  light: { x: 400, y: 120, w: 220, h: 400 },
  stopwatch: { x: 400, y: 120, w: 300, h: 200 },
  calendar: { x: 400, y: 120, w: 420, h: 380 },
  countdown: { x: 400, y: 120, w: 300, h: 260 },
  schedule: { x: 400, y: 120, w: 480, h: 420 },
  poll: { x: 400, y: 120, w: 480, h: 460 },
  image: { x: 400, y: 120, w: 420, h: 340 },
  pdf: { x: 400, y: 90, w: 560, h: 560 },
  embed: { x: 400, y: 90, w: 640, h: 460 },
  link: { x: 400, y: 120, w: 340, h: 200 },
  qr: { x: 400, y: 120, w: 320, h: 360 },
};

export const newId = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);

export const defaultTeams = () => [{ id: 1, name: 'Lag 1', points: 0 }, { id: 2, name: 'Lag 2', points: 0 }];

const newRoundId = () => 'board_' + Math.random().toString(36).slice(2, 11);
export const newRounds = () => ({ checkin: newRoundId(), exitticket: newRoundId(), poll: newRoundId() });

export const idleTimer = (seconds) => ({ left: seconds, endAt: null });

export const emptyBoard = () => ({
  bg: '#FFF3E3',
  open: [],
  layout: DEFAULT_LAYOUT,
  stickers: [],
  agendaItems: [
    { id: 1, icon: '📖', text: 'Tyst läsning', done: false },
    { id: 2, icon: '✍️', text: 'Gemensam genomgång', done: false },
  ],
  notesText: '',
  workFormatIdx: 0,
  timerSeconds: 300,
  timerRun: idleTimer(300),
  timeTimerMinutes: 15,
  timeTimerRun: idleTimer(900),
  bildstodData: { tag: 'NU', icon: '👂', pic: 6572, label: 'Lyssna' },
  youtubeUrl: '',
  namesList: 'Anna, Björn, Cecilia, David, Elin, Filip, Greta, Hugo, Ida, Johan',
  remaining: null, // null = ingen är dragen än
  createdGroups: [],
  numGroups: 2,
  randomizerChosen: null,
  checkInQuestion: 'Hur mår du idag?',
  checkInActive: false,
  exitTicketQuestion: 'Vad tar du med dig från lektionen?',
  exitTicketActive: false,
  teams: defaultTeams(),
  light: 2, // 0 rött, 1 gult, 2 grönt
  diceCount: 2,
  notesSize: 1,
  schedule: [], // { id, start, end, text, pic }
  countdown: { title: '', date: '' },
  stopwatch: { startAt: null, sum: 0 },
  poll: { question: '', options: ['Ja', 'Nej'], active: false, hidden: false },
  strokes: [], // det som är ritat på tavlan
  imageData: '',
  embed: '',
  link: { url: '', title: '' },
  qr: { url: '', title: '' },
  rounds: newRounds(),
  template: null, // { id, name } för den öppnade mallen
});

export const parseNames = (text) => text.split(/[,\n]/).map((n) => n.trim()).filter(Boolean);

const today = () => new Date().toDateString();

export const loadSavedBoard = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return emptyBoard();
    const board = { ...emptyBoard(), ...saved.board };
    board.layout = { ...DEFAULT_LAYOUT, ...board.layout };
    board.rounds = { ...newRounds(), ...board.rounds };
    board.open = board.open.filter((k) => DEFAULT_LAYOUT[k]);
    // Ny dag, nya svar: gårdagens incheckning ska inte ligga kvar.
    if (saved.day !== today()) board.rounds = newRounds();
    return board;
  } catch {
    return emptyBoard();
  }
};

export const saveBoard = (board) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ day: today(), board }));
  } catch {
    // Fullt eller avstängt: tavlan fungerar ändå, den sparas bara inte.
  }
};

// Fält som sparas rakt av i mallen. Saknas de i en äldre mall behålls det som redan står på tavlan.
const KEPT = ['schedule', 'countdown', 'poll', 'imageData', 'embed', 'link', 'qr'];

// Samma fält som tidigare, så att gamla och nya mallar går att blanda.
export const toTemplate = (b, name, userId) => ({
  userId,
  name,
  bg: b.bg,
  activeWidgets: b.open,
  widgetLayout: b.layout,
  stickers: b.stickers,
  agendaItems: b.agendaItems,
  notesText: b.notesText,
  workFormatIdx: b.workFormatIdx,
  timerSeconds: b.timerSeconds,
  timeTimerMinutes: b.timeTimerMinutes,
  bildstodData: b.bildstodData,
  youtubeUrl: b.youtubeUrl,
  namesList: b.namesList,
  createdGroupsJson: JSON.stringify(b.createdGroups),
  numGroups: b.numGroups,
  randomizerChosen: b.randomizerChosen,
  checkInQuestion: b.checkInQuestion,
  checkInActive: b.checkInActive,
  exitTicketQuestion: b.exitTicketQuestion,
  exitTicketActive: b.exitTicketActive,
  teams: b.teams,
  light: b.light,
  diceCount: b.diceCount,
  notesSize: b.notesSize,
  strokes: b.strokes,
  ...Object.fromEntries(KEPT.map((k) => [k, b[k]])),
  timestamp: new Date(),
});

export const fromTemplate = (t, current) => {
  let createdGroups = [];
  try { createdGroups = JSON.parse(t.createdGroupsJson) || []; } catch { /* äldre mall utan grupper */ }
  const timerSeconds = t.timerSeconds || 300;
  const timeTimerMinutes = t.timeTimerMinutes || 15;
  return {
    ...current,
    bg: t.bg || current.bg,
    open: (t.activeWidgets || []).filter((k) => DEFAULT_LAYOUT[k]),
    layout: { ...DEFAULT_LAYOUT, ...t.widgetLayout },
    stickers: t.stickers || [],
    agendaItems: t.agendaItems
      ? t.agendaItems.map((item, i) => ({
          id: item.id || Date.now() + i,
          icon: item.icon || '📋',
          text: item.text || '',
          done: Boolean(item.done),
        }))
      : current.agendaItems,
    notesText: t.notesText ?? current.notesText,
    workFormatIdx: t.workFormatIdx ?? current.workFormatIdx,
    timerSeconds,
    timerRun: idleTimer(timerSeconds),
    timeTimerMinutes,
    timeTimerRun: idleTimer(timeTimerMinutes * 60),
    bildstodData: t.bildstodData || current.bildstodData,
    youtubeUrl: t.youtubeUrl ?? current.youtubeUrl,
    namesList: t.namesList || current.namesList,
    remaining: null,
    createdGroups,
    numGroups: t.numGroups || current.numGroups,
    randomizerChosen: t.randomizerChosen ?? null,
    checkInQuestion: t.checkInQuestion || current.checkInQuestion,
    checkInActive: Boolean(t.checkInActive),
    exitTicketQuestion: t.exitTicketQuestion || current.exitTicketQuestion,
    exitTicketActive: Boolean(t.exitTicketActive),
    teams: t.teams || defaultTeams(),
    light: t.light ?? 2,
    diceCount: t.diceCount ?? 2,
    notesSize: t.notesSize ?? 1,
    strokes: t.strokes ?? [],
    ...Object.fromEntries(KEPT.map((k) => [k, t[k] ?? current[k]])),
    rounds: newRounds(),
    template: { id: t.id, name: t.name },
  };
};

// Håller en ruta innanför skärmen, även om mallen gjordes på en större skärm.
export const fitRect = (r, vp) => {
  const w = Math.min(r.w, vp.w - 16);
  const h = Math.min(r.h, vp.h - 16);
  return {
    w, h,
    x: Math.max(8, Math.min(r.x, vp.w - w - 8)),
    y: Math.max(8, Math.min(r.y, vp.h - h - 8)),
  };
};
// Som fitRect, men en ruta som hamnat utanför nederkanten läggs ovanför dockan, inte bakom den.
export const placeRect = (r, vp) => fitRect(r.y + r.h > vp.h - 8 ? { ...r, y: vp.h - r.h - 100 } : r, vp);

// Hittar en ledig plats så att nya rutor inte hamnar ovanpå de som redan är öppna.
export const findFreeSpot = (rect, others, vp) => {
  const top = 76, bottom = 100, gap = 12;
  const free = (x, y) => others.every((o) =>
    x + rect.w + gap <= o.x || o.x + o.w + gap <= x || y + rect.h + gap <= o.y || o.y + o.h + gap <= y);
  const inside = (x, y) => x >= 16 && y >= top && x + rect.w <= vp.w - 16 && y + rect.h <= vp.h - bottom;
  if (inside(rect.x, rect.y) && free(rect.x, rect.y)) return rect;
  // Annars den lediga platsen närmast upp till vänster, eller den som täcker minst.
  const covered = (x, y) => others.reduce((sum, o) => sum
    + Math.max(0, Math.min(x + rect.w, o.x + o.w) - Math.max(x, o.x))
    * Math.max(0, Math.min(y + rect.h, o.y + o.h) - Math.max(y, o.y)), 0);
  let best = { ...rect, x: 24, y: top };
  let least = Infinity;
  for (let y = top; y === top || y + rect.h <= vp.h - bottom; y += 20) {
    for (let x = 24; x + rect.w <= vp.w - 16; x += 20) {
      if (free(x, y)) return { ...rect, x, y };
      const c = covered(x, y);
      if (c < least) { least = c; best = { ...rect, x, y }; }
    }
  }
  return best;
};
