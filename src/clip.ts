/**
 * The video in the bubble. It plays by itself without sound, and it can be taken to any moment.
 * A browser needs time to find a frame, so while the finger moves only the newest request is kept.
 */
export class Clip {
  readonly node = document.createElement('video');
  playing = true;
  private want = -1;
  private busy = false;
  private wait: (() => void)[] = [];
  private paper?: CanvasRenderingContext2D;

  /** stepped: the page moves the time itself, frame by frame (for a recording). */
  constructor(parent: Element, src: string, readonly length: number, private stepped = false) {
    const v = this.node;
    v.className = 'video'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.src = src;
    parent.append(v);
    v.addEventListener('seeked', () => {
      this.busy = false;
      this.paper?.drawImage(v, 0, 0);
      if (this.want >= 0) this.seek(this.want); else this.wait.splice(0).forEach((f) => f());
    });
    if (stepped) {
      const c = document.createElement('canvas');
      c.className = 'video'; parent.append(c);
      v.addEventListener('loadeddata', () => { c.width = v.videoWidth; c.height = v.videoHeight; this.paper = c.getContext('2d')!; this.paper.drawImage(v, 0, 0); });
    }
  }
  loaded() { return new Promise<void>((done) => { if (this.node.readyState > 1) done(); else this.node.addEventListener('loadeddata', () => done(), { once: true }); }); }
  /** The picture has reached the time that was asked for. */
  settled() { return new Promise<void>((done) => { if (this.busy) this.wait.push(done); else done(); }); }
  get now() { return this.node.currentTime; }

  play(from?: number) {
    this.playing = true;
    if (from !== undefined) this.seek(from);
    if (!this.stepped) this.node.play().catch(() => {});
  }
  pause() { this.playing = false; if (!this.stepped) this.node.pause(); }
  seek(t: number) {
    t = Math.max(0, Math.min(this.length - 0.04, t));
    if (this.busy) { this.want = t; return; }
    this.want = -1;
    if (Math.abs(t - this.node.currentTime) < 0.004) return;
    this.busy = true;
    this.node.currentTime = t;
  }
}
