import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadRazorpay, RAZORPAY_CHECKOUT_URL } from "./razorpayLoader";

describe("Razorpay loading recovery", () => {
  let scripts: Array<{ src: string; onload: null | (() => void); onerror: null | (() => void); remove: ReturnType<typeof vi.fn> }>;
  beforeEach(() => {
    scripts = [];
    vi.useFakeTimers();
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", {
      getElementById: () => null,
      createElement: () => ({ src: "", onload: null, onerror: null, remove: vi.fn() }),
      head: { appendChild: (script: typeof scripts[number]) => scripts.push(script) },
    });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("retries a failed official SDK request and shares concurrent loads", async () => {
    const payment = loadRazorpay();
    expect(loadRazorpay()).toBe(payment);
    expect(scripts[0].src).toBe(RAZORPAY_CHECKOUT_URL);
    scripts[0].onerror?.();
    await Promise.resolve();
    expect(scripts).toHaveLength(2);
    expect(scripts[0].remove).toHaveBeenCalledOnce();
    window.Razorpay = function () {};
    scripts[1].onload?.();
    await expect(payment).resolves.toBeUndefined();
  });

  it("times out stalled requests and permits Pay Now to retry afterwards", async () => {
    const failure = expect(loadRazorpay()).rejects.toThrow("Unable to connect to Razorpay");
    await vi.advanceTimersByTimeAsync(24000);
    await failure;
    expect(scripts).toHaveLength(2);
    const retry = loadRazorpay();
    expect(scripts).toHaveLength(3);
    window.Razorpay = function () {};
    scripts[2].onload?.();
    await expect(retry).resolves.toBeUndefined();
  });

  it("does not accept a script load without a checkout constructor", async () => {
    const failure = expect(loadRazorpay()).rejects.toThrow("Unable to connect to Razorpay");
    scripts[0].onload?.();
    await Promise.resolve();
    scripts[1].onload?.();
    await failure;
  });
});