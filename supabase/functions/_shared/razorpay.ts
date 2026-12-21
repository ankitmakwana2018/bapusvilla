// Minimal Razorpay REST helper for server code. Throws "[status] description" on failure.
export async function razorpay(path: string, init: { method?: string; body?: unknown } = {}) {
  const keyId = Deno.env.get('RAZORPAY_KEY_ID');
  const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
  if (!keyId || !keySecret) throw new Error('Razorpay credentials not configured');
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: init.method ?? 'GET',
    headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`, 'Content-Type': 'application/json' },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`[${response.status}] ${data?.error?.description ?? 'Razorpay request failed'}`);
  }
  return data;
}
