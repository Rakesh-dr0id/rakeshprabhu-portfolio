/**
 * Everything the site says lives in this file.
 *
 * To add a project, add one entry to `entries`. It gets its own full-screen
 * scene straight away: with no `object`, the pieces build its first letter.
 * To give it a shape of its own, add one in src/world/objects.ts and name it here.
 */
export type Area = 'professional' | 'personal';

export type ObjectName =
  | 'street' | 'letters' | 'shelf' | 'steps' | 'road' | 'kit' | 'lantern' | 'mast' | 'ring';

export interface Room {
  /** The darkest colour of the room; the far distance fades into it. */
  dark: string;
  /** The light behind the object. */
  glow: string;
  /** Buttons, status and highlights. */
  accent: string;
}

export interface Role { title: string; place: string; when: string; did: string }
export interface Link { label: string; href: string }

export interface Entry {
  id: string;
  area: Area;
  /** Short name, used for the label above the text and in the plain view. */
  name: string;
  /** What the board over the road calls it. Default: the name. */
  stop?: string;
  /** Where it stands right now. Keep it true. */
  status: string;
  /** The big line. */
  headline: string;
  story: string[];
  madeWith?: string[];
  links?: Link[];
  /** The small game at this stop: what its button says, how it's painted, and the first line above the scene. */
  play?: { act: string; paint: string; hint: string };
  roles?: Role[];
  skills?: { what: string; with: string }[];
  object?: ObjectName;
  /** What the pieces spell when the object is 'letters'. Default: first letter of the name. */
  letters?: string;
  room: Room;
}

export const person = {
  name: 'Rakesh Prabhu',
  letters: 'ROCKY',
  object: 'street' as ObjectName,
  title: 'Rakesh Prabhu, senior software developer',
  /** Under the picture when somebody shares the link. */
  share: 'Drive an auto-rickshaw through my work, from sunset to sunrise.',
  description:
    'Rakesh Prabhu is a senior software developer in Chennai, India. TypeScript, Next.js, Node.js and PostgreSQL at work; Android apps and games for fun.',
  intro:
    'I’m Rakesh, a senior software developer in Chennai. I build web platforms for work, and apps and games for fun.',
  room: { dark: '#07151f', glow: '#a03448', accent: '#ffb01f' } satisfies Room,
  email: 'rakeshprabhuofficial@gmail.com',
  /** In public/. Swap the file and keep the name. */
  resume: 'Rakesh-Prabhu-Resume.pdf',
  links: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rakesh-prabhu' },
    { label: 'GitHub', href: 'https://github.com/Rakesh-dr0id' },
  ] satisfies Link[],
};

export const areas: Record<Area, { title: string; line: string }> = {
  professional: { title: 'Professional', line: 'What I do for a living' },
  personal: { title: 'Personal', line: 'What I build because I want it to exist' },
};

