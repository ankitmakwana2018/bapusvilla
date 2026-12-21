// deno-lint-ignore-file no-explicit-any
import { createClient } from 'npm:@supabase/supabase-js@2';

export function serviceClient() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Returns the signed-in caller's id, or null when the request carries no valid session. */
export async function callerId(admin: any, req: Request): Promise<string | null> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error || !data?.user ? null : data.user.id;
}

/** How the caller relates to a booking: admin, the guest who made it, the property's owner, or none. */
export async function bookingAccess(admin: any, userId: string, booking: any): Promise<'admin' | 'guest' | 'owner' | null> {
  const { data: profile } = await admin.from('profiles').select('is_active').eq('id', userId).maybeSingle();
  if (profile && profile.is_active === false) return null;
  const { data: roles } = await admin.from('user_roles').select('role').eq('user_id', userId);
  if ((roles ?? []).some((r: any) => r.role === 'admin')) return 'admin';
  if (booking.user_id && booking.user_id === userId) return 'guest';
  const { data: property } = await admin.from('properties').select('owner_id').eq('id', booking.property_id).maybeSingle();
  return property?.owner_id === userId ? 'owner' : null;
}
