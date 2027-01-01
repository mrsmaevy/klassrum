export const MOODS = [
  { emoji: '🤩', label: 'Toppen' },
  { emoji: '🙂', label: 'Bra' },
  { emoji: '😐', label: 'Sådär' },
  { emoji: '😔', label: 'Inte bra' },
];

export const STICKERS = {
  'Beröm': ['⭐', '🌟', '💯', '🏆', '🥇', '🥈', '🥉', '🏅', '🎉', '🎊', '🎈', '👏', '🙌', '👍', '💪', '✨', '🔥', '🚀', '💎', '👑', '❤️', '💚'],
  'Skola': ['📚', '📖', '💻', '🖍️', '🎒', '✏️', '🖊️', '📐', '📏', '✂️', '📎', '🍎', '🔬', '🧪', '🧲', '🎨', '🎭', '💡', '🎵', '🎸', '🥁', '🌍', '🔭', '🧮', '🔤', '🔢', '🏫', '🚌'],
  'Känslor': ['😀', '😂', '🥰', '😎', '🤩', '🥳', '😇', '🤔', '😮', '😴', '😢', '😡', '😱', '🤒', '🤗', '🤫', '🙈', '🤖', '👽', '🦸'],
  'Djur': ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐧', '🦉', '🦄', '🐝', '🦋', '🐞', '🐢', '🐙', '🦈', '🐬', '🐳', '🦖', '🐘'],
  'Natur och väder': ['☀️', '🌤️', '☁️', '🌧️', '⛈️', '❄️', '🌈', '🌙', '🌲', '🌳', '🌵', '🌷', '🌻', '🌹', '🍀', '🍁', '🍄', '🌊', '🌋', '🏔️'],
  'Mat': ['🍎', '🍌', '🍓', '🍇', '🍉', '🥕', '🥦', '🌽', '🍞', '🧀', '🥞', '🍕', '🌮', '🍝', '🍦', '🍩', '🍪', '🎂', '🍿', '🥛'],
  'Sport och lek': ['⚽', '🏀', '🏐', '🎾', '🏓', '🏒', '🥅', '🏊', '🚴', '🏃', '🤸', '🧗', '⛷️', '⛸️', '🛹', '🎯', '🎳', '🎲', '🧩', '🎮', '♟️', '🪁'],
  'Höst och vinter': ['🍂', '🌰', '🎃', '👻', '🕸️', '🦇', '🧙', '🕯️', '🎄', '🎅', '🎁', '⛄', '🦌', '🔔', '🧣', '🧤', '🎆'],
  'Vår och sommar': ['🐰', '🥚', '🐣', '🌱', '🌸', '🧹', '🎓', '🏖️', '⛱️', '🍉', '🍦', '😎', '⛵', '⛺', '🩴', '🌞'],
  'Tecken': ['✅', '❌', '❗', '❓', '⚠️', '🛑', '➡️', '⬅️', '⬆️', '⬇️', '🔴', '🟡', '🟢', '🔵', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '⏰', '📌', '🔍', '💬'],
};

export const BADGES = [
  ['Bra jobbat!', 'green'], ['Toppen!', 'gold'], ['Snyggt!', 'blue'], ['Superstjärna!', 'red'], ['Kämpa på!', 'gold'], ['Vilket samarbete!', 'green'],
  ['Kom ihåg!', 'red'], ['Viktigt!', 'red'], ['Läxa', 'blue'], ['Prov', 'red'], ['Rast', 'green'], ['Klart!', 'green'], ['Välkommen!', 'gold'], ['Trevlig helg!', 'blue'], ['Grattis!', 'gold'],
];

export const SCHOOL_COLORS = [
  { name: 'Vit', hex: '#FFFFFF' },
  { name: 'Grön', hex: '#6F8166', dark: true },
  { name: 'Ljusgrön', hex: '#E4F0DF' },
  { name: 'Ljusbeige', hex: '#FFF3E3' },
  { name: 'Mörkröd', hex: '#A14840', dark: true },
  { name: 'Gulbrun', hex: '#CAA663' },
];

const photo = (id) => ({
  full: `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1920&q=80`,
  thumb: `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=320&h=180&q=60`,
});
export const PHOTOS = [
  '1507525428034-b723cf961d3e',
  '1448375240586-882707db888b',
  '1464822759023-fed622ff2c3b',
  '1483921020237-2ff51e8e4b22',
  '1507783548227-544c3b8fc065',
  '1490750967868-88aa4486c946',
].map(photo);

export const AGENDA_ICONS = ['📋', '📖', '✍️', '🗣️', '👥', '💻', '📐', '🎨', '🧪', '🎧', '🔔', '⭐', '🏃', '🥪', '❓'];

export const PICTURE_SUPPORT = [
  { icon: '👂', label: 'Lyssna' },
  { icon: '📖', label: 'Läsa' },
  { icon: '✍️', label: 'Skriva' },
  { icon: '👀', label: 'Titta' },
  { icon: '🗣️', label: 'Samtala' },
  { icon: '👥', label: 'Grupparbete' },
  { icon: '👫', label: 'Pararbete' },
  { icon: '💻', label: 'Dator' },
  { icon: '🎨', label: 'Skapa' },
  { icon: '✂️', label: 'Klippa' },
  { icon: '📐', label: 'Räkna' },
  { icon: '🙋', label: 'Räck upp hand' },
  { icon: '🤫', label: 'Tyst' },
  { icon: '🥪', label: 'Äta' },
  { icon: '🧹', label: 'Städa' },
];

export const WORK_FORMATS = [
  { icon: '🤫', title: 'Tyst arbete', sub: 'Fokusera och arbeta självständigt', tone: 'red' },
  { icon: '💬', title: 'Viskton', sub: 'Prata lågmält med bänkgrannen', tone: 'green' },
  { icon: '👥', title: 'Fråga kompisen', sub: 'Hjälp varandra två och två', tone: 'gold' },
  { icon: '🤝', title: 'Samarbete', sub: 'Grupparbete och diskussion', tone: 'dark' },
];
