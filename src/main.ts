/**
 * Telegram for iOS with words on a video that plays without sound. The words run along the lower edge, and the line of words is also the timeline:
 * pull it, and the video goes with the words.
 */
import clipUrl from '../assets/clip.mp4';
import { CHAT } from './chat';
import { Clip } from './clip';
import { FLOOR, H, W, type Feed, type Item } from './feed';
import { settled } from './glass';
import { ICONS } from './icons';
import { Spring, Tracker } from './motion';
import { Rail } from './rail';
import { backButton, chatScreen, el, title } from './screen';
import { WORDS } from './words';

if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) document.body.classList.add('apple');
const phone = document.getElementById('phone')!, query = new URLSearchParams(location.search), bare = query.has('bare');
const LENGTH = 6.533, SIZE = 300;
const EARLY = 0.42, LATE = 0.5;                    // seconds: the line comes before the first word and stays after the last one

let clock = 0, feed: Feed, item: Item, clip: Clip, rail: Rail, badge: HTMLElement;
let time = 0;                                      // moment of the video
const place = new Spring(0, { stiffness: 190, damping: 27 });      // place of the line while the video is not playing
place.unit = 60;
let mode: 'play' | 'drag' | 'settle' = 'play', goal = 0, word = -1;

async function start() {
  await document.fonts.ready;
  feed = chatScreen(phone);
  title(phone); backButton(phone);
  el('island', phone); el('clock', phone, '14:24'); el('system', phone, ICONS.system);
  item = feed.items.find((it) => it.m.photo === 'clip')!;
  clip = new Clip(item.media!, query.get('clip') ?? clipUrl, LENGTH, bare);
  badge = el('mute', item.media!, `<span>0:06</span>${ICONS.silent}`);
  rail = new Rail(item.media!, WORDS, SIZE - 16);
  await clip.loaded();
  clip.play();
  listen(); fit(); requestAnimationFrame(loop);
  Object.assign(window, { __settled: async () => { await settled(); await clip.settled(); }, __scene: { feed, item, clip, rail, get time() { return time; }, set time(v) { time = v; }, get mode() { return mode; } }, __ready: true });
}

function frame(dt: number) {
  clock += dt;
  feed.scroll.step(dt);
  if (mode === 'play') {
    if (bare) { time += dt; if (time >= LENGTH) time -= LENGTH; clip.seek(Math.floor(time * 30 + 1e-4) / 30 + 0.012); } else time = clip.now;
  } else {
    place.step(dt);
    time = Math.max(0, Math.min(LENGTH - 0.05, rail.time(place.value)));
    clip.seek(time);
    const now = rail.nearest(place.value);
    if (now !== word) { word = now; navigator.vibrate?.(4); }
    if (mode === 'settle' && Math.abs(place.value - place.target) < 0.6 && Math.abs(place.velocity) < 14) { mode = 'play'; time = rail.items[goal].from; clip.play(time); }
  }
  rail.open.to(mode !== 'play' || (time > WORDS[0][1] - EARLY && time < WORDS[WORDS.length - 1][2] + LATE) ? 1 : 0);
  rail.held.to(mode === 'drag' ? 1 : 0);
  rail.step(dt);
  feed.draw();
  rail.draw(mode === 'play' ? rail.at(time) : place.value, time);
  const left = `0:0${Math.max(0, Math.ceil(LENGTH - time) - 1)}`;
  if (badge.firstElementChild!.textContent !== left) badge.firstElementChild!.textContent = left;
}

/** Goes to a word and plays from it. */
function goTo(i: number, velocity = 0) {
  goal = Math.max(0, Math.min(rail.items.length - 1, i));
  mode = 'settle';
  place.velocity = velocity;
  place.to(rail.at(rail.items[goal].from));
}

// ---------- gestures ----------
type Grab = { kind: 'rail' | 'wait' | 'video' | 'scroll' | 'idle'; x: number; y: number; last: number; from: number; track: Tracker };
let grab: Grab | undefined;
const local = (e: PointerEvent): [number, number] => { const b = phone.getBoundingClientRect(), k = b.width / W; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };

