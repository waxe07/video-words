/**
 * The conversation for the prototype. The people and the shoot are made up.
 * One line: who (t - the other person, w - waxe), time, then text. @name - photo or video, the words after it are its caption.
 */
export type Message = { mine: boolean; time: string; minute: number; day: string; text?: string; photo?: string };

const talk = (days: [string, string][]): Message[] => days.flatMap(([day, lines]) => lines.trim().split('\n').map((line) => {
  const [, who, time, rest] = /^(\S) (\d\d:\d\d) (.+)$/.exec(line.trim())!, [h, m] = time.split(':').map(Number);
  const base = { mine: who === 'w', time, minute: h * 60 + m, day }, photo = /^@(\w+) ?(.*)$/.exec(rest);
  return photo ? { ...base, photo: photo[1], text: photo[2] || undefined } : { ...base, text: rest };
}));

export const CHAT = {
  name: 'Tomas Weber', avatar: 'tomas', status: 'online', messages: talk([
    ['Yesterday', `
      t 17:20 The old plaster is off, we start the floor tomorrow
      w 17:26 Great. Send me something when it's done
      t 17:27 Will do`],
    ['Today', `
      w 14:10 Hi Tomas, how is it going there?
      t 14:12 Good, can I call you?
      w 14:13 I'm in a meeting, can't talk or listen. Write to me
      t 14:19 @clip Filmed it instead, have a look`]]),
};
