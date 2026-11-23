export const RAZORPAY_CHECKOUT_URL = "https://checkout.razorpay.com/v1/checkout.js";
const SCRIPT_ID = "razorpay-checkout-sdk";
const LOAD_TIMEOUT_MS = 12000;
let pendingLoad: Promise<void> | undefined;

function loadAttempt(): Promise<void> {
  return new Promise((resolve, reject) => {
    document.getElementById(SCRIPT_ID)?.remove();
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = RAZORPAY_CHECKOUT_URL;
    script.async = true;

    const finish = (error?: Error) => {
      clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
      if (error) {
        script.remove();
        reject(error);
      } else {
        resolve();
      }
    };
    const timeout = setTimeout(() => finish(new Error("Razorpay connection timed out")), LOAD_TIMEOUT_MS);
    script.onload = () => finish(typeof window.Razorpay === "function" ? undefined : new Error("Razorpay checkout did not initialize"));
    script.onerror = () => finish(new Error("Razorpay checkout could not be reached"));
    document.head.appendChild(script);
  });
}

/** Share concurrent loads, retry once, and allow a fresh attempt after failure. */
export function loadRazorpay(): Promise<void> {
  if (typeof window.Razorpay === "function") return Promise.resolve();
  if (pendingLoad) return pendingLoad;
  pendingLoad = (async () => {
    try {
      await loadAttempt();
    } catch {
      if (typeof window.Razorpay === "function") return;
      try {
        await loadAttempt();
      } catch {
        throw new Error("Unable to connect to Razorpay. Please check your internet connection, allow checkout.razorpay.com in any ad blocker, and try Pay Now again.");
      }
    }
  })().finally(() => { pendingLoad = undefined; });
  return pendingLoad;
}