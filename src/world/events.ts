/** Things that happen in the 3D world, for the page to answer: sound, haptics, finds. */
export type Happening =
  | 'honk' | 'coconut' | 'land' | 'coffee' | 'letter' | 'kite' | 'knock' | 'chaos'
  | 'trail' | 'rocket' | 'jump' | 'flower' | 'breaker' | 'pothole'
  | 'right' | 'wrong' | 'pop' | 'ping' | 'whoosh' | 'win';
export const bus = {
  on: (_what: Happening) => {},
  emit(what: Happening) { bus.on(what); },
  /** One line from the scene to the visitor, shown above it. */
  say: (_text: string) => {},
  /** Somebody by the road was tapped and has something to say. */
  chat: (_who: number) => {},
};
