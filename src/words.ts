/** What was said in the video: the word, its start and its end in seconds. In Telegram this is the job of the speech recogniser. */
export type Word = [text: string, start: number, end: number];

export const WORDS: Word[] = [
  ['The', 0.97, 1.20], ['floor', 1.22, 1.52], ['is', 1.54, 1.64], ['finished.', 1.66, 2.06],
  ['The', 2.41, 2.56], ['tiles', 2.58, 2.96], ['come', 2.98, 3.18], ['on', 3.20, 3.36], ['Monday.', 3.38, 3.78],
  ['We', 4.10, 4.28], ['still', 4.30, 4.52], ['need', 4.54, 4.76], ['two', 4.78, 5.00], ['more', 5.02, 5.20], ['lamps.', 5.22, 5.60],
];
