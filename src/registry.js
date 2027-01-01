import {
  AlarmClock, AppWindow, BarChart3, CalendarCheck, CalendarClock, CalendarDays, CalendarHeart, Clock, Dices, FileText, Hourglass, Image, Link,
  MessageSquareText, MonitorPlay, NotebookPen, Puzzle, QrCode, Shuffle, SmilePlus, Timer, TrafficCone, Trophy, Users, Volume2,
} from 'lucide-react';
import { AgendaWidget, CheckInWidget, ClockWidget, DiceWidget, ExitTicketWidget, GroupWidget, LightWidget, NotesWidget, RandomizerWidget, ScoreWidget, TimerWidget, TimeTimerWidget, WorkFormatWidget, YouTubeWidget } from './widgets.jsx';
import { CalendarWidget, CountdownWidget, EmbedWidget, ImageWidget, LinkWidget, PdfWidget, PollWidget, QrWidget, ScheduleWidget, StopwatchWidget } from './more.jsx';
import { PictureWidget } from './Pictures.jsx';

// Ordningen här är ordningen i menyerna. cat är gruppen, tint ikonens färg.
// strip: rutor med inbäddat innehåll får en egen list att dra i, eftersom innehållet annars tar alla klick.
export const WIDGETS = {
  clock: { title: 'Klocka', Icon: Clock, Content: ClockWidget, tint: 'gold', cat: 'Tid' },
  timer: { title: 'Timer', Icon: AlarmClock, Content: TimerWidget, tint: 'gold', cat: 'Tid' },
  timetimer: { title: 'Time Timer', Icon: Hourglass, Content: TimeTimerWidget, tint: 'gold', cat: 'Tid' },
  stopwatch: { title: 'Stoppur', Icon: Timer, Content: StopwatchWidget, tint: 'gold', cat: 'Tid' },
  calendar: { title: 'Kalender', Icon: CalendarDays, Content: CalendarWidget, tint: 'gold', cat: 'Tid' },
  countdown: { title: 'Nedräkning', Icon: CalendarHeart, Content: CountdownWidget, tint: 'gold', cat: 'Tid' },
  schedule: { title: 'Schema', Icon: CalendarClock, Content: ScheduleWidget, tint: 'green', cat: 'Lektion' },
  agenda: { title: 'Agenda', Icon: CalendarCheck, Content: AgendaWidget, tint: 'green', cat: 'Lektion' },
  notes: { title: 'Anteckning', Icon: NotebookPen, Content: NotesWidget, tint: 'green', cat: 'Lektion' },
  bildstod: { title: 'Bildstöd', Icon: Puzzle, Content: PictureWidget, tint: 'green', cat: 'Lektion' },
  workformat: { title: 'Arbetssätt', Icon: Volume2, Content: WorkFormatWidget, tint: 'red', cat: 'Klassrum' },
  light: { title: 'Trafikljus', Icon: TrafficCone, Content: LightWidget, tint: 'red', cat: 'Klassrum' },
  randomizer: { title: 'Slumpa elev', Icon: Shuffle, Content: RandomizerWidget, tint: 'blue', cat: 'Elever' },
  group: { title: 'Grupper', Icon: Users, Content: GroupWidget, tint: 'blue', cat: 'Elever' },
  dice: { title: 'Tärning', Icon: Dices, Content: DiceWidget, tint: 'blue', cat: 'Elever' },
  score: { title: 'Poäng', Icon: Trophy, Content: ScoreWidget, tint: 'blue', cat: 'Elever' },
  poll: { title: 'Omröstning', Icon: BarChart3, Content: PollWidget, tint: 'green', cat: 'Svar från elever' },
  checkin: { title: 'Incheckning', Icon: SmilePlus, Content: CheckInWidget, tint: 'green', cat: 'Svar från elever' },
  exitticket: { title: 'Exit ticket', Icon: MessageSquareText, Content: ExitTicketWidget, tint: 'green', cat: 'Svar från elever' },
  youtube: { title: 'YouTube', Icon: MonitorPlay, Content: YouTubeWidget, tint: 'red', cat: 'Media och länkar', strip: true },
  image: { title: 'Bild', Icon: Image, Content: ImageWidget, tint: 'red', cat: 'Media och länkar' },
  pdf: { title: 'PDF', Icon: FileText, Content: PdfWidget, tint: 'red', cat: 'Media och länkar', strip: true },
  embed: { title: 'Bädda in', Icon: AppWindow, Content: EmbedWidget, tint: 'red', cat: 'Media och länkar', strip: true },
  link: { title: 'Länk', Icon: Link, Content: LinkWidget, tint: 'red', cat: 'Media och länkar' },
  qr: { title: 'QR-kod', Icon: QrCode, Content: QrWidget, tint: 'red', cat: 'Media och länkar' },
};

export const DEFAULT_DOCK = ['clock', 'timer', 'timetimer', 'schedule', 'agenda', 'notes', 'bildstod', 'workformat', 'light', 'randomizer', 'group', 'poll', 'checkin', 'exitticket'];
