import { supabase } from '@/integrations/supabase/client';
import { isAdminRole, type AppRole } from '@/lib/userRole';

export type UserAction = 'set_role' | 'set_active' | 'delete';

interface BlockInput {
  action: UserAction;
  isSelf: boolean;
  ownedProperties: number;
  callerIsSuperAdmin?: boolean;
  targetRole?: string | null;
  newRole?: string | null;
}

/**
 * Why an admin action is not allowed, or null when it is.
 * The backend enforces the same rules; this keeps the screen honest.
 */
export function userActionBlockReason({ action, isSelf, ownedProperties, callerIsSuperAdmin = false, targetRole, newRole }: BlockInput): string | null {
  if (isSelf) return 'You cannot change your own role, status, or delete your own account.';
  if (!callerIsSuperAdmin && (isAdminRole(targetRole) || isAdminRole(newRole))) {
    return 'Only a Super Admin can create or change Admin and Super Admin accounts.';
  }
  if (action === 'delete' && ownedProperties > 0) {
    return 'This user owns properties. Delete those properties first, or deactivate the user instead.';
  }
  return null;
}

type ManageUserRequest =
  | { action: 'set_role'; userId: string; role: AppRole }
  | { action: 'set_active'; userId: string; active: boolean }
  | { action: 'delete'; userId: string };

export async function manageUser(request: ManageUserRequest): Promise<void> {
  const { data, error } = await supabase.functions.invoke('admin-manage-user', { body: request });
  if (error) {
    let message = 'Something went wrong. Please try again.';
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error) message = body.error;
    } catch {
      // keep the generic message
    }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
}
