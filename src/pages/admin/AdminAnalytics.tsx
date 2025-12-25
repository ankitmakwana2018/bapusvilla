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
  TrendingDown,
  Hotel,
  Calendar,
  IndianRupee,
  BarChart3
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

const COLORS = ['hsl(16, 65%, 55%)', 'hsl(160, 35%, 25%)', 'hsl(42, 75%, 55%)', 'hsl(40, 25%, 92%)'];

// Placeholder data for charts
const monthlyData = [
  { month: 'Jan', revenue: 0 },
  { month: 'Feb', revenue: 0 },
  { month: 'Mar', revenue: 0 },
  { month: 'Apr', revenue: 0 },
  { month: 'May', revenue: 0 },
  { month: 'Jun', revenue: 0 },
  { month: 'Jul', revenue: 0 },
  { month: 'Aug', revenue: 0 },
  { month: 'Sep', revenue: 0 },
  { month: 'Oct', revenue: 0 },
  { month: 'Nov', revenue: 0 },
  { month: 'Dec', revenue: 0 },
];

const statusData = [
  { name: 'Pending', value: 0 },
  { name: 'Confirmed', value: 0 },
  { name: 'Completed', value: 0 },
  { name: 'Cancelled', value: 0 },
];

export default function AdminAnalytics() {
  const { user, isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [propertyCount, setPropertyCount] = useState(0);

  useEffect(() => {
    fetchAnalytics();
  }, [user, isAdmin]);

  const fetchAnalytics = async () => {
    if (!user) return;

    try {
      let query = supabase.from('properties').select('id', { count: 'exact' });
      if (!isAdmin) {
        query = query.eq('owner_id', user.id);
      }
      const { count } = await query;
      setPropertyCount(count || 0);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Revenue',
      value: '₹0',
      change: 0,
      icon: IndianRupee,
      positive: true
    },
    {
      title: 'Total Bookings',
      value: 0,
      change: 0,
      icon: Calendar,
      positive: true
    },
    {
      title: 'Avg Booking Value',
      value: '₹0',
      change: 0,
      icon: TrendingUp,
      positive: true
    },
    {
      title: 'Occupancy Rate',
      value: '0%',
      change: 0,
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
              <div className="flex items-center mt-2 text-xs text-muted-foreground">
                <BarChart3 className="w-3 h-3 mr-1" />
                <span>Data available after bookings</span>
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
            <div className="h-[300px] flex flex-col items-center justify-center">
              <Calendar className="w-16 h-16 text-muted-foreground opacity-50 mb-4" />
              <p className="text-muted-foreground text-center">
                Booking data will appear here once you start receiving reservations.
              </p>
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
              Add more properties to see detailed analytics and comparisons.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}