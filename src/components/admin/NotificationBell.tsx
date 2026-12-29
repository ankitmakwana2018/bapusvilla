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
import { DashboardNotification, STAFF_BOOKING_NOTIFICATION, isPropertyReviewNotification, notificationDestination, notificationTable, notificationTitle } from '@/lib/dashboardNotifications';

const day = (value: string) => format(new Date(`${value}T00:00:00`), 'MMM d, yyyy');

/** Booking alerts for owners/admins, plus property-review alerts for admins. */
export function NotificationBell() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const key = ['notifications', user?.id, isAdmin];

  const { data } = useQuery({
    queryKey: key,
    enabled: !!user,
    refetchInterval: 60_000,
    queryFn: async () => {
      const [list, unread, reviewUnread] = await Promise.all([
        // Details come from a function that shows each person only their own alerts.
        supabase.rpc('my_dashboard_notifications')
          .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(20),
        // Guest alerts about the person's own stays live in the site header bell, not here.
        supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user!.id).eq('type', STAFF_BOOKING_NOTIFICATION).is('read_at', null),
        isAdmin ? supabase.from('property_review_notifications').select('id', { count: 'exact', head: true }).eq('user_id', user!.id).is('read_at', null) : Promise.resolve({ count: 0, error: null }),
      ]);
      if (list.error) throw list.error;
      if (unread.error) throw unread.error;
      if (reviewUnread.error) throw reviewUnread.error;
      return { items: (list.data ?? []) as DashboardNotification[], unread: (unread.count ?? 0) + (reviewUnread.count ?? 0) };
    },
  });

  const markRead = useMutation({
    mutationFn: async (item?: DashboardNotification) => {
      const tables = item ? [notificationTable(item)] : isAdmin ? ['notifications', 'property_review_notifications'] as const : ['notifications'] as const;
      const results = await Promise.all(tables.map(table => {
        let query = supabase.from(table).update({ read_at: new Date().toISOString() }).eq('user_id', user!.id).is('read_at', null);
        if (item) query = query.eq('id', item.id);
        else if (table === 'notifications') query = query.eq('type', STAFF_BOOKING_NOTIFICATION);
        return query;
      }));
      for (const result of results) if (result.error) throw result.error;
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
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-1rem))] p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <p className="font-medium">Notifications</p>
          {unread > 0 && (
            <Button variant="ghost" size="sm" disabled={markRead.isPending} onClick={() => markRead.mutate(undefined)}>Mark all as read</Button>
          )}
        </div>
        <div className="max-h-[70vh] overflow-y-auto">
          {items.length === 0 ? (
            <p className="px-4 py-8 text-sm text-center text-muted-foreground">No notifications yet. {isAdmin ? 'Booking requests and properties returning to review' : 'New booking requests'} will appear here.</p>
          ) : items.map(item => (
            <button
              key={item.id}
              type="button"
              className={cn('w-full text-left px-4 py-3 border-b last:border-b-0 hover:bg-muted/60 transition-colors', !item.read_at && 'bg-secondary/40')}
              onClick={() => { if (!item.read_at) markRead.mutate(item); navigate(notificationDestination(item)); }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{notificationTitle(item)}</p>
                <Badge variant={item.status === 'cancelled' ? 'destructive' : item.status === 'pending' ? 'secondary' : 'default'}>{isPropertyReviewNotification(item) && item.status === 'pending' ? 'Pending Review' : item.status}</Badge>
              </div>
              <p className="text-sm mt-1">{item.property_name}{!isPropertyReviewNotification(item) && ` · ${item.guest_name}`}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {isPropertyReviewNotification(item) ? 'Review the property before approving it again.' : `#${item.booking_id.slice(0, 8).toUpperCase()} · ${day(item.check_in)} to ${day(item.check_out)}`}
              </p>
              <p className="text-xs text-muted-foreground">{format(new Date(item.created_at), 'MMM d, h:mm a')}</p>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
