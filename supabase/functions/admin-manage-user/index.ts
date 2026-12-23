import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('set_role'),
    userId: z.string().uuid(),
    role: z.enum(['super_admin', 'admin', 'property_owner', 'guest']),
  }),
  z.object({ action: z.literal('set_active'), userId: z.string().uuid(), active: z.boolean() }),
  z.object({ action: z.literal('delete'), userId: z.string().uuid() }),
]);

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );

    // Who is calling? Only an active admin may continue.
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!token) return json(401, { error: 'Please sign in again.' });
    const { data: caller, error: callerError } = await admin.auth.getUser(token);
    if (callerError || !caller?.user) return json(401, { error: 'Please sign in again.' });
    const callerId = caller.user.id;

    const [{ data: callerRoles }, { data: callerProfile }] = await Promise.all([
      admin.from('user_roles').select('role').eq('user_id', callerId),
      admin.from('profiles').select('is_active').eq('id', callerId).maybeSingle(),
    ]);
    const isAdminRole = (role: string) => role === 'admin' || role === 'super_admin';
    const callerIsSuperAdmin = (callerRoles ?? []).some((r) => r.role === 'super_admin');
    if (!(callerRoles ?? []).some((r) => isAdminRole(r.role)) || callerProfile?.is_active === false) {
      return json(403, { error: 'Only administrators can manage users.' });
    }

    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json(400, { error: 'Invalid request', details: parsed.error.flatten() });
    const input = parsed.data;

    if (input.userId === callerId) {
      return json(400, { error: 'You cannot change your own role, status, or delete your own account.' });
    }

    const { data: target } = await admin.from('profiles').select('id').eq('id', input.userId).maybeSingle();
    if (!target) return json(404, { error: 'User not found.' });

    // Admin and Super Admin accounts are created and changed only by a Super Admin.
    const { data: targetRoles, error: targetRolesError } = await admin.from('user_roles').select('role').eq('user_id', input.userId);
    if (targetRolesError) throw targetRolesError;
    const touchesAdmin = (targetRoles ?? []).some((r) => isAdminRole(r.role))
      || (input.action === 'set_role' && isAdminRole(input.role));
    if (touchesAdmin && !callerIsSuperAdmin) {
      return json(403, { error: 'Only a Super Admin can create or change Admin and Super Admin accounts.' });
    }

    if (input.action === 'set_role') {
      const { error } = await admin.rpc('admin_set_user_role', {
        _target_user_id: input.userId,
        _role: input.role,
      });
      if (error) throw error;
      return json(200, { ok: true });
    }

    if (input.action === 'set_active') {
      // Blocks (or restores) sign-in for the account.
      const { error: banError } = await admin.auth.admin.updateUserById(input.userId, {
        ban_duration: input.active ? 'none' : '876000h',
      });
      if (banError) throw banError;
      const { error } = await admin.from('profiles').update({ is_active: input.active }).eq('id', input.userId);
      if (error) throw error;
      return json(200, { ok: true });
    }

    // delete
    const { count, error: countError } = await admin
      .from('properties')
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', input.userId);
    if (countError) throw countError;
    if ((count ?? 0) > 0) {
      return json(409, {
        error: `This user owns ${count} propert${count === 1 ? 'y' : 'ies'}. Delete those properties first, or deactivate the user instead.`,
      });
    }
    const { error: deleteError } = await admin.auth.admin.deleteUser(input.userId);
    if (deleteError) throw deleteError;
    return json(200, { ok: true });
  } catch (error) {
    console.error('admin-manage-user failed:', error instanceof Error ? error.message : error);
    return json(500, { error: 'Something went wrong. Please try again.' });
  }
});
