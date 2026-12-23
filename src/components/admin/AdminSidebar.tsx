import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Hotel, 
  Calendar, 
  FileText, 
  BarChart3,
  ClipboardList,
  Users,
  Settings,
  UserCog,
  Mail,
  LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { href: '/admin/properties', icon: Hotel, label: 'Properties' },
  { href: '/admin/bookings', icon: FileText, label: 'Bookings' },
  { href: '/admin/calendar', icon: Calendar, label: 'Availability' },
  { href: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/admin/reports', icon: ClipboardList, label: 'Reports' },
  { href: '/admin/users', icon: Users, label: 'Users' },
  { href: '/admin/contact-messages', icon: Mail, label: 'Contact Messages' },
  { href: '/admin/settings', icon: Settings, label: 'Settings' },
  { href: '/account', icon: UserCog, label: 'Account Settings' },
];

interface AdminSidebarProps {
  onNavigate?: () => void;
}

export function AdminSidebar({ onNavigate }: AdminSidebarProps) {
  const location = useLocation();
  const { signOut, user } = useAuth();

  const isActive = (href: string, exact?: boolean) => {
    if (exact) {
      return location.pathname === href;
    }
    return location.pathname.startsWith(href);
  };

  return (
    <div className="flex h-full w-full flex-col bg-card">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <Link to="/admin" onClick={onNavigate} className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Hotel className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="font-serif text-xl font-semibold text-foreground">
            Admin Panel
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {navItems.map(({ href, icon: Icon, label, exact }) => (
          <Link key={href} to={href} onClick={onNavigate}>
            <Button
              variant={isActive(href, exact) ? 'secondary' : 'ghost'}
              className={cn(
                "w-full justify-start gap-3 font-sans",
                isActive(href, exact) && "bg-secondary text-secondary-foreground"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Button>
          </Link>
        ))}
      </nav>

      {/* User info and logout */}
      <div className="p-4 border-t border-border space-y-3">
        <div className="px-3 py-2">
          <p className="text-sm font-medium text-foreground truncate">
            {user?.user_metadata?.full_name || 'Admin User'}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {user?.email}
          </p>
        </div>
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={() => { onNavigate?.(); signOut(); }}
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}