export const entries: Entry[] = [
  {
    id: 'asset-platform',
    area: 'professional',
    name: 'Asset platform, Daimler India',
    stop: 'Asset platform',
    status: 'Senior Software Developer at InsighTek, April 2026 to now',
    headline: 'Every asset has a story.',
    story: [
      'It gets bought, moved, checked and one day retired. I work on the platform that keeps track of it all at Daimler India Commercial Vehicles, through InsighTek. I run it end to end, from new features to the “production is down” moments. Next.js up front, PostgreSQL underneath.',
    ],
    madeWith: ['Next.js', 'React', 'Node.js', 'PostgreSQL', 'Linux'],
    play: { act: 'Start the audit', paint: 'lorry', hint: 'Every one has a story. Tap one.' },
    object: 'shelf',
    room: { dark: '#0a1626', glow: '#28587f', accent: '#8fd3ff' },
  },
  {
    id: 'experience',
    area: 'professional',
    name: 'Before this',
    status: 'Building for the web since March 2023',
    headline: 'Front end first, then all the way down.',
    story: [],
    roles: [
      {
        title: 'Full-stack developer',
        place: 'Kubernetikos Infosec, Coimbatore',
        when: 'October 2024 to February 2026',
        did: 'Node.js and Express APIs, MongoDB tuning, GitHub Actions and AWS. I worked on making slow API responses faster.',
      },
      {
        title: 'Front-end engineer',
        place: 'Throughbit',
        when: 'March 2023 to September 2024',
        did: 'React and TypeScript interfaces for three production projects, blockchain ones included. Code splitting and lazy loading, so pages open sooner.',
      },
      {
        title: 'B.E. Computer Science',
        place: 'SCAD Institute of Technology',
        when: '2020',
        did: '',
      },
    ],
    skills: [
      { what: 'Front end', with: 'TypeScript, React, Next.js' },
      { what: 'Back end', with: 'Node.js, Express, PostgreSQL, MongoDB, Supabase' },
      { what: 'Running it', with: 'AWS, Linux, GitHub Actions' },
      { what: 'Phones and games', with: 'React Native, Expo, Godot' },
    ],
    links: [
      { label: 'Hotspotting', href: 'https://www.hotspotting.com.au' },
      { label: 'CoinDiary', href: 'https://coindiary.com' },
    ],
    play: { act: 'Drop it', paint: 'jump', hint: 'Drop each floor when it’s straight.' },
    object: 'steps',
    room: { dark: '#12131f', glow: '#3f4675', accent: '#b9c0ff' },
  },
  {
    id: 'aftershock',
    area: 'personal',
    name: 'Aftershock',
    status: 'Working Android build, being tuned on real rides',
    headline: 'The road has opinions. This app writes them down.',
    story: [
      'Drop your phone in the auto and go. Aftershock feels every speed breaker and pothole through the motion sensors and pins them on a map, and your rides stay on your phone. The hard part: telling a breaker from a pothole with the phone lying at any angle.',
    ],
    madeWith: ['React Native', 'Expo', 'Kotlin', 'MapLibre'],
    play: { act: 'Honk', paint: 'horn', hint: 'Jump for the marigolds.' },
    object: 'road',
    room: { dark: '#150d14', glow: '#7a3426', accent: '#ff9a3d' },
  },
  {
    id: 'postbuild',
    area: 'personal',
    name: 'PostBuild AI',
    status: 'Live and free, in early testing',
    headline: 'Shipping is fun. The paperwork after it isn’t.',
    story: [
      'PostBuild reads your README and makes the launch kit: store screenshots, store text, privacy policy, landing page and press kit, in one ZIP. You bring your own AI key and it’s saved only in your browser. Making that safe was the hard part.',
    ],
    madeWith: ['Next.js', 'TypeScript', 'Supabase', 'Vercel AI SDK'],
    links: [{ label: 'Open postbuildai.com', href: 'https://postbuildai.com' }],
    play: { act: 'Launch', paint: 'horn', hint: 'Press Launch, then catch all five.' },
    object: 'kit',
    room: { dark: '#16120b', glow: '#62501a', accent: '#ffe04f' },
  },
  {
    id: 'lanternfall',
    area: 'personal',
    name: 'Lanternfall',
    status: 'Playable in the browser and on Android, not public yet',
    headline: 'Four players, one dark stage, and somebody is lying.',
    story: [
      'A co-op game played by leather shadow puppets, after the tholu bommalata theatre of South India. You carry the light, and one of you is a traitor. Every drawing, sound and tune is made in code. The hard part: keeping four phones in step with no game server in the middle.',
    ],
    madeWith: ['Godot 4', 'GDScript', 'WebRTC'],
    play: { act: 'Find the liar', paint: 'sari', hint: 'Four puppets, one liar.' },
    object: 'lantern',
    room: { dark: '#1b0a14', glow: '#7c1f3a', accent: '#ffb65c' },
  },
  {
    id: 'deadsignal',
    area: 'personal',
    name: 'Deadsignal',
    status: 'In development, working title',
    headline: 'Somewhere in the fog, a radio is still talking.',
    story: [
      'A realistic single-player shooter about stealing signal cores, for PC and Android from one project. So far there’s a lead character, one corner of a dead port and a test yard. The hard part: a hero who looks right on a PC and still runs on a phone.',
    ],
    madeWith: ['Godot 4', 'GDScript'],
    play: { act: 'Listen', paint: 'pothole', hint: 'Drag to turn the dish.' },
    object: 'mast',
    room: { dark: '#121a1d', glow: '#4d6166', accent: '#ff7a66' },
  },
  {
    id: 'afterloop',
    area: 'personal',
    name: 'Afterloop',
    status: 'In development',
    headline: 'Habits run in loops. This one helps you step out.',
    story: ['A habit change app for your phone, built around one small step a day.'],
    play: { act: 'One small step', paint: 'board', hint: 'Round and round. There’s a way out.' },
    object: 'ring',
    room: { dark: '#07191b', glow: '#16625e', accent: '#8ff0dd' },
  },
];

