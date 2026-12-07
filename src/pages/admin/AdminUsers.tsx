import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Search,
  Users,
  Shield,
  Hotel,
  User,
  MoreHorizontal,
  UserX,
  UserCheck,
  Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { selectUserRole, type AppRole } from '@/lib/userRole';
import { manageUser, userActionBlockReason } from '@/lib/userManagement';

const roleLabels: Record<AppRole, string> = {
  admin: 'Admin',
  property_owner: 'Property Owner',
  guest: 'Guest',
};

type PendingAction =
  | { type: 'set_role'; user: UserProfile; role: AppRole }
  | { type: 'set_active'; user: UserProfile; active: boolean }
  | { type: 'delete'; user: UserProfile };

interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  is_active: boolean;
  ownedProperties: number;
  role?: string;
}

export default function AdminUsers() {
  const { isAdmin, user: currentUser } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
    }
  }, [isAdmin]);

  const fetchUsers = async () => {
    try {
      // Fetch profiles
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, avatar_url, created_at, is_active')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch roles for each user
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      const { data: owned, error: ownedError } = await supabase
        .from('properties')
        .select('owner_id');

      if (ownedError) throw ownedError;

      const usersWithRoles = profiles?.map(profile => ({
        ...profile,
        ownedProperties: (owned ?? []).filter(p => p.owner_id === profile.id).length,
        role: selectUserRole((roles ?? []).filter(r => r.user_id === profile.id).map(r => r.role)) ?? 'guest'
      })) || [];

      setUsers(usersWithRoles);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: 'Error',
        description: 'Failed to load users',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const confirmPending = async () => {
    if (!pending) return;
    setSaving(true);
    try {
      if (pending.type === 'set_role') {
        await manageUser({ action: 'set_role', userId: pending.user.id, role: pending.role });
        toast({ title: 'Role updated', description: `${pending.user.email} is now ${roleLabels[pending.role]}.` });
      } else if (pending.type === 'set_active') {
        await manageUser({ action: 'set_active', userId: pending.user.id, active: pending.active });
        toast({
          title: pending.active ? 'User activated' : 'User deactivated',
          description: pending.active
            ? `${pending.user.email} can sign in again.`
            : `${pending.user.email} can no longer sign in.`,
        });
      } else {
        await manageUser({ action: 'delete', userId: pending.user.id });
        toast({ title: 'User deleted', description: `${pending.user.email} has been removed.` });
      }
      setPending(null);
      await fetchUsers();
    } catch (error) {
      toast({
        title: 'Could not save',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const pendingCopy = () => {
    if (!pending) return { title: '', description: '', confirm: '' };
    const who = pending.user.full_name || pending.user.email;
    if (pending.type === 'set_role') {
      return {
        title: `Change role to ${roleLabels[pending.role]}?`,
        description:
          pending.role === 'admin'
            ? `${who} will get full access to the admin panel, including users, bookings and all properties.`
            : `${who} will have ${roleLabels[pending.role]} access from their next visit.`,
        confirm: 'Change role',
      };
    }
    if (pending.type === 'set_active') {
      return pending.active
        ? { title: 'Activate this user?', description: `${who} will be able to sign in again.`, confirm: 'Activate' }
        : {
            title: 'Deactivate this user?',
            description: `${who} will not be able to sign in until you activate the account again. Their bookings and properties are kept.`,
            confirm: 'Deactivate',
          };
    }
    return {
      title: 'Delete this user permanently?',
      description: `${who}'s account and profile will be removed and cannot be restored. Bookings they made are kept for your records.`,
      confirm: 'Delete user',
    };
  };

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return (
          <Badge className="bg-purple-500/10 text-purple-600">
            <Shield className="w-3 h-3 mr-1" />
            Admin
          </Badge>
        );
      case 'property_owner':
        return (
          <Badge className="bg-primary/10 text-primary">
            <Hotel className="w-3 h-3 mr-1" />
            Property Owner
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            <User className="w-3 h-3 mr-1" />
            Guest
          </Badge>
        );
    }
  };

  const getInitials = (name: string | null, email: string) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    return email.slice(0, 2).toUpperCase();
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card>
          <CardContent className="pt-6 text-center">
            <Shield className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-serif font-medium">Admin Access Required</h2>
            <p className="text-muted-foreground mt-2">
              Only administrators can view user management.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="heading-section text-foreground">Users</h1>
        <p className="text-muted-foreground mt-1">
          Manage platform users and their roles
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-serif font-semibold text-foreground">
                  {users.length}
                </div>
                <p className="text-sm text-muted-foreground">Total Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <div className="text-2xl font-serif font-semibold text-foreground">
                  {users.filter(u => u.role === 'admin').length}
                </div>
                <p className="text-sm text-muted-foreground">Admins</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Hotel className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-serif font-semibold text-foreground">
                  {users.filter(u => u.role === 'property_owner').length}
                </div>
                <p className="text-sm text-muted-foreground">Property Owners</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <User className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <div className="text-2xl font-serif font-semibold text-foreground">
                  {users.filter(u => u.role === 'guest' || !u.role).length}
                </div>
                <p className="text-sm text-muted-foreground">Guests</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search users by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    Loading users...
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No users found
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => {
                  const isSelf = user.id === currentUser?.id;
                  const deleteBlock = userActionBlockReason({ action: 'delete', isSelf, ownedProperties: user.ownedProperties });
                  return (
                  <TableRow key={user.id} className={user.is_active ? undefined : 'opacity-60'}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={user.avatar_url || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {getInitials(user.full_name, user.email)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-foreground">
                          {user.full_name || 'No name'}
                          {isSelf && <span className="ml-2 text-xs text-muted-foreground">(You)</span>}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.email}
                    </TableCell>
                    <TableCell>
                      {isSelf ? (
                        getRoleBadge(user.role || 'guest')
                      ) : (
                        <Select
                          value={user.role || 'guest'}
                          onValueChange={(role) => setPending({ type: 'set_role', user, role: role as AppRole })}
                        >
                          <SelectTrigger className="w-[170px]" aria-label={`Role for ${user.email}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="guest">Guest</SelectItem>
                            <SelectItem value="property_owner">Property Owner</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell>
                      {user.is_active ? (
                        <Badge className="bg-green-500/10 text-green-700">Active</Badge>
                      ) : (
                        <Badge variant="destructive">Deactivated</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(user.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      {!isSelf && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label={`Actions for ${user.email}`}>
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => setPending({ type: 'set_active', user, active: !user.is_active })}
                            >
                              {user.is_active ? (
                                <><UserX className="w-4 h-4 mr-2" />Deactivate</>
                              ) : (
                                <><UserCheck className="w-4 h-4 mr-2" />Activate</>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => {
                                if (deleteBlock) {
                                  toast({ title: 'Cannot delete this user', description: deleteBlock, variant: 'destructive' });
                                } else {
                                  setPending({ type: 'delete', user });
                                }
                              }}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AlertDialog open={!!pending} onOpenChange={(open) => { if (!open && !saving) setPending(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pendingCopy().title}</AlertDialogTitle>
            <AlertDialogDescription>{pendingCopy().description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={saving}
              className={pending?.type === 'delete' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : undefined}
              onClick={(event) => {
                event.preventDefault();
                confirmPending();
              }}
            >
              {saving ? 'Saving...' : pendingCopy().confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
