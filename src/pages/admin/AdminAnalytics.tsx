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
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown,
  Hotel,
  Calendar,
  Users,
  IndianRupee
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

const COLORS = ['hsl(16, 65%, 55%)', 'hsl(160, 35%, 25%)', 'hsl(42, 75%, 55%)', 'hsl(40, 25%, 92%)'];

export default function AdminAnalytics() {
  const { user, isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalBookings: 0,
    avgBookingValue: 0,
    occupancyRate: 0,
    revenueChange: 12.5,
    bookingsChange: 8.3
  });
  const [monthlyRevenue, setMonthlyRevenue] = useState<any[]>([]);
  const [bookingsByProperty, setBookingsByProperty] = useState<any[]>([]);
  const [bookingsByStatus, setBookingsByStatus] = useState<any[]>([]);

  useEffect(() => {
    fetchAnalytics();
  }, [user, isAdmin]);

  const fetchAnalytics = async () => {
    if (!user) return;

    try {
      // Fetch bookings data
      const { data: bookings } = await supabase
        .from('bookings')
        .select(`
          id,
          total_amount,
          status,
          created_at,
          check_in,
          check_out,
          properties(name)
        `);

      if (bookings) {
        // Calculate totals
        const confirmedBookings = bookings.filter(b => 
          b.status === 'confirmed' || b.status === 'completed'
        );
        const totalRevenue = confirmedBookings.reduce((sum, b) => sum + b.total_amount, 0);
        const avgBookingValue = confirmedBookings.length > 0 
          ? totalRevenue / confirmedBookings.length 
          : 0;

        setStats({
          totalRevenue,
          totalBookings: bookings.length,
          avgBookingValue,
          occupancyRate: 68, // Placeholder - would need room availability data
          revenueChange: 12.5,
          bookingsChange: 8.3
        });

        // Monthly revenue data
        const monthlyData: { [key: string]: number } = {};
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        months.forEach(m => monthlyData[m] = 0);
        
        confirmedBookings.forEach(booking => {
          const month = new Date(booking.created_at).getMonth();
          monthlyData[months[month]] += booking.total_amount;
        });

        setMonthlyRevenue(months.map(month => ({
          month,
          revenue: monthlyData[month]
        })));

        // Bookings by property
        const propertyData: { [key: string]: number } = {};
        bookings.forEach(booking => {
          const propName = (booking.properties as any)?.name || 'Unknown';
          propertyData[propName] = (propertyData[propName] || 0) + 1;
        });
        
        setBookingsByProperty(
          Object.entries(propertyData)
            .map(([name, value]) => ({ name, value }))
            .slice(0, 5)
        );

        // Bookings by status
        const statusData: { [key: string]: number } = {};
        bookings.forEach(booking => {
          statusData[booking.status] = (statusData[booking.status] || 0) + 1;
        });
        
        setBookingsByStatus(
          Object.entries(statusData).map(([name, value]) => ({ 
            name: name.charAt(0).toUpperCase() + name.slice(1), 
            value 
          }))
        );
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
      change: stats.revenueChange,
      icon: IndianRupee,
      positive: true
    },
    {
      title: 'Total Bookings',
      value: stats.totalBookings,
      change: stats.bookingsChange,
      icon: Calendar,
      positive: true
    },
    {
      title: 'Avg Booking Value',
      value: `₹${Math.round(stats.avgBookingValue).toLocaleString()}`,
      change: 5.2,
      icon: TrendingUp,
      positive: true
    },
    {
      title: 'Occupancy Rate',
      value: `${stats.occupancyRate}%`,
      change: -2.1,
      icon: Hotel,
      positive: false
    }
  ];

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
              <div className="flex items-center mt-2 text-xs">
                {stat.positive ? (
                  <TrendingUp className="w-3 h-3 text-green-600 mr-1" />
                ) : (
                  <TrendingDown className="w-3 h-3 text-red-500 mr-1" />
                )}
                <span className={stat.positive ? 'text-green-600' : 'text-red-500'}>
                  {stat.positive ? '+' : ''}{stat.change}% vs last month
                </span>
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
            <CardDescription>Revenue trends over the year</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyRevenue}>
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
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={bookingsByStatus}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {bookingsByStatus.map((entry, index) => (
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
              <div className="flex justify-center gap-4 mt-4">
                {bookingsByStatus.map((entry, index) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="text-sm text-muted-foreground">
                      {entry.name}: {entry.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bookings by Property */}
      <Card>
        <CardHeader>
          <CardTitle className="font-serif">Bookings by Property</CardTitle>
          <CardDescription>Top performing properties</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bookingsByProperty} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={150} className="text-xs" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <Bar dataKey="value" fill="hsl(160, 35%, 25%)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
