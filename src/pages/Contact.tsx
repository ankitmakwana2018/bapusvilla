import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { contactSchema } from '../../supabase/functions/submit-contact/schema';

const mapLink = 'https://www.google.com/maps?gs_lcrp=EgRlZGdlKgYIABBFGDsyBggAEEUYOzIGCAEQRRg8MgkIAhAAGA0YgAQyCggDEAAYogQYiQUyBwgEEAAY7wUyBwgFEAAY7wUyBggGEEUYPDIGCAcQRRg80gEIMzYxNmowajeoAgGwAgE&um=1&ie=UTF-8&fb=1&gl=in&sa=X&geocode=KX1M7v9y6787MbFX6PAq1ffp&daddr=next+to+Mahindra+Showroom,+opp.+paper+boat,+Sangolda,+Goa+403511';

const Contact = () => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
    website: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const parsed = contactSchema.safeParse(formData);
    if (!parsed.success) {
      toast({ title: 'Please check your message', description: parsed.error.issues[0].message, variant: 'destructive' });
      return;
    }
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('submit-contact', { body: parsed.data });
      if (error || !data?.saved) throw new Error('Your message was not saved. Please try again or contact us by phone or email.');
      toast({
        title: data.emailed ? 'Message Sent!' : 'Message Saved',
        description: data.emailed ? 'Your message has been sent to the BapusVilla team. Thank you for reaching out.' : 'Your message is saved for our team, but the email notification could not be sent.',
      });
      setFormData({ name: '', email: '', phone: '', subject: '', message: '', website: '' });
    } catch (error) {
      toast({ title: 'Unable to send message', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24">
        {/* Page Header */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4 text-center">
            <span className="text-label text-primary mb-4 block">Get In Touch</span>
            <h1 className="heading-section text-foreground mb-6">
              Contact Us
            </h1>
            <p className="text-body max-w-2xl mx-auto">
              Have a question or ready to book your dream villa? Our team is here to help
              make your Goa getaway unforgettable.
            </p>
          </div>
        </section>

        {/* Contact Content */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              {/* Contact Info */}
              <div className="space-y-8">
                <div>
                  <h2 className="heading-card text-foreground mb-6">
                    We'd Love to Hear From You
                  </h2>
                  <p className="text-body mb-8">
                    Whether you're planning a romantic escape, a family vacation, or a 
                    special celebration, we're here to create the perfect experience.
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium text-foreground mb-1">Location</h3>
                      <p className="text-muted-foreground">
                        Next to Mahindra Showroom, opposite Paper Boat,<br />
                        Sangolda, Goa 403511
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Phone className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium text-foreground mb-1">Phone</h3>
                      <p className="text-muted-foreground">
                        <a href="tel:+918411031865" className="hover:text-primary transition-colors">
                          84110 31865
                        </a>
                        <span>, </span>
                        <a href="tel:+918160599191" className="hover:text-primary transition-colors">81605 99191</a>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Mail className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium text-foreground mb-1">Email</h3>
                      <p className="text-muted-foreground">
                        <a href="mailto:info@bapusvilla.com" className="hover:text-primary transition-colors">
                          info@bapusvilla.com
                        </a>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium text-foreground mb-1">Reception Hours</h3>
                      <p className="text-muted-foreground">
                        24/7 — We're always here for you
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl overflow-hidden h-64 bg-secondary/50">
                    <iframe
                      title="BapusVilla location map"
                      src="https://www.google.com/maps?q=next%20to%20Mahindra%20Showroom%2C%20opp.%20paper%20boat%2C%20Sangolda%2C%20Goa%20403511&output=embed"
                      className="w-full h-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      allowFullScreen
                    />
                  </div>
                  <a href={mapLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-primary underline underline-offset-4">
                    <MapPin className="h-4 w-4" /> Open in Google Maps
                  </a>
                </div>
              </div>

              {/* Contact Form */}
              <div className="bg-card rounded-2xl p-4 sm:p-8 shadow-soft">
                <h3 className="heading-card text-foreground mb-6">Send a Message</h3>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="contact-website">Leave this field empty</label>
                    <input id="contact-website" name="website" value={formData.website} onChange={handleChange} tabIndex={-1} autoComplete="off" maxLength={200} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="contact-name" className="text-label text-muted-foreground mb-2 block">
                        Your Name *
                      </label>
                      <input
                        type="text"
                        id="contact-name"
                        name="name"
                        maxLength={100}
                        value={formData.name}
                        onChange={handleChange}
                        required
                        className="w-full h-12 px-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="text-label text-muted-foreground mb-2 block">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        id="contact-email"
                        name="email"
                        maxLength={255}
                        value={formData.email}
                        onChange={handleChange}
                        required
                        className="w-full h-12 px-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                        placeholder="john@example.com"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="contact-phone" className="text-label text-muted-foreground mb-2 block">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        id="contact-phone"
                        name="phone"
                        maxLength={30}
                        value={formData.phone}
                        onChange={handleChange}
                        className="w-full h-12 px-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                        placeholder="+91 98765 43210"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-subject" className="text-label text-muted-foreground mb-2 block">
                        Subject *
                      </label>
                      <select
                        id="contact-subject"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        required
                        className="w-full h-12 px-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                      >
                        <option value="">Select a topic</option>
                        <option value="booking">Booking Inquiry</option>
                        <option value="general">General Question</option>
                        <option value="feedback">Feedback</option>
                        <option value="partnership">Partnership</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="text-label text-muted-foreground mb-2 block">
                      Your Message *
                    </label>
                    <textarea
                      id="contact-message"
                        name="message"
                        maxLength={3000}
                      value={formData.message}
                      onChange={handleChange}
                      required
                      rows={5}
                      className="w-full px-4 py-3 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none resize-none"
                      placeholder="Tell us about your ideal vacation..."
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="default"
                    size="lg"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      'Sending...'
                    ) : (
                      <>
                        Send Message
                        <Send className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Contact;
