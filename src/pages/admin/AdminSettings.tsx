import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { 
  Settings, 
  Bell, 
  Mail, 
  Shield,
  Palette,
  Globe,
  Save
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function AdminSettings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    emailNotifications: true,
    bookingAlerts: true,
    marketingEmails: false,
    smsNotifications: false,
    autoApproveBookings: false,
    requirePaymentUpfront: true,
    siteName: "BapusVilla",
    supportEmail: 'support@bapusvilla.com',
    currency: 'INR',
    timezone: 'Asia/Kolkata'
  });

  const handleSave = () => {
    // In a real app, this would save to the database
    toast({
      title: 'Settings saved',
      description: 'Your preferences have been updated successfully.'
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="heading-section text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage your account and platform preferences
        </p>
      </div>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            <CardTitle className="font-serif">Notifications</CardTitle>
          </div>
          <CardDescription>
            Configure how you receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="emailNotifications" className="font-medium">
                Email Notifications
              </Label>
              <p className="text-sm text-muted-foreground">
                Receive important updates via email
              </p>
            </div>
            <Switch
              id="emailNotifications"
              checked={settings.emailNotifications}
              onCheckedChange={(checked) => 
                setSettings({ ...settings, emailNotifications: checked })
              }
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="bookingAlerts" className="font-medium">
                Booking Alerts
              </Label>
              <p className="text-sm text-muted-foreground">
                Get notified for new bookings and cancellations
              </p>
            </div>
            <Switch
              id="bookingAlerts"
              checked={settings.bookingAlerts}
              onCheckedChange={(checked) => 
                setSettings({ ...settings, bookingAlerts: checked })
              }
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="smsNotifications" className="font-medium">
                SMS Notifications
              </Label>
              <p className="text-sm text-muted-foreground">
                Receive urgent alerts via SMS
              </p>
            </div>
            <Switch
              id="smsNotifications"
              checked={settings.smsNotifications}
              onCheckedChange={(checked) => 
                setSettings({ ...settings, smsNotifications: checked })
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Booking Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <CardTitle className="font-serif">Booking Preferences</CardTitle>
          </div>
          <CardDescription>
            Configure booking and payment settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="autoApprove" className="font-medium">
                Auto-Approve Bookings
              </Label>
              <p className="text-sm text-muted-foreground">
                Automatically confirm booking requests
              </p>
            </div>
            <Switch
              id="autoApprove"
              checked={settings.autoApproveBookings}
              onCheckedChange={(checked) => 
                setSettings({ ...settings, autoApproveBookings: checked })
              }
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="paymentUpfront" className="font-medium">
                Require Payment Upfront
              </Label>
              <p className="text-sm text-muted-foreground">
                Guests must pay when booking
              </p>
            </div>
            <Switch
              id="paymentUpfront"
              checked={settings.requirePaymentUpfront}
              onCheckedChange={(checked) => 
                setSettings({ ...settings, requirePaymentUpfront: checked })
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* General Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary" />
            <CardTitle className="font-serif">General Settings</CardTitle>
          </div>
          <CardDescription>
            Platform-wide configuration
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="siteName">Site Name</Label>
              <Input
                id="siteName"
                value={settings.siteName}
                onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supportEmail">Support Email</Label>
              <Input
                id="supportEmail"
                type="email"
                value={settings.supportEmail}
                onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Input
                  id="currency"
                  value={settings.currency}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Input
                  id="timezone"
                  value={settings.timezone}
                  onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} className="gap-2">
          <Save className="w-4 h-4" />
          Save Changes
        </Button>
      </div>
    </div>
  );
}
