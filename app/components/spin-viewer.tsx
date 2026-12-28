'use client';
import { useEffect, useRef, useState } from 'react';

// Pre-rendered turntable from one .spin file. Only requested image ranges reach the browser.
const ANGLES = 72, HEIGHTS = 9, START_ANGLE = 8, START_HEIGHT = 3, SIZE = 720;
type SpinIndex = { starts: number[]; lengths: number[] };

export function SpinViewer({ title, url }: { title: string; url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef({ spin: () => {}, reset: () => {} });
  const [status, setStatus] = useState('Loading 360° view…');

  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext('2d')!;
    const abort = new AbortController();
    const limit = matchMedia('(pointer: coarse)').matches ? 60 : 140;
    const heights: (Blob[] | undefined)[] = [];
    const asked = new Set<number>();
    const cache = new Map<number, ImageBitmap>();
    const busy = new Set<number>();
    let az = START_ANGLE, el = START_HEIGHT, z = 1, px = 0, py = 0;
    let spinning = false, frame = 0, spinFrame = 0, shown = -1, dead = false;

    const angle = () => ((Math.round(az) % ANGLES) + ANGLES) % ANGLES;
    const height = () => Math.round(el);

    const near: [number, number][] = [];
    for (let de = -2; de <= 2; de++) for (let da = -14; da <= 14; da++) near.push([da, de]);
    const cost = ([da, de]: [number, number]) => Math.abs(da) + 4 * Math.abs(de);
    near.sort((a, b) => cost(a) - cost(b));

    let whole: ArrayBuffer | undefined;
    async function bytes(from: number, to: number) {
      if (whole) return whole.slice(from, to);
      const response = await fetch(url, {
        headers: { Range: `bytes=${from}-${to - 1}` },
        signal: abort.signal,
      });
      if (!response.ok) throw new Error(String(response.status));
      const body = await response.arrayBuffer();
      if (response.status === 206) return body;
      whole = body;
      return body.slice(from, to);
    }

    let index: Promise<SpinIndex> | undefined;
    async function readIndex(): Promise<SpinIndex> {
      let first = await bytes(0, 65536);
      if (first.byteLength < 4) throw new Error('Invalid .spin header');
      const headerSize = new DataView(first).getUint32(0, true);
      if (headerSize < 2 || headerSize > 1024 * 1024) throw new Error('Invalid .spin header size');
      if (first.byteLength < 4 + headerSize) first = await bytes(0, 4 + headerSize);
      if (first.byteLength < 4 + headerSize) throw new Error('Incomplete .spin header');
      const header = JSON.parse(new TextDecoder().decode(first.slice(4, 4 + headerSize))) as {
        angles: number; heights: number; lengths: number[];
      };
      if (header.angles !== ANGLES || header.heights !== HEIGHTS
          || header.lengths.length !== ANGLES * HEIGHTS
          || header.lengths.some((length) => !Number.isSafeInteger(length) || length < 1)) {
        throw new Error('Unsupported .spin file');
      }
      const bodySize = header.lengths.reduce((total, length) => total + length, 0);
      if (!Number.isSafeInteger(bodySize) || bodySize + 4 + headerSize > 50 * 1024 * 1024) {
        throw new Error('.spin file is too large');
      }
      let at = 4 + headerSize;
      const starts = header.lengths.map((length) => {
        const start = at;
        at += length;
        return start;
      });
      return { starts, lengths: header.lengths };
    }

    async function load(e: number) {
      if (e < 0 || e >= HEIGHTS || asked.has(e)) return;
      asked.add(e);
      try {
        const { starts, lengths } = await (index ??= readIndex());
        const first = e * ANGLES, last = first + ANGLES - 1;
        const body = await bytes(starts[first], starts[last] + lengths[last]);
        if (body.byteLength !== starts[last] + lengths[last] - starts[first]) throw new Error('Incomplete image data');
        heights[e] = Array.from({ length: ANGLES }, (_, a) => {
          const offset = starts[first + a] - starts[first];
          return new Blob([body.slice(offset, offset + lengths[first + a])], { type: 'image/webp' });
        });
        setStatus('');
        update();
      } catch {
        if (dead) return;
        asked.delete(e);
        index = undefined;
        setStatus('Part of this view did not load. Move it to try again.');
      }
    }

    // Decode only the frames around the current view, nearest first, four at a time.
    function fill() {
      const a = angle(), e = height();
      const wanted = near
        .map(([da, de]) => [e + de, (a + da + ANGLES) % ANGLES])
        .filter(([h]) => heights[h])
        .slice(0, limit);
      const keys = new Set(wanted.map(([h, n]) => h * ANGLES + n));
      for (const [h, n] of wanted) {
        if (busy.size >= 4) return;
        const k = h * ANGLES + n;
        if (cache.has(k) || busy.has(k)) continue;
        busy.add(k);
        createImageBitmap(heights[h]![n]).then((image) => {
          busy.delete(k);
          if (dead) return image.close();
          cache.set(k, image);
          for (const [old, bitmap] of cache) {
            if (cache.size <= limit + 8) break;
            if (!keys.has(old)) { bitmap.close(); cache.delete(old); }
          }
          request();
          fill();
        }, () => busy.delete(k));
      }
    }

    function draw() {
      frame = 0;
      const k = height() * ANGLES + angle();
      if (cache.has(k)) shown = k;
      const image = cache.get(k) ?? cache.get(shown);
      if (!image) return;
      const s = SIZE * z;
      g.clearRect(0, 0, SIZE, SIZE);
      g.drawImage(image, SIZE / 2 + px - s / 2, SIZE / 2 + py - s / 2, s, s);
    }
    function request() { if (!frame) frame = requestAnimationFrame(draw); }
    function update() {
      const e = height();
      [e, e - 1, e + 1].forEach((h) => void load(h));
      fill();
      request();
    }

    function zoom(factor: number) {
      z = Math.max(1, Math.min(2, z * factor));
      const max = (SIZE / 2) * (z - 1);
      px = Math.max(-max, Math.min(max, px));
      py = Math.max(-max, Math.min(max, py));
    }
    function turn(da: number, de: number) {
      az += da;
      el = Math.max(0, Math.min(HEIGHTS - 1, el + de));
      update();
    }
    function tick() {
      if (!spinning) return;
      turn(0.2, 0);
      spinFrame = requestAnimationFrame(tick);
    }
    function stop() { spinning = false; cancelAnimationFrame(spinFrame); }

    const pointers = new Map<number, PointerEvent>();
    const options = { signal: abort.signal };
    c.addEventListener('pointerdown', (v) => { c.setPointerCapture(v.pointerId); pointers.set(v.pointerId, v); stop(); }, options);
    c.addEventListener('pointermove', (v) => {
      const last = pointers.get(v.pointerId);
      if (!last) return;
      const scale = SIZE / c.clientWidth, dx = v.clientX - last.clientX, dy = v.clientY - last.clientY;
      const other = [...pointers.values()].find((p) => p.pointerId !== v.pointerId);
      pointers.set(v.pointerId, v);
      if (other) {
        const distance = (p: PointerEvent) => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
        zoom(distance(v) / (distance(last) || 1));
      } else if (v.buttons & 2 || v.shiftKey) {
        px += dx * scale;
        py += dy * scale;
        zoom(1);
      } else return turn(-dx / 5, dy / 28);
      request();
    }, options);
    for (const type of ['pointerup', 'pointercancel'] as const) c.addEventListener(type, (v) => pointers.delete(v.pointerId), options);
    c.addEventListener('contextmenu', (v) => v.preventDefault(), options);
    c.addEventListener('wheel', (v) => { v.preventDefault(); zoom(Math.exp(-v.deltaY * 0.001)); request(); }, { passive: false, signal: abort.signal });
    c.addEventListener('keydown', (v) => {
      const move: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      if (!move[v.key]) return;
      v.preventDefault();
      stop();
      turn(...move[v.key]);
    }, options);

    controls.current = {
      spin: () => { if (spinning) stop(); else { spinning = true; tick(); } },
      reset: () => { stop(); az = START_ANGLE; el = START_HEIGHT; z = 1; px = py = 0; update(); },
    };
    update();

    return () => {
      dead = true;
      stop();
      cancelAnimationFrame(frame);
      abort.abort();
      cache.forEach((image) => image.close());
    };
  }, [url]);

  return (
    <div className="spin">
      <canvas ref={canvas} width={SIZE} height={SIZE} tabIndex={0} aria-label={`360 degree view of ${title}. Drag or use the arrow keys to rotate.`} />
      {status && <p role="status">{status}</p>}
      <div>
        <button type="button" onClick={() => controls.current.spin()}>Auto spin</button>
        <button type="button" onClick={() => controls.current.reset()}>Reset</button>
      </div>
    </div>
  );
}
