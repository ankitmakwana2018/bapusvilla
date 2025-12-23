import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Instagram, Facebook, Twitter } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-accent text-accent-foreground">
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="space-y-4">
            <h3 className="font-serif text-3xl font-semibold">Bapu's Villa</h3>
            <p className="text-accent-foreground/80 leading-relaxed">
              Experience luxury living in the heart of Goa. Your perfect escape awaits
              with breathtaking views and world-class amenities.
            </p>
            <div className="flex items-center gap-4 pt-4">
              <a
                href="#"
                className="p-2 rounded-full bg-accent-foreground/10 hover:bg-accent-foreground/20 transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="#"
                className="p-2 rounded-full bg-accent-foreground/10 hover:bg-accent-foreground/20 transition-colors"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="#"
                className="p-2 rounded-full bg-accent-foreground/10 hover:bg-accent-foreground/20 transition-colors"
              >
                <Twitter className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="font-serif text-xl font-medium">Quick Links</h4>
            <nav className="flex flex-col gap-3">
              {[
                { label: 'Home', href: '/' },
                { label: 'Our Rooms', href: '/rooms' },
                { label: 'Gallery', href: '/gallery' },
                { label: 'About Us', href: '/about' },
                { label: 'Contact', href: '/contact' },
              ].map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="text-accent-foreground/80 hover:text-accent-foreground transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Services */}
          <div className="space-y-4">
            <h4 className="font-serif text-xl font-medium">Our Services</h4>
            <ul className="flex flex-col gap-3 text-accent-foreground/80">
              <li>Private Pool Villas</li>
              <li>Airport Transfers</li>
              <li>Spa & Wellness</li>
              <li>Gourmet Dining</li>
              <li>Adventure Tours</li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h4 className="font-serif text-xl font-medium">Contact Us</h4>
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 mt-1 flex-shrink-0" />
                <span className="text-accent-foreground/80">
                  123 Beach Road, Vagator,<br />
                  North Goa, India 403509
                </span>
              </div>
              <a
                href="tel:+919876543210"
                className="flex items-center gap-3 text-accent-foreground/80 hover:text-accent-foreground transition-colors"
              >
                <Phone className="w-5 h-5 flex-shrink-0" />
                +91 98765 43210
              </a>
              <a
                href="mailto:hello@bapusvilla.com"
                className="flex items-center gap-3 text-accent-foreground/80 hover:text-accent-foreground transition-colors"
              >
                <Mail className="w-5 h-5 flex-shrink-0" />
                hello@bapusvilla.com
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-16 pt-8 border-t border-accent-foreground/20 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-accent-foreground/60 text-sm">
            © {new Date().getFullYear()} Bapu's Villa. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-sm text-accent-foreground/60">
            <Link to="/privacy" className="hover:text-accent-foreground transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-accent-foreground transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
