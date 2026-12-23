import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface NotificationRow {
  id: string;
  read_at: string | null;
  created_at: string;
  bookings: { id: string; guest_name: string; check_in: string; check_out: string; status: string; properties: { name: string } | null } | null;
}

const day = (value: string) => format(new Date(`${value}T00:00:00`), 'MMM d, yyyy');

/** Bell for owners and admins: new booking requests with an unread count. */
export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const key = ['notifications', user?.id];

  const { data } = useQuery({
    queryKey: key,
    enabled: !!user,
    refetchInterval: 60_000,
    queryFn: async () => {
      const [list, unread] = await Promise.all([
        supabase.from('notifications')
          .select('id, read_at, created_at, bookings!inner(id, guest_name, check_in, check_out, status, properties!inner(name))')
          .eq('user_id', user!.id)
          .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(20),
        supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user!.id).is('read_at', null),
      ]);
      if (list.error) throw list.error;
      if (unread.error) throw unread.error;
      return { items: (list.data ?? []) as unknown as NotificationRow[], unread: unread.count ?? 0 };
    },
  });

  const markRead = useMutation({
    mutationFn: async (id?: string) => {
      let query = supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', user!.id).is('read_at', null);
      if (id) query = query.eq('id', id);
      const { error } = await query;
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`}>
          <Bell className="w-5 h-5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-destructive text-destructive-foreground text-xs font-medium flex items-center justify-center">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <p className="font-medium">Notifications</p>
          {unread > 0 && (
            <Button variant="ghost" size="sm" disabled={markRead.isPending} onClick={() => markRead.mutate(undefined)}>Mark all as read</Button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {items.length === 0 ? (
            <p className="px-4 py-8 text-sm text-center text-muted-foreground">No notifications yet. New booking requests will appear here.</p>
          ) : items.map(item => item.bookings && (
            <button
              key={item.id}
              type="button"
              className={cn('w-full text-left px-4 py-3 border-b last:border-b-0 hover:bg-muted/60 transition-colors', !item.read_at && 'bg-secondary/40')}
              onClick={() => { if (!item.read_at) markRead.mutate(item.id); navigate('/admin/bookings'); }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">New booking request</p>
                <Badge variant={item.bookings.status === 'cancelled' ? 'destructive' : item.bookings.status === 'pending' ? 'secondary' : 'default'}>{item.bookings.status}</Badge>
              </div>
              <p className="text-sm mt-1">{item.bookings.properties?.name} · {item.bookings.guest_name}</p>
              <p className="text-xs text-muted-foreground mt-1">
                #{item.bookings.id.slice(0, 8).toUpperCase()} · {day(item.bookings.check_in)} to {day(item.bookings.check_out)}
              </p>
              <p className="text-xs text-muted-foreground">{format(new Date(item.created_at), 'MMM d, h:mm a')}</p>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
