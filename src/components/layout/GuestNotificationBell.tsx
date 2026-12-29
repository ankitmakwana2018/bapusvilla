import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { supabase } from '@/integrations/supabase/client';
import { useAuthOptional } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { DashboardNotification, STAFF_BOOKING_NOTIFICATION, notificationDestination, notificationTitle } from '@/lib/dashboardNotifications';

const day = (value: string) => format(new Date(`${value}T00:00:00`), 'MMM d, yyyy');

/** Updates on the signed-in person's own bookings: confirmed, cancelled, completed, paid, refunded. */
export function GuestNotificationBell({ className }: { className?: string }) {
  const { user } = useAuthOptional();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const key = ['guest-notifications', user?.id];

  const { data } = useQuery({
    queryKey: key,
    enabled: !!user,
    refetchInterval: 60_000,
    queryFn: async () => {
      const [list, unread] = await Promise.all([
        // Staff booking-request alerts stay in the dashboard bell.
        supabase.rpc('my_notifications').neq('type', STAFF_BOOKING_NOTIFICATION)
          .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(20),
        supabase.from('notifications').select('id', { count: 'exact', head: true })
          .eq('user_id', user!.id).neq('type', STAFF_BOOKING_NOTIFICATION).is('read_at', null),
      ]);
      if (list.error) throw list.error;
      if (unread.error) throw unread.error;
      return { items: (list.data ?? []) as DashboardNotification[], unread: unread.count ?? 0 };
    },
  });

  const markRead = useMutation({
    mutationFn: async (item?: DashboardNotification) => {
      let query = supabase.from('notifications').update({ read_at: new Date().toISOString() })
        .eq('user_id', user!.id).neq('type', STAFF_BOOKING_NOTIFICATION).is('read_at', null);
      if (item) query = query.eq('id', item.id);
      const { error } = await query;
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  if (!user) return null;
  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className={cn('relative shrink-0', className)} aria-label={`Booking updates, ${unread} unread`}>
          <Bell className="w-5 h-5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-destructive text-destructive-foreground text-xs font-medium flex items-center justify-center">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-1rem))] p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <p className="font-medium">Booking updates</p>
          {unread > 0 && (
            <Button variant="ghost" size="sm" disabled={markRead.isPending} onClick={() => markRead.mutate(undefined)}>Mark all as read</Button>
          )}
        </div>
        <div className="max-h-[70vh] overflow-y-auto">
          {items.length === 0 ? (
            <p className="px-4 py-8 text-sm text-center text-muted-foreground">No updates yet. Changes to your bookings, payments and refunds will appear here.</p>
          ) : items.map(item => (
            <button
              key={item.id}
              type="button"
              className={cn('w-full text-left px-4 py-3 border-b last:border-b-0 hover:bg-muted/60 transition-colors', !item.read_at && 'bg-secondary/40')}
              onClick={() => { if (!item.read_at) markRead.mutate(item); navigate(notificationDestination(item)); }}
            >
              <p className="text-sm font-medium">{notificationTitle(item)}</p>
              <p className="text-sm mt-1">{item.property_name}</p>
              {item.booking_id && item.check_in && item.check_out && (
                <p className="text-xs text-muted-foreground mt-1">#{item.booking_id.slice(0, 8).toUpperCase()} · {day(item.check_in)} to {day(item.check_out)}</p>
              )}
              <p className="text-xs text-muted-foreground">{format(new Date(item.created_at), 'MMM d, h:mm a')}</p>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
