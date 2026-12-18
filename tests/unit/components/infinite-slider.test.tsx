import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MotionValue } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InfiniteSlider } from "@/components/motion/infinite-slider";
import {
  stubIntersectionObserver,
  stubResizeObserver,
  type FakeIntersectionObserver,
  type FakeResizeObserver,
} from "./helpers";

/*
 * Motion's animate() is swapped for a stand-in that records every animation the
 * slider starts and how each one ends, and the test decides whether reduced
 * motion is on. Everything else (motion.div, useMotionValue) is the real Motion.
 */
interface StartedAnimation {
  value: MotionValue<number>;
  keyframes: number[];
  options: { ease?: string; duration?: number; repeat?: number };
  /** Where in the loop it was started, in seconds (the slider sets this). */
  time: number;
  stop: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  play: ReturnType<typeof vi.fn>;
}

const { animate, reducedMotion } = vi.hoisted(() => ({ animate: vi.fn(), reducedMotion: { on: false } }));
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  animate,
  useReducedMotion: () => reducedMotion.on,
}));

let started: StartedAnimation[];
let resizeObservers: FakeResizeObserver[];
let intersectionObservers: FakeIntersectionObserver[];

beforeEach(() => {
  started = [];
  reducedMotion.on = false;
  animate.mockImplementation((value: MotionValue<number>, keyframes: number[], options: StartedAnimation["options"]) => {
    const animation: StartedAnimation = {
      value,
      keyframes,
      options,
      time: 0,
      stop: vi.fn(),
      pause: vi.fn(),
      play: vi.fn(),
    };
    started.push(animation);
    return animation;
  });
  resizeObservers = stubResizeObserver();
  intersectionObservers = stubIntersectionObserver();
  // jsdom does no layout, so give the list of items 300px and the strip it moves through 800px.
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
    return this.tagName === "UL" ? 300 : 800;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** 300px of items plus a 40px gap is one loop of 340px; at 34px a second it takes 10 seconds. */
const LOOP = 340;
const SECONDS = 10;

function renderTape() {
  render(
    <InfiniteSlider gap={40} speed={34} controlsLabel="the moving list of what we buy">
      <li>Singles</li>
      <li>Sealed product</li>
    </InfiniteSlider>,
  );
  // The browser measures the list, which is what lets the loop start.
  act(() => resizeObservers.forEach((observer) => observer.report()));
}

/** Plays the browser's part: the strip scrolls into or out of the window. */
function scrolledIntoView(visible: boolean) {
  act(() => intersectionObservers.forEach((observer) => observer.report(visible)));
}

describe("InfiniteSlider (the moving 'We buy' tape)", () => {
  it("drifts in an even, endless loop once it knows how wide its items are", () => {
    renderTape();

    expect(started).toHaveLength(1);
    expect(started[0].keyframes).toEqual([0, -LOOP]);
    expect(started[0].options).toMatchObject({ ease: "linear", duration: SECONDS, repeat: Infinity });
    expect(started[0].time).toBe(0);
  });

  it("watches the strip it moves through, to know when it is on screen", () => {
    renderTape();

    expect(intersectionObservers).toHaveLength(1);
    expect(intersectionObservers[0].observed).toHaveLength(1);
    expect(intersectionObservers[0].observed[0]).toContainElement(screen.getByRole("list"));
  });

  it("stops outright while it is off screen (not just paused), and carries on from the same place when it is back", () => {
    renderTape();
    const first = started[0];
    // The tape has travelled a quarter of the loop.
    act(() => first.value.set(-LOOP / 4));

    scrolledIntoView(false);
    expect(first.stop).toHaveBeenCalledTimes(1);
    // pause() would hold the tape still but keep Motion working on every frame.
    expect(first.pause).not.toHaveBeenCalled();
    expect(started).toHaveLength(1);

    scrolledIntoView(true);
    expect(started).toHaveLength(2);
    expect(started[1].keyframes).toEqual([0, -LOOP]);
    expect(started[1].time).toBeCloseTo(SECONDS / 4);
  });

  it("the pause button stops it outright until Play is pressed", async () => {
    const user = userEvent.setup();
    renderTape();
    const first = started[0];

    await user.click(screen.getByRole("button", { name: "Pause the moving list of what we buy" }));
    expect(first.stop).toHaveBeenCalledTimes(1);
    expect(first.pause).not.toHaveBeenCalled();
    expect(started).toHaveLength(1);

    // Scrolling away and back does not start it again while it is paused.
    scrolledIntoView(false);
    scrolledIntoView(true);
    expect(started).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Play the moving list of what we buy" }));
    expect(started).toHaveLength(2);
  });

  it("stops while a mouse is over it and starts again when the mouse leaves", async () => {
    const user = userEvent.setup();
    renderTape();

    // The copies that fill the rest of the strip are hidden from screen readers; the real list is the one with a role.
    const item = within(screen.getByRole("list")).getByText("Singles");
    await user.hover(item);
    expect(started[0].stop).toHaveBeenCalledTimes(1);
    expect(started).toHaveLength(1);

    await user.unhover(item);
    expect(started).toHaveLength(2);
  });

  it("never moves for someone who asks for reduced motion", () => {
    reducedMotion.on = true;
    renderTape();
    scrolledIntoView(true);

    expect(started).toHaveLength(0);
    // The items are still all there, once, as a plain list.
    expect(screen.getAllByRole("list")).toHaveLength(1);
    expect(within(screen.getByRole("list")).getByText("Singles")).toBeInTheDocument();
  });
});
