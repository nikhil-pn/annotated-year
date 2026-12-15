import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { flushSync } from "react-dom";
import "../styles/bookflip.css";

/*
 * BookFlip: shows `front` as a closed book, then opens it and turns through `pages`.
 *
 * Model: leaf 0 is the cover (front = `front`, back = `insideCover`); leaf i (1..N) is
 * pages[i-1] with backs[i-1] on its reverse. `index` = how many leaves have turned, so
 * 0 = closed and N = the last page is showing. Each leaf is a rigid half-page hinged on
 * the spine; a turn rotates it 0 -> -180deg with the Web Animations API (transform and
 * opacity only, all on the compositor), and React state only changes when it lands.
 *
 * Turns are interruptible: asking for the opposite direction mid-turn reverses the
 * running turn from where it is; asking for more in the same direction queues them and
 * the extra turns run quicker (a short riffle) until the book reaches the target page.
 *
 * Technique after Matthew Yu's sketchbook hero (matthewyu.dev), reimplemented.
 */

export interface BookFlipProps {
  /** The closed book's cover, e.g. <Cover edition={e} headingLevel="h1" /> (no `animate`). */
  front: ReactNode;
  /** Right-hand pages in reading order: pages[0] shows when the cover opens. Keep it short (2-6). */
  pages: ReactNode[];
  /** Left-hand pages: backs[i] is printed on the back of pages[i]. Default: blank paper. */
  backs?: ReactNode[];
  /** Inside of the front cover (left page of the first spread). Default: patterned endpaper. */
  insideCover?: ReactNode;
  /** Open the book and turn every page by itself, then call onDone. A tap, swipe or key takes over. */
  autoPlay?: boolean;
  /** ms the closed book rests before autoplay opens it. Default 700. */
  startDelay?: number;
  /** ms autoplay rests on each page before turning it. Default 1300. */
  dwell?: number;
  /** Called once, the first time the last page is showing (autoplay or by hand). */
  onDone?: () => void;
  /** Called after each settled turn with the new position (0 = closed, N = last page). */
  onChange?: (index: number) => void;
  /** Caption per position: labels[0] = closed book, labels[i] = pages[i-1]. */
  labels?: string[];
  /** Page width / height. Default 17 / 22 (the magazine cover). */
  aspect?: number;
  /** "spread" = two-page spread, "single" = one page, "auto" = single when narrower than singleBelow. */
  layout?: "auto" | "spread" | "single";
  /** px width under which "auto" uses the single-page layout. Default 560. */
  singleBelow?: number;
  /** Previous / next buttons and the caption under the book. Default true. */
  controls?: boolean;
  /** Settle in on mount, same motion as .cover--animate. Default true. */
  arrive?: boolean;
  /** Cover turn in ms (heavier board, a little slower). Default 1050. */
  coverDuration?: number;
  /** Page turn in ms. Default 850. */
  turnDuration?: number;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
}

/* ---------------------------------------------------------------- motion constants */

const EASE = "cubic-bezier(0.42, 0.05, 0.25, 1)"; // slow lift, fast through the middle, soft landing
const QUICK_EASE = "cubic-bezier(0.3, 0.1, 0.3, 1)"; // queued turns: no long dwell at either end
const SPINE_SHIFT = "translateX(-25%)"; // closed book centred: the right half sits mid-stage
const TILT_X = 6; // deg, closed-book hover
const TILT_Y = 9;
const TILT_LIFT = 1.02;
const SWIPE_PX = 40;

/* opacity as a function of the leaf's angle (deg). The turn's easing is applied to the
   whole effect, so keyframe offsets are in eased progress = angle / 180 exactly. */
type Sample = readonly [deg: number, value: number];
const FRONT_SHADE: Sample[] = [[0, 0], [45, 0.29], [90, 1], [180, 1]]; // ~ 1 - cos(angle)
const BACK_SHADE: Sample[] = [[0, 1], [90, 1], [135, 0.29], [180, 0]];
const CAST_RIGHT: Sample[] = [[0, 0], [22, 0.9], [90, 0], [180, 0]]; // shadow on the page being uncovered
const CAST_LEFT: Sample[] = [[0, 0], [90, 0], [158, 0.9], [180, 0]]; // shadow on the page being covered
const LEFT_IN: Sample[] = [[0, 0], [100, 0], [180, 1]]; // left page block appears as the cover lands

