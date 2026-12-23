import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Instagram, Facebook, Twitter } from 'lucide-react';
import logo from '@/assets/logo.png';

export const Footer = () => {
  return (
    <footer className="bg-accent text-accent-foreground">
      <div className="container mx-auto px-4 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="inline-block">
              <img src={logo} alt="BapusVilla" className="h-28 w-auto" />
            </Link>
            <p className="text-accent-foreground/80 leading-relaxed">
              India's premier booking platform. Discover handpicked hotels, villas, 
              and unique stays across 50+ destinations.
            </p>
            <div className="flex items-center gap-4 pt-4">
              <a
                href="https://www.instagram.com/bapusvilla/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="BapusVilla on Instagram"
                className="p-2 rounded-full bg-accent-foreground/10 hover:bg-accent-foreground/20 transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="https://www.facebook.com/bapusvilla/about/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="BapusVilla on Facebook"
                className="p-2 rounded-full bg-accent-foreground/10 hover:bg-accent-foreground/20 transition-colors"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="p-2 rounded-full bg-accent-foreground/10 hover:bg-accent-foreground/20 transition-colors">
                <Twitter className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="font-serif text-xl font-medium">Explore</h4>
            <nav className="flex flex-col gap-3">
              {[
                { label: 'All Properties', href: '/properties' },
                { label: 'Hotels', href: '/properties?type=hotel' },
                { label: 'Villas', href: '/properties?type=villa' },
                { label: 'Resorts', href: '/properties?type=resort' },
              ].map((link) => (
                <Link key={link.href} to={link.href} className="text-accent-foreground/80 hover:text-accent-foreground transition-colors">
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Company */}
          <div className="space-y-4">
            <h4 className="font-serif text-xl font-medium">Company</h4>
            <nav className="flex flex-col gap-3">
              {[
                { label: 'About Us', href: '/about' },
                { label: 'Contact', href: '/contact' },
                { label: 'List Property', href: '/list-property' },
                { label: 'Partner Login', href: '/partner' },
              ].map((link) => (
                <Link key={link.href} to={link.href} className="text-accent-foreground/80 hover:text-accent-foreground transition-colors">
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h4 className="font-serif text-xl font-medium">Contact Us</h4>
            <div className="flex flex-col gap-4">
              <a href="tel:+918411031865" className="flex items-center gap-3 text-accent-foreground/80 hover:text-accent-foreground transition-colors">
                <Phone className="w-5 h-5 flex-shrink-0" />
                84110 31865
              </a>
              <a href="tel:+918160599191" className="flex items-center gap-3 text-accent-foreground/80 hover:text-accent-foreground transition-colors">
                <Phone className="w-5 h-5 flex-shrink-0" />
                81605 99191
              </a>
              <a href="mailto:info@bapusvilla.com" className="flex items-center gap-3 text-accent-foreground/80 hover:text-accent-foreground transition-colors">
                <Mail className="w-5 h-5 flex-shrink-0" />
                info@bapusvilla.com
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-16 pt-8 border-t border-accent-foreground/20 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-accent-foreground/60 text-sm text-center md:text-left">
            © {new Date().getFullYear()} BapusVilla. All rights reserved.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 sm:gap-6 text-sm text-accent-foreground/60 text-center">
            <Link to="/privacy" className="hover:text-accent-foreground transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-accent-foreground transition-colors">Terms & Conditions</Link>
            <Link to="/cancellation-refund" className="hover:text-accent-foreground transition-colors">Cancellation & Refund</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};