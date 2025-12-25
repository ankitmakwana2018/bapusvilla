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

interface DashboardStats {
  totalProperties: number;
  totalBookings: number;
  pendingBookings: number;
  totalRevenue: number;
}

export default function AdminDashboard() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalProperties: 0,
    totalBookings: 0,
    pendingBookings: 0,
    totalRevenue: 0
  });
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

        // For now, set placeholder stats since bookings table doesn't exist yet
        setStats({
          totalProperties: propertiesCount || 0,
          totalBookings: 0,
          pendingBookings: 0,
          totalRevenue: 0
        });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user, isAdmin]);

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
      trend: 'Coming soon',
      trendUp: true,
      color: 'text-accent'
    },
    {
      title: 'Pending Bookings',
      value: stats.pendingBookings,
      icon: Users,
      trend: 'Coming soon',
      trendUp: false,
      color: 'text-orange-500'
    },
    {
      title: 'Total Revenue',
      value: `₹${stats.totalRevenue.toLocaleString()}`,
      icon: TrendingUp,
      trend: 'Coming soon',
      trendUp: true,
      color: 'text-green-600'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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

      {/* Recent Bookings Placeholder */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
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
          <div className="text-center py-8 text-muted-foreground">
            <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No bookings yet. They will appear here once guests start booking.</p>
            <p className="text-sm mt-2">Booking functionality coming soon!</p>
          </div>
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