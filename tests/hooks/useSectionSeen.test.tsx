import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { vi } from "vitest";
import useSectionSeen from "../../src/hooks/useSectionSeen";

type FakeObserver = {
  callback: IntersectionObserverCallback;
  observe: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
};

const observers: FakeObserver[] = [];

class FakeIntersectionObserver {
  callback: IntersectionObserverCallback;
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
  takeRecords = vi.fn(() => []);
  root = null;
  rootMargin = "";
  thresholds: number[] = [];

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    observers.push(this);
  }
}

const emit = (ratio: number, intersecting: boolean) => {
  const observer = observers[observers.length - 1];
  act(() => {
    observer.callback(
      [
        {
          isIntersecting: intersecting,
          intersectionRatio: ratio,
          intersectionRect: { height: 10 },
        } as IntersectionObserverEntry,
      ],
      observer as unknown as IntersectionObserver
    );
  });
};

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

const Probe = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { seen, markSeen } = useSectionSeen(ref, true);

  return (
    <div>
      <div ref={ref}>section</div>
      <span>{seen ? "seen" : "unseen"}</span>
      <button onClick={markSeen}>mark</button>
    </div>
  );
};

describe("useSectionSeen", () => {
  beforeEach(() => {
    observers.length = 0;
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 800,
    });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("marks the section seen only after it stays at least half visible for 1s", () => {
    render(<Probe />);

    emit(0.49, true);
    advance(1000);
    expect(screen.getByText("unseen")).toBeInTheDocument();

    emit(0.5, true);
    advance(999);
    expect(screen.getByText("unseen")).toBeInTheDocument();

    advance(1);
    expect(screen.getByText("seen")).toBeInTheDocument();
  });

  it("cancels the timer when the section leaves before 1s", () => {
    render(<Probe />);

    emit(0.8, true);
    advance(400);
    emit(0, false);
    advance(1000);

    expect(screen.getByText("unseen")).toBeInTheDocument();
  });

  it("marks the section seen immediately on click", () => {
    render(<Probe />);

    fireEvent.click(screen.getByRole("button", { name: "mark" }));

    expect(screen.getByText("seen")).toBeInTheDocument();
  });
});
