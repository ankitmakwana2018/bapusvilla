import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, User, Heart, LayoutDashboard, CalendarCheck, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuthOptional } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import logo from '@/assets/logo.png';
import { GuestNotificationBell } from './GuestNotificationBell';

const navItems = [
  { label: 'Properties', href: '/properties' },
  { label: 'Destinations', href: '/destinations' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, isPropertyOwner, signOut } = useAuthOptional();

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out successfully');
    navigate('/');
    setIsMobileMenuOpen(false);
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const showDashboard = user && (isAdmin || isPropertyOwner);
  const isLoggedIn = !!user;

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-500',
        isScrolled
          ? 'bg-background/95 backdrop-blur-md shadow-soft py-2 sm:py-3'
          : 'bg-transparent py-4 sm:py-6'
      )}
    >
      <div className="container mx-auto px-4 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-3">
          <img src={logo} alt="BapusVilla" className="h-14 sm:h-16 md:h-20 w-auto shrink-0" />
          <div className="flex flex-col">
            <span className={cn(
              "font-playfair text-xl sm:text-2xl md:text-3xl font-bold tracking-wide transition-colors duration-300",
              isScrolled ? "text-foreground" : "text-black"
            )}>
              Bapus<span className={cn(
                "transition-colors duration-300",
                isScrolled ? "text-primary" : "text-primary"
              )}>Villa</span>
            </span>
            <span className={cn(
              "text-[10px] md:text-xs tracking-[0.3em] uppercase font-light transition-colors duration-300",
              isScrolled ? "text-muted-foreground" : "text-black/70"
            )}>
              Luxury Stays
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-8">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'text-sm font-medium tracking-wide transition-all duration-300 hover:opacity-70 relative',
                isScrolled ? 'text-foreground' : 'text-black',
                location.pathname === item.href && 'after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-primary'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* CTA Buttons */}
        <div className="hidden lg:flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              'rounded-full',
              isScrolled ? 'text-foreground hover:bg-muted' : 'text-primary-foreground hover:bg-primary-foreground/10'
            )}
          >
            <Heart className="w-5 h-5" />
          </Button>
          
          {isLoggedIn && (
            <GuestNotificationBell
              className={cn(
                'rounded-full',
                isScrolled ? 'text-foreground hover:bg-muted' : 'text-primary-foreground hover:bg-primary-foreground/10'
              )}
            />
          )}

          {isLoggedIn && !showDashboard && (
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                isScrolled ? 'text-foreground hover:bg-muted' : 'text-primary-foreground hover:bg-primary-foreground/10'
              )}
              asChild
            >
              <Link to="/my-bookings">
                <CalendarCheck className="w-4 h-4 mr-2" />
                My Bookings
              </Link>
            </Button>
          )}

          {isLoggedIn && (
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                isScrolled ? 'text-foreground hover:bg-muted' : 'text-primary-foreground hover:bg-primary-foreground/10'
              )}
              asChild
            >
              <Link to="/account">
                <User className="w-4 h-4 mr-2" />
                Account
              </Link>
            </Button>
          )}

          {showDashboard ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  isScrolled ? 'text-foreground hover:bg-muted' : 'text-primary-foreground hover:bg-primary-foreground/10'
                )}
                asChild
              >
                <Link to="/my-bookings">
                  <CalendarCheck className="w-4 h-4 mr-2" />
                  My Bookings
                </Link>
              </Button>
              <Button
                variant={isScrolled ? 'outline' : 'hero'}
                size="lg"
                asChild
              >
                <Link to="/admin">
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Dashboard
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  'rounded-full',
                  isScrolled ? 'text-foreground hover:bg-muted' : 'text-primary-foreground hover:bg-primary-foreground/10'
                )}
                onClick={handleSignOut}
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </>
          ) : (
            <>
              {!isLoggedIn ? (
                <Button
                  variant={isScrolled ? 'default' : 'hero'}
                  size="lg"
                  asChild
                >
                  <Link to="/auth">Sign In</Link>
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    'rounded-full',
                    isScrolled ? 'text-foreground hover:bg-muted' : 'text-primary-foreground hover:bg-primary-foreground/10'
                  )}
                  onClick={handleSignOut}
                >
                  <LogOut className="w-5 h-5" />
                </Button>
              )}
            </>
          )}
        </div>

        <div className="flex lg:hidden items-center gap-2">
        {isLoggedIn && (
          <GuestNotificationBell className="h-11 w-11 rounded-lg text-foreground bg-background/90 hover:bg-muted" />
        )}
        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className={cn(
            // Always dark on a light chip, so the menu stays visible on light pages and over photos.
            'h-11 w-11 shrink-0 rounded-lg transition-colors text-foreground bg-background/90 hover:bg-muted inline-flex items-center justify-center'
          )}
          aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
        >
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        className={cn(
          'lg:hidden absolute top-full left-0 right-0 bg-background shadow-elevated transition-all duration-300',
          isMobileMenuOpen ? 'max-h-[calc(100dvh-5rem)] overflow-y-auto opacity-100' : 'max-h-0 overflow-hidden opacity-0 pointer-events-none'
        )}
      >
        <nav className="container mx-auto px-4 py-6 flex flex-col gap-4">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className={cn(
                'text-lg font-medium py-2 transition-colors hover:text-primary',
                location.pathname === item.href ? 'text-primary' : 'text-foreground'
              )}
            >
              {item.label}
            </Link>
          ))}
          
          {isLoggedIn && (
            <Link
              to="/my-bookings"
              onClick={() => setIsMobileMenuOpen(false)}
              className={cn(
                'text-lg font-medium py-2 transition-colors hover:text-primary flex items-center gap-2',
                location.pathname === '/my-bookings' ? 'text-primary' : 'text-foreground'
              )}
            >
              <CalendarCheck className="w-5 h-5" />
              My Bookings
            </Link>
          )}

          {isLoggedIn && (
            <Link
              to="/account"
              onClick={() => setIsMobileMenuOpen(false)}
              className={cn(
                'text-lg font-medium py-2 transition-colors hover:text-primary flex items-center gap-2',
                location.pathname === '/account' ? 'text-primary' : 'text-foreground'
              )}
            >
              <User className="w-5 h-5" />
              Account Settings
            </Link>
          )}

          <div className="pt-4 border-t border-border flex flex-col gap-3">
            {showDashboard ? (
              <>
                <Button variant="default" size="lg" className="w-full" asChild>
                  <Link to="/admin" onClick={() => setIsMobileMenuOpen(false)}>
                    <LayoutDashboard className="w-4 h-4 mr-2" />
                    Dashboard
                  </Link>
                </Button>
                <Button variant="outline" size="lg" className="w-full" onClick={handleSignOut}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
              </>
            ) : (
              <div className="flex flex-col gap-3">
                {!isLoggedIn ? (
                  <Button variant="default" size="lg" className="w-full" asChild>
                    <Link to="/auth" onClick={() => setIsMobileMenuOpen(false)}>
                      Sign In
                    </Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="lg" className="w-full" onClick={handleSignOut}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                )}
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};
