import { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { AdminSidebar } from './AdminSidebar';
import { Loader2, Menu } from 'lucide-react';
import { NotificationBell } from './NotificationBell';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';

export function AdminLayout() {
  const { user, loading, isAdmin, isPropertyOwner } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Allow both admin and property owners to access admin panel
  if (!user || (!isAdmin && !isPropertyOwner)) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="min-h-screen bg-background lg:flex">
      <aside className="hidden lg:block sticky top-0 h-screen w-64 shrink-0 border-r border-border">
        <AdminSidebar />
      </aside>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-[min(20rem,88vw)] p-0">
          <SheetTitle className="sr-only">Admin navigation</SheetTitle>
          <AdminSidebar onNavigate={() => setMobileMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" aria-label="Open admin menu" onClick={() => setMobileMenuOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <span className="font-serif text-lg font-semibold">Admin Panel</span>
          </div>
          <NotificationBell />
        </div>

        <main className="min-w-0">
          <div className="hidden lg:flex justify-end px-6 xl:px-8 py-3 border-b border-border">
            <NotificationBell />
          </div>
          <div className="p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