export const howIBuild =
  'I build my personal projects with AI tools, mostly Claude Code. I decide what gets made, test it on my own phone and merge it.';

export const contact = {
  headline: 'Hiring, or building something strange?',
  story: 'Write to me at',
  letters: 'HELLO',
  /** About the garland, which holds the marigolds picked up on the way. */
  garland: {
    none: 'The garland is bare. There are {of} marigolds out there, along the road and in the games at each stop.',
    some: 'You brought {n} of {of} marigolds, and they’re all in the garland. The rest hang high over the road, or wait in the games at each stop.',
    all: 'You brought all {of} marigolds. The garland is full, and the rockets are for you.',
  },
};

/** The hunt: nine things to try. Each one draws a loop of the kolam. */
export const hunt = {
  title: 'Finish the kolam',
  line: 'Nine things on this street answer back. Each one you find draws a loop.',
  done: 'Kolam finished. The whole street is dancing.',
  /** Said once, when the first marigold is picked up. */
  road: 'Marigolds! Tap the auto to hop for the high ones.',
  /** Said when a stop's game is won. */
  prize: '{n} marigolds for the garland.',
  finds: [
    { id: 'honk', hint: 'Autos have horns.', found: 'You honked. Everybody heard.' },
    { id: 'coconut', hint: 'Tap a tree. Mind your head.', found: 'Coconut down.' },
    { id: 'coffee', hint: 'The coffee is getting cold.', found: 'Filter coffee, pulled long.' },
    { id: 'letter', hint: 'My name isn’t glued down.', found: 'You made my name jump.' },
    { id: 'kite', hint: 'Look above the trees.', found: 'Kite caught.' },
    { id: 'chaos', hint: 'One button is clearly a bad idea.', found: 'You pressed it. Of course.' },
    { id: 'breaker', hint: 'In Aftershock, let it find a speed breaker.', found: 'Speed breaker, mapped.' },
    { id: 'pothole', hint: 'In Aftershock, let it find a pothole.', found: 'Pothole, mapped.' },
    { id: 'flower', hint: 'In Aftershock, jump for the marigolds.', found: 'Marigolds, mid-air.' },
  ],
} as const;

/** What the people along the road say when you tap them. */
/** Said the first time the rockets are lit. */
export const boost = { act: 'Boost', first: 'Sivakasi rockets. Hold on tight!', last: 'End of the road. Victory lap!' };

export const people: string[][] = [
  ['“Have you eaten?”', '“Drive slowly. And eat something.”'],
  ['“In my day this road was a field.”', '“Good auto. Bad horn.”'],
  ['“Tea is ready. Tea is always ready.”', '“One more tea?”'],
  ['“Homework? What homework?”', '“Again! Do the horn again!”'],
  ['“Mine spins faster than your wheels.”', '“Anna, take us for a round!”'],
  ['“Is this the bus stop?”', '“Two minutes away, he said. An hour ago.”'],
  ['Woof.', 'Woof, but happier.'],
];
