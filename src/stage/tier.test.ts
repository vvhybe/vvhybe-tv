import { describe, expect, it } from "vitest";
import { isOld, lowest, pickTier, pixelsPer, stageMeter, tierFor, tierStore } from "./tier";

const gl = {} as WebGL2RenderingContext;

describe("the stage's tier", () => {
  it("plays flat without WebGL", () => {
    expect(pickTier(null)).toBe("flat");
  });

  it("plays flat under 30 frames a second, lighter under 50, whole above", () => {
    expect(pickTier(gl, 24)).toBe("flat");
    expect(pickTier(gl, 40)).toBe("lite");
    expect(pickTier(gl, 47)).toBe("lite"); // one frame in six dropped on a 60 Hz screen: a stutter
    expect(pickTier(gl, 58)).toBe("full");
    expect(tierFor(47)).toBe("lite");
  });

  it("starts whole until the frame rate is measured", () => {
    expect(pickTier(gl)).toBe("full");
  });

  it("draws lite in fewer pixels than whole, on any screen", () => {
    expect(pixelsPer("full", 1)).toBe(1);
    expect(pixelsPer("lite", 1)).toBeCloseTo(0.7); // a television's 1920×1080 drawn in 1344×756
    expect(pixelsPer("full", 2)).toBe(1.5); // never more than one and a half device pixels per stage pixel
    expect(pixelsPer("lite", 2)).toBeCloseTo(1.05);
    expect(pixelsPer("full", 0)).toBe(1); // a browser that gives no ratio
  });

  it("knows an old television by its browser", () => {
    const samsung = (engine: string) =>
      `Mozilla/5.0 (SMART-TV; Linux; Tizen 4.0) AppleWebKit/537.36 (KHTML, like Gecko) ${engine} TV Safari/537.36`;
    expect(isOld(samsung("SamsungBrowser/2.1 Chrome/56.0.2924.0"))).toBe(true); // theirs, of 2018
    expect(isOld(samsung("SamsungBrowser/3.0 Chrome/69.0.3497.106"))).toBe(true); // of 2020
    expect(isOld(samsung("SamsungBrowser/4.0 Chrome/94.0.4606.31"))).toBe(false);
    expect(
      isOld("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36"),
    ).toBe(false);
    expect(isOld("Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:150.0) Gecko/20100101 Firefox/150.0")).toBe(false);
  });

  it("only ever steps down", () => {
    expect(lowest("full", "lite")).toBe("lite");
    expect(lowest("flat", "lite")).toBe("flat");
    expect(lowest("full", "full")).toBe("full");
  });
});

// a run of frames `dt` seconds apart, from `from` to `to`, with the stage shown or not; the rates it measured
function run(meter: ReturnType<typeof stageMeter>, from: number, to: number, dt: number, shown = true) {
  const rates: number[] = [];
  for (let t = from; t < to - 1e-9; t += dt) {
    const fps = meter(t, shown);
    if (fps !== null) rates.push(fps);
  }
  return rates;
}

describe("the stage's frame rate, measured while it is drawn", () => {
  it("measures nothing while the stage is hidden", () => {
    expect(run(stageMeter(), 0, 30, 1 / 60, false)).toEqual([]);
  });

  it("gives the rate once it has drawn three seconds, after half a second to settle", () => {
    const meter = stageMeter();
    expect(run(meter, 0, 3.4, 1 / 40)).toEqual([]);
    const [fps] = run(meter, 3.4, 3.6, 1 / 40);
    expect(fps).toBeCloseTo(40, 0);
  });

  it("counts only the frames drawn while the stage shows, across its showings", () => {
    const meter = stageMeter();
    run(meter, 0, 2, 1 / 30); // the first break, slow
    run(meter, 2, 600, 1 / 60, false); // ten minutes of an episode: the stage is hidden
    const rates = run(meter, 600, 602.5, 1 / 30); // the next break: 1.5 + 2 seconds counted
    expect(rates).toHaveLength(1);
    expect(rates[0]).toBeCloseTo(30, 0);
  });

  it("doesn't count a pause, such as a hidden tab, as one slow frame", () => {
    const meter = stageMeter();
    run(meter, 0, 2, 1 / 60);
    const rates = run(meter, 62, 66, 1 / 60); // a minute away, then back
    expect(rates).toHaveLength(1);
    expect(rates[0]).toBeCloseTo(60, 0);
  });
});

describe("the tier a television measured, kept for its next visit", () => {
  const memory = () => {
    const kept = new Map<string, string>();
    return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  };

  it("keeps a lighter tier", () => {
    const store = memory();
    tierStore(store).set("lite");
    expect(tierStore(store).get()).toBe("lite");
  });

  it("knows nothing on a first visit, from a stranger's value, or where the browser keeps nothing", () => {
    expect(tierStore(memory()).get()).toBeNull();
    const store = memory();
    store.setItem("vvhybe-tv:tier", "fast");
    expect(tierStore(store).get()).toBeNull();
    expect(tierStore(undefined).get()).toBeNull();
    const refusing = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(tierStore(refusing).get()).toBeNull();
    expect(() => tierStore(refusing).set("flat")).not.toThrow();
  });
});
