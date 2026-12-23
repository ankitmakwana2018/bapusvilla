import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name must be under 100 characters'),
  phone: z.string().trim().max(20, 'Phone number is too long')
    .regex(/^(\+?[0-9][0-9\s-]{6,18})?$/, 'Enter a valid phone number'),
  email: z.string().trim().email('Enter a valid email address').max(255, 'Email must be under 255 characters'),
});

const passwordSchema = z.object({
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(72, 'New password must be under 72 characters'),
  confirmPassword: z.string(),
}).refine(v => v.newPassword === v.confirmPassword, { message: 'New passwords do not match', path: ['confirmPassword'] });

type Errors = Record<string, string>;
const fieldErrors = (error: z.ZodError): Errors =>
  Object.fromEntries(error.issues.map(issue => [String(issue.path[0]), issue.message]));

export default function Account() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ fullName: '', phone: '', email: '' });
  const [profileErrors, setProfileErrors] = useState<Errors>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', newPassword: '', confirmPassword: '' });
  const [passwordErrors, setPasswordErrors] = useState<Errors>({});
  const [savingPassword, setSavingPassword] = useState(false);

  const { data: profile, isLoading, isError } = useQuery({
    queryKey: ['account-profile', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('full_name, phone, email').eq('id', user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!user || profile === undefined) return;
    setForm({
      fullName: profile?.full_name ?? user.user_metadata?.full_name ?? '',
      phone: profile?.phone ?? '',
      email: user.email ?? profile?.email ?? '',
    });
  }, [profile, user?.id]);

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen bg-background"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }
  if (!user) return <Navigate to="/auth" replace />;

  // Accounts created with Google have no password yet, so there is no current password to check.
  const hasPassword = (user.app_metadata?.providers as string[] | undefined)?.includes('email') ?? user.app_metadata?.provider === 'email';

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = profileSchema.safeParse(form);
    if (!parsed.success) { setProfileErrors(fieldErrors(parsed.error)); return; }
    setProfileErrors({});
    setSavingProfile(true);
    try {
      const { fullName, phone, email } = parsed.data;
      const { error } = await supabase.from('profiles').update({ full_name: fullName, phone: phone || null }).eq('id', user.id);
      if (error) throw error;
      const { error: metaError } = await supabase.auth.updateUser({ data: { full_name: fullName } });
      if (metaError) throw metaError;
      queryClient.invalidateQueries({ queryKey: ['account-profile', user.id] });

      if (email.toLowerCase() !== (user.email ?? '').toLowerCase()) {
        const { error: emailError } = await supabase.auth.updateUser({ email }, { emailRedirectTo: `${window.location.origin}/account` });
        if (emailError) {
          toast.error(`Name and phone saved, but the email could not be changed: ${emailError.message}`);
          return;
        }
        toast.success(`Profile saved. We sent a confirmation link to ${email}; your email changes once you open it.`);
        setForm(f => ({ ...f, email: user.email ?? '' }));
      } else {
        toast.success('Profile updated');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save your profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = passwordSchema.safeParse(passwords);
    const errors: Errors = parsed.success ? {} : fieldErrors(parsed.error);
    if (hasPassword && !passwords.current) errors.current = 'Enter your current password';
    if (Object.keys(errors).length) { setPasswordErrors(errors); return; }
    setPasswordErrors({});
    setSavingPassword(true);
    try {
      if (hasPassword) {
        const { error } = await supabase.auth.signInWithPassword({ email: user.email!, password: passwords.current });
        if (error) { setPasswordErrors({ current: 'Current password is incorrect' }); return; }
      }
      const { error } = await supabase.auth.updateUser({ password: passwords.newPassword });
      if (error) throw error;
      setPasswords({ current: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update your password');
    } finally {
      setSavingPassword(false);
    }
  };

  const field = (id: string, label: string, input: React.ReactNode, error?: string, hint?: string) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {input}
      {error ? <p className="text-sm text-destructive">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <div className="text-center py-12">
              <span className="text-label text-primary mb-4 block">Your Account</span>
              <h1 className="heading-section text-foreground mb-4">Account Settings</h1>
              <p className="text-muted-foreground">Update your profile details and password</p>
            </div>

            <div className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle>Edit Profile</CardTitle>
                  <CardDescription>Your name, phone number and email address</CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                  ) : isError ? (
                    <p className="text-sm text-destructive">We could not load your profile. Please refresh the page.</p>
                  ) : (
                    <form onSubmit={saveProfile} className="space-y-4" noValidate>
                      {field('account-name', 'Full name',
                        <Input id="account-name" value={form.fullName} maxLength={100} autoComplete="name"
                          onChange={e => setForm({ ...form, fullName: e.target.value })} />, profileErrors.fullName)}
                      {field('account-phone', 'Phone number',
                        <Input id="account-phone" type="tel" value={form.phone} maxLength={20} autoComplete="tel"
                          onChange={e => setForm({ ...form, phone: e.target.value })} />, profileErrors.phone)}
                      {field('account-email', 'Email address',
                        <Input id="account-email" type="email" value={form.email} maxLength={255} autoComplete="email"
                          onChange={e => setForm({ ...form, email: e.target.value })} />, profileErrors.email,
                        'Changing your email sends a confirmation link; the new address is used once you confirm it.')}
                      <Button type="submit" disabled={savingProfile}>{savingProfile ? 'Saving...' : 'Save Changes'}</Button>
                    </form>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Change Password</CardTitle>
                  <CardDescription>
                    {hasPassword ? 'Enter your current password, then choose a new one' : 'Set a password to also sign in with your email'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={savePassword} className="space-y-4" noValidate>
                    {hasPassword && field('account-current-password', 'Current password',
                      <Input id="account-current-password" type="password" value={passwords.current} autoComplete="current-password"
                        onChange={e => setPasswords({ ...passwords, current: e.target.value })} />, passwordErrors.current)}
                    {field('account-new-password', 'New password',
                      <Input id="account-new-password" type="password" value={passwords.newPassword} autoComplete="new-password"
                        onChange={e => setPasswords({ ...passwords, newPassword: e.target.value })} />, passwordErrors.newPassword, 'At least 8 characters')}
                    {field('account-confirm-password', 'Confirm new password',
                      <Input id="account-confirm-password" type="password" value={passwords.confirmPassword} autoComplete="new-password"
                        onChange={e => setPasswords({ ...passwords, confirmPassword: e.target.value })} />, passwordErrors.confirmPassword)}
                    <Button type="submit" disabled={savingPassword}>{savingPassword ? 'Updating...' : 'Update Password'}</Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