function opacityFrames(samples: readonly Sample[], forward: boolean): Keyframe[] {
  return samples
    .map(([deg, opacity]) => ({ offset: forward ? deg / 180 : 1 - deg / 180, opacity }))
    .sort((a, b) => a.offset - b.offset);
}

/* ---------------------------------------------------------------- media queries */

function mediaStore(query: string) {
  return {
    subscribe(cb: () => void) {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    get: () => window.matchMedia(query).matches,
  };
}
const reducedStore = mediaStore("(prefers-reduced-motion: reduce)");
const finePointerStore = mediaStore("(hover: hover) and (pointer: fine)");
const serverFalse = () => false;

/* ---------------------------------------------------------------- component */

interface Flight {
  from: number;
  to: number;
  anims: Animation[];
  reversed: boolean;
  fade: boolean; // reduced motion: a crossfade, not a turn
}

const INTERACTIVE = "a, button, input, select, textarea, label, summary, [data-bookflip-ignore]";

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 10 30" fill="none" aria-hidden="true">
      <polyline
        points={dir === "left" ? "8,2 2,15 8,28" : "2,2 8,15 2,28"}
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BookFlip({
  front,
  pages,
  backs,
  insideCover,
  autoPlay = false,
  startDelay = 700,
  dwell = 1300,
  onDone,
  onChange,
  labels,
  aspect = 17 / 22,
  layout = "auto",
  singleBelow = 560,
  controls = true,
  arrive = true,
  coverDuration = 1050,
  turnDuration = 850,
  className,
  style,
  "aria-label": ariaLabel = "Book",
}: BookFlipProps) {
  const N = pages.length;
  const reduced = useSyncExternalStore(reducedStore.subscribe, reducedStore.get, serverFalse);
  const finePointer = useSyncExternalStore(finePointerStore.subscribe, finePointerStore.get, serverFalse);

  const [index, setIndex] = useState(0); // settled position
  const [aim, setAim] = useState(0); // where the reader is heading (drives caption + buttons)
  const [flying, setFlying] = useState<number | null>(null); // leaf in the air (gets the top z-index)
  const [tookOver, setTookOver] = useState(false);
  const [single, setSingle] = useState(layout === "single");

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const spreadRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const castRRef = useRef<HTMLDivElement>(null);
  const castLRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const leafRefs = useRef<(HTMLDivElement | null)[]>([]);

  const indexRef = useRef(0);
  const targetRef = useRef(0);
  const flightRef = useRef<Flight | null>(null);
  const cfg = useRef({ N, single, reduced, coverDuration, turnDuration, onDone, onChange });
  useLayoutEffect(() => {
    cfg.current = { N, single, reduced, coverDuration, turnDuration, onDone, onChange };
  });

  /* layout: two-page spread, or one page on narrow screens */
  useLayoutEffect(() => {
    if (layout !== "auto") {
      setSingle(layout === "single");
      return;
    }
    const el = rootRef.current;
    if (!el) return;
    const measure = (w: number) => setSingle(w < singleBelow);
    measure(el.getBoundingClientRect().width);
    const ro = new ResizeObserver((entries) => measure(entries[0].contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [layout, singleBelow]);

  /* a layout switch mid-turn: land the turn at once */
  useEffect(() => {
    flightRef.current?.anims.forEach((a) => a.finish());
  }, [single]);

  /* ------------------------------------------------------------ turning */

  function startFlight(from: number, to: number) {
    const c = cfg.current;
    const forward = to > from;
    const leafIdx = forward ? from : to;
    const leaf = leafRefs.current[leafIdx];
    const spread = spreadRef.current;
    if (!leaf || !spread) return;
    if (leafIdx === 0) tiltTo(0, 0, 1, 0, 0);

    if (c.reduced) {
      const out = spread.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease-in", fill: "forwards" });
      const f: Flight = { from, to, anims: [out], reversed: false, fade: true };
      flightRef.current = f;
      out.onfinish = () => land(f);
      return;
    }

    const chained = Math.abs(targetRef.current - from) > 1;
    const duration = chained ? Math.round(c.turnDuration * 0.6) : leafIdx === 0 ? c.coverDuration : c.turnDuration;
    const opts: KeyframeAnimationOptions = { duration, easing: chained ? QUICK_EASE : EASE, fill: "forwards" };
    const anims: Animation[] = [];
    const fade = (el: Element | null | undefined, samples: readonly Sample[]) => {
      if (el) anims.push(el.animate(opacityFrames(samples, forward), opts));
    };

    const flat = { transform: "rotateY(0deg)" };
    const over = { transform: "rotateY(-180deg)" };
    const main = leaf.animate(forward ? [flat, over] : [over, flat], opts);
    anims.push(main);
    fade(leaf.querySelector(".bf-front > .bf-shade"), FRONT_SHADE);
    fade(castRRef.current, CAST_RIGHT);
    if (!c.single) {
      fade(leaf.querySelector(".bf-back > .bf-shade"), BACK_SHADE);
      fade(castLRef.current, CAST_LEFT);
      if (leafIdx === 0) {
        // the book slides from "closed, centred" to "open, centred" as the cover swings
        const closed = { transform: SPINE_SHIFT };
        const open = { transform: "translateX(0%)" };
        anims.push(spread.animate(forward ? [closed, open] : [open, closed], opts));
        fade(leftRef.current, LEFT_IN);
      }
    }

    const f: Flight = { from, to, anims, reversed: false, fade: false };
    flightRef.current = f;
    setFlying(leafIdx);
    main.onfinish = () => land(f);
  }

  function land(f: Flight) {
    if (flightRef.current !== f) return;
    const dest = f.reversed ? f.from : f.to;
    flightRef.current = null;
    indexRef.current = dest;
    // commit the landed state to the inline styles BEFORE dropping the fill-forwards
    // animations, so no frame can show the old position
    flushSync(() => {
      setIndex(dest);
      setFlying(null);
    });
    f.anims.forEach((a) => a.cancel());
    if (f.fade) spreadRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
    const t = targetRef.current;
    if (t !== dest) startFlight(dest, dest + Math.sign(t - dest));
  }

  function goTo(target: number, byUser: boolean) {
    const t = Math.max(0, Math.min(cfg.current.N, target));
    if (byUser) setTookOver(true);
    targetRef.current = t;
    setAim(t);
    const f = flightRef.current;
    if (!f) {
      const i = indexRef.current;
      if (t !== i) startFlight(i, i + Math.sign(t - i));
      return;
    }
    if (f.fade) return; // crossfades just finish; land() then heads for the target
    const onward = Math.sign(t - f.from) === Math.sign(f.to - f.from);
    if (onward === f.reversed) {
      // heading the wrong way: turn the leaf back from wherever it is now
      f.reversed = !f.reversed;
      f.anims.forEach((a) => a.reverse());
    }
  }
  const step = (delta: number) => goTo(targetRef.current + delta, true);

  /* ------------------------------------------------------------ closed-book tilt */

  const tilt = useRef({ rx: 0, ry: 0, s: 1, gx: 0, gy: 0, trx: 0, try: 0, ts: 1, tgx: 0, tgy: 0, raf: 0, last: 0 });

  function tiltTo(rx: number, ry: number, s: number, gx: number, gy: number) {
    const T = tilt.current;
    T.trx = rx;
    T.try = ry;
    T.ts = s;
    T.tgx = gx;
    T.tgy = gy;
    if (!T.raf) T.raf = requestAnimationFrame(tick);
  }

  function tick(now: number) {
    const T = tilt.current;
    const dt = T.last ? Math.min(64, now - T.last) : 16;
    T.last = now;
    const k = 1 - Math.exp(-dt / 110); // frame-rate independent ease toward the target
    T.rx += (T.trx - T.rx) * k;
    T.ry += (T.try - T.ry) * k;
    T.s += (T.ts - T.s) * k;
    T.gx += (T.tgx - T.gx) * k;
    T.gy += (T.tgy - T.gy) * k;
    const settled =
      Math.abs(T.trx - T.rx) < 0.01 && Math.abs(T.try - T.ry) < 0.01 && Math.abs(T.ts - T.s) < 0.0005 && Math.abs(T.tgx - T.gx) < 0.002 && Math.abs(T.tgy - T.gy) < 0.002;
    if (settled) {
      T.rx = T.trx;
      T.ry = T.try;
      T.s = T.ts;
      T.gx = T.tgx;
      T.gy = T.tgy;
    }
    const rest = T.rx === 0 && T.ry === 0 && T.s === 1;
    if (tiltRef.current) tiltRef.current.style.transform = rest ? "" : `rotateX(${T.rx.toFixed(3)}deg) rotateY(${T.ry.toFixed(3)}deg) scale(${T.s.toFixed(4)})`;
    if (glareRef.current) glareRef.current.style.transform = `translate(${(T.gx * 25).toFixed(2)}%, ${(T.gy * 25).toFixed(2)}%)`;
    if (settled) {
      T.raf = 0;
      T.last = 0;
    } else {
      T.raf = requestAnimationFrame(tick);
    }
  }

  function setHover(on: boolean) {
    stageRef.current?.classList.toggle("is-hover", on);
    if (!on) tiltTo(0, 0, 1, 0, 0);
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !finePointer || reduced || indexRef.current !== 0 || flightRef.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    // the closed book occupies the middle half of the stage in the spread layout
    const left = single ? r.left : r.left + r.width / 4;
    const width = single ? r.width : r.width / 2;
    const nx = ((e.clientX - left) / width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (Math.abs(nx) > 1 || Math.abs(ny) > 1) return setHover(false);
    stageRef.current?.classList.add("is-hover");
    // press: the side under the pointer sinks away from the viewer
    tiltTo(-ny * TILT_X, nx * TILT_Y, TILT_LIFT, nx, ny);
  }

  /* ------------------------------------------------------------ input */

  const press = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    press.current = { x: e.clientX, y: e.clientY };
    swiped.current = false;
  }
  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    const p = press.current;
    press.current = null;
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
      swiped.current = true;
      step(dx < 0 ? 1 : -1);
    }
  }
  function onClick(e: ReactMouseEvent<HTMLDivElement>) {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    if ((e.target as Element).closest(INTERACTIVE)) return; // links inside a page keep working
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const closed = targetRef.current === 0;
    if (single) return step(x < 0.3 && !closed ? -1 : 1);
    if (closed) return x > 0.25 && x < 0.75 ? step(1) : undefined;
    step(x < 0.5 ? -1 : 1);
  }
  function onKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget || e.metaKey || e.ctrlKey || e.altKey) return;
    const map: Record<string, number | undefined> = {
      ArrowRight: targetRef.current + 1,
      PageDown: targetRef.current + 1,
      " ": targetRef.current + 1,
      Enter: targetRef.current + 1,
      ArrowLeft: targetRef.current - 1,
      PageUp: targetRef.current - 1,
      Home: 0,
      End: N,
    };
    const t = map[e.key];
    if (t === undefined) return;
    e.preventDefault();
    goTo(t, true);
  }

  /* ------------------------------------------------------------ autoplay, callbacks, cleanup */

  useEffect(() => {
    if (!autoPlay || tookOver || index >= N) return;
    const id = window.setTimeout(() => goTo(indexRef.current + 1, false), index === 0 ? startDelay : dwell);
    return () => window.clearTimeout(id);
    // goTo only reads refs, so it is safe to leave out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, tookOver, index, N, startDelay, dwell]);

  /* Arrow keys work as soon as the page loads, while nothing else has focus and the book is on screen. */
  useEffect(() => {
    function onWinKey(ev: KeyboardEvent) {
      if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.defaultPrevented) return;
      if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
      const active = document.activeElement;
      if (active && active !== document.body && active !== document.documentElement) return;
      const el = rootRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 80 || r.top > window.innerHeight - 80) return;
      ev.preventDefault();
      goTo(targetRef.current + (ev.key === "ArrowRight" ? 1 : -1), true);
    }
    window.addEventListener("keydown", onWinKey);
    return () => window.removeEventListener("keydown", onWinKey);
    // goTo only reads refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const doneRef = useRef(false);
  const firstRef = useRef(true);
  useEffect(() => {
    if (firstRef.current) {
      firstRef.current = false;
    } else {
      cfg.current.onChange?.(index);
    }
    if (N > 0 && index === N && !doneRef.current) {
      doneRef.current = true;
      cfg.current.onDone?.();
    }
  }, [index, N]);

  useEffect(() => {
    const T = tilt.current;
    return () => {
      flightRef.current?.anims.forEach((a) => a.cancel());
      flightRef.current = null;
      if (T.raf) cancelAnimationFrame(T.raf);
      T.raf = 0;
    };
  }, []);

  /* ------------------------------------------------------------ render */

  const caption = labels?.[aim] ?? (aim === 0 ? "Cover" : `${aim} / ${N}`);
  const rootClass = [
    "bookflip",
    single ? "bookflip--single" : "bookflip--spread",
    arrive ? "bookflip--arrive" : "",
    index === N ? "is-end" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={rootRef}
      className={rootClass}
      style={style}
      role="group"
      aria-roledescription="book"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <div
        ref={stageRef}
        className={`bf-stage${index > 0 ? " is-open" : ""}`}
        style={{ aspectRatio: String(single ? aspect : aspect * 2) }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (press.current = null)}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHover(false)}
        onClick={onClick}
      >
        <div ref={tiltRef} className="bf-tilt">
          <div ref={spreadRef} className="bf-spread" style={{ transform: !single && index === 0 ? SPINE_SHIFT : undefined }}>
            <div ref={leftRef} className="bf-under bf-under--left" style={{ opacity: index === 0 ? 0 : 1 }} aria-hidden="true">
              <div className="bf-shadow bf-shadow--left" />
              <div className="bf-block bf-block--left" />
            </div>
            <div className="bf-under" aria-hidden="true">
              <div className="bf-shadow bf-shadow--right" />
              <div className="bf-block bf-block--right" />
            </div>

            {Array.from({ length: N + 1 }, (_, i) => {
              const turned = i < index;
              const z = flying === i ? N + 3 : turned ? i + 1 : N - i + 1;
              const frontShown = i === index;
              const backShown = !single && i === index - 1;
              return (
                <div
                  key={i}
                  ref={(el) => {
                    leafRefs.current[i] = el;
                  }}
                  className={`bf-leaf${i === index && i < N && !reduced ? " is-next" : ""}`}
                  style={{ zIndex: z, transform: turned ? "rotateY(-180deg)" : "rotateY(0deg)" }}
                >
                  <div className="bf-face bf-front" inert={!frontShown}>
                    <div className="bf-content">{i === 0 ? front : pages[i - 1]}</div>
                    {i === 0 && <div ref={glareRef} className="bf-glare" aria-hidden="true" />}
                    <div className="bf-shade" aria-hidden="true" />
                  </div>
                  <div className="bf-face bf-back" inert={!backShown}>
                    <div className="bf-content">
                      {i === 0 ? (insideCover ?? <div className="bf-endpaper" />) : (backs?.[i - 1] ?? <div className="bf-blank" />)}
                    </div>
                    <div className="bf-shade" aria-hidden="true" />
                  </div>
                </div>
              );
            })}

            <div ref={castRRef} className="bf-cast bf-cast--right" style={{ zIndex: N + 2 }} aria-hidden="true" />
            <div ref={castLRef} className="bf-cast bf-cast--left" style={{ zIndex: N + 2 }} aria-hidden="true" />
          </div>
        </div>
      </div>

      {controls && (
        <div className="bf-bar">
          <button type="button" className="bf-btn" onClick={() => step(-1)} disabled={aim === 0} aria-label={aim === 1 ? "Close the book" : "Previous page"}>
            <Chevron dir="left" />
          </button>
          <p className="bf-caption" aria-live="polite">
            <span key={caption}>{caption}</span>
          </p>
          <button type="button" className="bf-btn" onClick={() => step(1)} disabled={aim === N} aria-label={aim === 0 ? "Open the book" : "Next page"}>
            <Chevron dir="right" />
          </button>
        </div>
      )}
    </div>
  );
}

export default BookFlip;