function listen() {
  phone.addEventListener('pointerdown', (e) => {
    if (grab) return;
    const [x, y] = local(e), vx = x - item.x - 1, vy = y - feed.screenY(item.y) - 1, inside = vx > 0 && vx < SIZE && vy > 0 && vy < SIZE;
    phone.setPointerCapture(e.pointerId);
    grab = { kind: 'idle', x, y, last: y, from: 0, track: new Tracker() };
    if (y < 112 || y > FLOOR + 6) return;
    grab.kind = inside ? vy > SIZE - 64 && rail.open.target === 1 ? 'wait' : 'video' : 'scroll';
    grab.track.reset(grab.kind === 'wait' ? x : y, performance.now());
    if (grab.kind === 'wait') pull(grab); else feed.scroll.grab();
  });
  phone.addEventListener('pointermove', (e) => {
    if (!grab) return;
    const g = grab, [x, y] = local(e), dx = x - g.x, dy = y - g.y;
    if (g.kind === 'wait' && Math.hypot(dx, dy) > 6) {
      g.kind = Math.abs(dx) > Math.abs(dy) ? 'rail' : 'scroll';
      if (g.kind === 'rail') { g.from = place.value; g.x = x; } else { goTo(rail.nearest(place.value)); feed.scroll.grab(); g.track.reset(y, performance.now()); }
    }
    if (g.kind === 'video' && Math.hypot(dx, dy) > 8) g.kind = 'scroll';
    g.track.push(g.kind === 'rail' || g.kind === 'wait' ? x : y, performance.now());
    if (g.kind === 'rail') place.set(rubber(g.from - (x - g.x)));
    if (g.kind === 'scroll') feed.scroll.drag(g.last - y);
    g.last = y;
  });
  const finish = (e: PointerEvent) => {
    if (!grab) return;
    const g = grab, v = -g.track.velocity(performance.now());
    grab = undefined;
    if (g.kind === 'rail') goTo(rail.nearest(place.value + v * 0.14), v);
    else if (g.kind === 'wait') goTo(rail.nearest(place.value + local(e)[0] - item.x - 1 - SIZE / 2));      // a tap goes to the word under it
    else if (g.kind === 'video') { clip.node.muted = !clip.node.muted; badge.lastElementChild!.outerHTML = clip.node.muted ? ICONS.silent : ICONS.loud; feed.scroll.release(0); }
    else if (g.kind === 'scroll') feed.scroll.release(v);
  };
  phone.addEventListener('pointerup', finish);
  phone.addEventListener('pointercancel', finish);
}
/** The finger is on the line: the video stops and waits for it. */
function pull(g: Grab) {
  place.set(mode === 'play' ? rail.at(time) : place.value);
  mode = 'drag'; word = rail.nearest(place.value);
  g.from = place.value;
  clip.pause();
  navigator.vibrate?.(8);
}
function rubber(x: number) {
  const a = rail.at(0), b = rail.at(LENGTH), soft = (d: number) => (1 - 1 / (d * 0.55 / 90 + 1)) * 90;
  return x < a ? a - soft(a - x) : x > b ? b + soft(x - b) : x;
}

let last = 0;
function loop(now: number) {
  frame(last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60);
  last = now;
  requestAnimationFrame(loop);
}

/** On a computer - a phone in a frame, on a phone - the whole screen. */
function fit() {
  const w = innerWidth, h = innerHeight, wide = !bare && w > 520, k = bare ? 1 : wide ? Math.min(1.15, (h - 60) / (H + 24)) : Math.min(w / W, h / H);
  document.body.classList.toggle('framed', wide);
  document.body.classList.toggle('film', bare);          // recording without a graphics card: the blur needs a page to the right of the screen
  phone.style.transform = k === 1 ? '' : `scale(${k})`;
  if (bare) phone.style.cssText = 'left:0;top:0;margin:0';
}
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', fit);
start();
