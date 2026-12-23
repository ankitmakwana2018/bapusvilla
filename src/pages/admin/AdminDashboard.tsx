import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Hotel, 
  Calendar, 
  Users, 
  TrendingUp, 
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Eye
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { DailyBookingSummary } from '@/components/admin/DailyBookingSummary';

interface DashboardStats {
  totalProperties: number;
  totalBookings: number;
  pendingBookings: number;
  totalRevenue: number;
}

interface RecentBooking {
  id: string;
  guest_name: string;
  property_name: string;
  check_in: string;
  status: string;
  total_amount: number;
}

export default function AdminDashboard() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalProperties: 0,
    totalBookings: 0,
    pendingBookings: 0,
    totalRevenue: 0
  });
  const [recentBookings, setRecentBookings] = useState<RecentBooking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) return;

      try {
        // Fetch properties count
        let propertiesQuery = supabase.from('properties').select('id', { count: 'exact' });
        if (!isAdmin) {
          propertiesQuery = propertiesQuery.eq('owner_id', user.id);
        }
        const { count: propertiesCount } = await propertiesQuery;

        // Fetch bookings with property info
        // Owners read only their own properties' bookings and base amounts.
        const { data: bookingRows } = isAdmin
          ? await supabase.from('bookings').select('id, guest_name, check_in, status, total_amount, owner_amount, properties!inner(name)').order('created_at', { ascending: false })
          : await supabase.rpc('owner_bookings').order('created_at', { ascending: false });
        const bookings = (bookingRows || []) as any[];

        const totalBookings = bookings?.length || 0;
        const pendingBookings = bookings?.filter(b => b.status === 'pending').length || 0;
        const totalRevenue = bookings
          ?.filter(b => b.status === 'confirmed' || b.status === 'completed')
          .reduce((sum, b) => sum + Number(isAdmin ? b.total_amount : b.owner_amount), 0) || 0;

        setStats({
          totalProperties: propertiesCount || 0,
          totalBookings,
          pendingBookings,
          totalRevenue
        });

        // Set recent bookings
        const recent = (bookings || []).slice(0, 5).map(b => ({
          id: b.id,
          guest_name: b.guest_name,
          property_name: b.properties?.name || b.property_name || 'Unknown',
          check_in: b.check_in,
          status: b.status,
          total_amount: Number(isAdmin ? b.total_amount : b.owner_amount)
        }));
        setRecentBookings(recent);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user, isAdmin]);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      pending: 'secondary',
      confirmed: 'default',
      completed: 'outline',
      cancelled: 'destructive'
    };
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>;
  };

  const statCards = [
    {
      title: 'Total Properties',
      value: stats.totalProperties,
      icon: Hotel,
      trend: '+2 this month',
      trendUp: true,
      color: 'text-primary'
    },
    {
      title: 'Total Bookings',
      value: stats.totalBookings,
      icon: Calendar,
      trend: stats.totalBookings > 0 ? 'Active' : 'No bookings yet',
      trendUp: stats.totalBookings > 0,
      color: 'text-accent'
    },
    {
      title: 'Pending Bookings',
      value: stats.pendingBookings,
      icon: Users,
      trend: stats.pendingBookings > 0 ? 'Needs attention' : 'All clear',
      trendUp: stats.pendingBookings === 0,
      color: 'text-orange-500'
    },
    {
      title: 'Total Revenue',
      value: `₹${stats.totalRevenue.toLocaleString()}`,
      icon: TrendingUp,
      trend: stats.totalRevenue > 0 ? 'Confirmed bookings' : 'No revenue yet',
      trendUp: stats.totalRevenue > 0,
      color: 'text-green-600'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="heading-section text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back! Here's an overview of your properties.
          </p>
        </div>
        <Button asChild>
          <Link to="/admin/properties/new">
            <Plus className="w-4 h-4 mr-2" />
            Add Property
          </Link>
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Card key={index} className="hover-lift">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-serif font-semibold text-foreground">
                {stat.value}
              </div>
              <div className="flex items-center mt-2 text-xs">
                {stat.trendUp ? (
                  <ArrowUpRight className="w-3 h-3 text-green-600 mr-1" />
                ) : (
                  <ArrowDownRight className="w-3 h-3 text-orange-500 mr-1" />
                )}
                <span className={stat.trendUp ? 'text-green-600' : 'text-orange-500'}>
                  {stat.trend}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {isAdmin && <DailyBookingSummary />}

      {/* Recent Bookings */}
      <Card>
        <CardHeader className="flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="font-serif">Recent Bookings</CardTitle>
            <CardDescription>Latest booking requests across properties</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/bookings">
              View All
              <Eye className="w-4 h-4 ml-2" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentBookings.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No bookings yet. They will appear here once guests start booking.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentBookings.map(booking => (
                <div key={booking.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium text-foreground">{booking.guest_name}</p>
                    <p className="text-sm text-muted-foreground">{booking.property_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(booking.check_in), 'MMM d, yyyy')}
                    </p>
                    <p className="font-medium text-foreground">₹{booking.total_amount.toLocaleString()}</p>
                  </div>
                  <div>
                    {getStatusBadge(booking.status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover-lift cursor-pointer">
          <CardContent className="pt-6">
            <Link to="/admin/properties" className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Hotel className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Manage Properties</h3>
                <p className="text-sm text-muted-foreground">View and edit listings</p>
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover-lift cursor-pointer">
          <CardContent className="pt-6">
            <Link to="/admin/calendar" className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Availability Calendar</h3>
                <p className="text-sm text-muted-foreground">Update room availability</p>
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover-lift cursor-pointer">
          <CardContent className="pt-6">
            <Link to="/admin/analytics" className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">View Analytics</h3>
                <p className="text-sm text-muted-foreground">Revenue & occupancy stats</p>
              </div>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
