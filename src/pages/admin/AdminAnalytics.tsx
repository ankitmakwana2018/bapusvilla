import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  Hotel,
  Calendar,
  IndianRupee,
  BarChart3
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, parseISO, startOfMonth, subMonths } from 'date-fns';

const COLORS = ['hsl(16, 65%, 55%)', 'hsl(160, 35%, 25%)', 'hsl(42, 75%, 55%)', 'hsl(0, 0%, 70%)'];

interface MonthlyData {
  month: string;
  revenue: number;
}

interface StatusData {
  name: string;
  value: number;
}

export default function AdminAnalytics() {
  const { user, isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [propertyCount, setPropertyCount] = useState(0);
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [statusData, setStatusData] = useState<StatusData[]>([]);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalBookings: 0,
    avgBookingValue: 0,
    occupancyRate: 0
  });

  useEffect(() => {
    fetchAnalytics();
  }, [user, isAdmin]);

  const fetchAnalytics = async () => {
    if (!user) return;

    try {
      // Fetch properties count
      let propertiesQuery = supabase.from('properties').select('id', { count: 'exact' });
      if (!isAdmin) {
        propertiesQuery = propertiesQuery.eq('owner_id', user.id);
      }
      const { count } = await propertiesQuery;
      setPropertyCount(count || 0);

      // Fetch bookings for analytics
      let bookingsQuery = supabase
        .from('bookings')
        .select(`
          id,
          total_amount,
          owner_amount,
          status,
          created_at,
          properties!inner(owner_id)
        `);

      if (!isAdmin) {
        bookingsQuery = bookingsQuery.eq('properties.owner_id', user.id);
      }

      const { data: bookings } = await bookingsQuery;

      if (bookings && bookings.length > 0) {
        // Calculate stats
        const confirmedBookings = bookings.filter(b => b.status === 'confirmed' || b.status === 'completed');
        const totalRevenue = confirmedBookings.reduce((sum, b) => sum + Number(isAdmin ? b.total_amount : b.owner_amount), 0);
        const avgBookingValue = totalRevenue / (confirmedBookings.length || 1);

        setStats({
          totalRevenue,
          totalBookings: bookings.length,
          avgBookingValue: Math.round(avgBookingValue),
          occupancyRate: 0 // Would need room data to calculate
        });

        // Calculate monthly revenue (last 12 months)
        const monthlyRevenue: Record<string, number> = {};
        for (let i = 11; i >= 0; i--) {
          const monthDate = subMonths(new Date(), i);
          const monthKey = format(monthDate, 'MMM');
          monthlyRevenue[monthKey] = 0;
        }

        confirmedBookings.forEach(booking => {
          const bookingDate = parseISO(booking.created_at);
          const monthKey = format(bookingDate, 'MMM');
          if (monthlyRevenue.hasOwnProperty(monthKey)) {
            monthlyRevenue[monthKey] += Number(isAdmin ? booking.total_amount : booking.owner_amount);
          }
        });

        setMonthlyData(
          Object.entries(monthlyRevenue).map(([month, revenue]) => ({ month, revenue }))
        );

        // Calculate status distribution
        const statusCounts = {
          pending: bookings.filter(b => b.status === 'pending').length,
          confirmed: bookings.filter(b => b.status === 'confirmed').length,
          completed: bookings.filter(b => b.status === 'completed').length,
          cancelled: bookings.filter(b => b.status === 'cancelled').length
        };

        setStatusData([
          { name: 'Pending', value: statusCounts.pending },
          { name: 'Confirmed', value: statusCounts.confirmed },
          { name: 'Completed', value: statusCounts.completed },
          { name: 'Cancelled', value: statusCounts.cancelled }
        ]);
      } else {
        // Set empty data
        const emptyMonthly: MonthlyData[] = [];
        for (let i = 11; i >= 0; i--) {
          const monthDate = subMonths(new Date(), i);
          emptyMonthly.push({ month: format(monthDate, 'MMM'), revenue: 0 });
        }
        setMonthlyData(emptyMonthly);
        setStatusData([
          { name: 'Pending', value: 0 },
          { name: 'Confirmed', value: 0 },
          { name: 'Completed', value: 0 },
          { name: 'Cancelled', value: 0 }
        ]);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Revenue',
      value: `₹${stats.totalRevenue.toLocaleString()}`,
      icon: IndianRupee,
    },
    {
      title: 'Total Bookings',
      value: stats.totalBookings,
      icon: Calendar,
    },
    {
      title: 'Avg Booking Value',
      value: `₹${stats.avgBookingValue.toLocaleString()}`,
      icon: TrendingUp,
    },
    {
      title: 'Properties',
      value: propertyCount,
      icon: Hotel,
    }
  ];

  const hasBookingData = statusData.some(s => s.value > 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="heading-section text-foreground">Analytics</h1>
        <p className="text-muted-foreground mt-1">
          Track performance metrics and insights
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Card key={index} className="hover-lift">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="w-5 h-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-serif font-semibold text-foreground">
                {stat.value}
              </div>
              <div className="flex items-center mt-2 text-xs text-muted-foreground">
                <BarChart3 className="w-3 h-3 mr-1" />
                <span>{loading ? 'Loading...' : 'Current stats'}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif">Monthly Revenue</CardTitle>
            <CardDescription>Revenue trends over the past 12 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Revenue']}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="revenue" fill="hsl(16, 65%, 55%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Bookings by Status */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif">Booking Status</CardTitle>
            <CardDescription>Distribution of booking statuses</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {hasBookingData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, value }) => value > 0 ? `${name}: ${value}` : ''}
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center">
                  <Calendar className="w-16 h-16 text-muted-foreground opacity-50 mb-4" />
                  <p className="text-muted-foreground text-center">
                    Booking data will appear here once you start receiving reservations.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Property Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="font-serif">Property Overview</CardTitle>
          <CardDescription>Summary of your properties</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="text-4xl font-serif font-bold text-primary mb-2">
              {propertyCount}
            </div>
            <p className="text-muted-foreground">
              {propertyCount === 1 ? 'Property' : 'Properties'} Listed
            </p>
            <p className="text-sm text-muted-foreground mt-4">
              {propertyCount === 0 
                ? 'Add properties to start receiving bookings and see analytics.'
                : 'View detailed property performance in the Properties section.'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
