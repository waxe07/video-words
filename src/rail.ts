/**
 * The line of words. The place of the line and the moment of the video are one value: a word that stands in the middle is the word that is said now.
 * So the line runs by itself while the video plays, and the video runs under the finger when the line is pulled.
 */
import { clamp, part, smooth, Spring } from './motion';
import { el } from './screen';
import type { Word } from './words';

const GAP = 8, STOP = 22;                          // pt: between words, and after the end of a sentence
const LEAD = 60;                                   // pt per second before the first word and after the last one
const BIG = 0.14, ASIDE = 9;                       // the word under the finger grows, its neighbours make room

type Item = { node: HTMLElement; w: number; x: number; c: number; from: number; to: number; mid: number };

export class Rail {
  readonly node: HTMLElement;
  readonly items: Item[];
  readonly open = new Spring(0, { stiffness: 260, damping: 24 });
  readonly held = new Spring(0, { stiffness: 420, damping: 30 });
  private slope: number[] = [];

  constructor(parent: Element, words: Word[], readonly width: number) {
    this.node = el('rail', parent, '<div></div>');
    this.node.style.width = `${width}px`;
    let x = 0;
    this.items = words.map(([text, from, to]) => {
      const node = document.createElement('span');
      node.textContent = text;
      this.node.firstElementChild!.append(node);
      const w = node.offsetWidth, item = { node, w, x, c: x + w / 2, from, to, mid: (from + to) / 2 };
      x += w + (/[.!?]$/.test(text) ? STOP : GAP);
      return item;
    });
    // A smooth line through the middles of the words that never goes back.
    const it = this.items, d = it.slice(1).map((b, i) => (b.c - it[i].c) / (b.mid - it[i].mid));
    this.slope = it.map((_, i) => i === 0 || i === it.length - 1 ? LEAD : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  }

  /** Place of the line at this moment of the video. */
  at(t: number) {
    const it = this.items, a = it[0], z = it[it.length - 1];
    if (t <= a.mid) return a.c - (a.mid - t) * LEAD;
    if (t >= z.mid) return z.c + (t - z.mid) * LEAD;
    let i = 0;
    while (it[i + 1].mid < t) i++;
    const p = it[i], q = it[i + 1], h = q.mid - p.mid, u = (t - p.mid) / h, v = 1 - u;
    return (1 + 2 * u) * v * v * p.c + u * v * v * h * this.slope[i] + u * u * (3 - 2 * u) * q.c - u * u * v * h * this.slope[i + 1];
  }
  /** Moment of the video for this place of the line. */
  time(x: number) {
    let a = -2, b = this.items[this.items.length - 1].to + 3;
    for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (this.at(m) < x) a = m; else b = m; }
    return (a + b) / 2;
  }
  /** The word at this place. */
  nearest(x: number) { return this.items.reduce((best, it, i) => Math.abs(it.c - x) - it.w / 2 < Math.abs(this.items[best].c - x) - this.items[best].w / 2 ? i : best, 0); }
  get resting() { return this.open.resting && this.held.resting; }
  step(dt: number) { this.open.step(dt); this.held.step(dt); }

  draw(x: number, t: number) {
    const o = Math.max(0, this.open.value), k = 0.86 + 0.14 * o, held = this.held.value, middle = this.nearest(x);
    this.node.style.opacity = String(clamp(o * 1.4));
    this.node.style.transform = `translateY(${((1 - o) * 20).toFixed(2)}px) scale(${k.toFixed(4)})`;
    this.node.style.visibility = o < 0.004 ? 'hidden' : '';
    this.items.forEach((it, i) => {
      const said = smooth(part(t, it.from - 0.07, it.from + 0.05)) * (1 - smooth(part(t, it.to - 0.02, it.to + 0.16))), near = clamp(1 - Math.abs(it.c - x) / (it.w / 2 + 14)), on = said * (1 - held) + smooth(clamp(near * 1.5)) * held;
      const side = clamp((it.c - x) / 40, -1, 1) * (i === middle ? 0 : 1), s = 1 + 0.05 * said * (1 - held) + BIG * smooth(near) * held;
      it.node.style.transform = `translateX(${(this.width / 2 + it.x - x + side * ASIDE * held).toFixed(2)}px) scale(${s.toFixed(4)})`;
      it.node.style.color = `rgba(255,255,255,${((t > it.to ? 0.56 : 0.44) * (1 - on) + on).toFixed(3)})`;
    });
  }
}
