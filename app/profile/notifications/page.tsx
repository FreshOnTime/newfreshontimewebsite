import { AccountPage } from '@/components/account/AccountPage';
import { DiscoveryAlertPreferences } from '@/components/discovery/DiscoveryAlertPreferences';
import { NotificationCenter } from '@/components/NotificationCenter';
export default function NotificationsPage() {
  return <AccountPage title="Notifications" description="FreshPick updates and announcements, with read status saved to your account."><DiscoveryAlertPreferences /><NotificationCenter /></AccountPage>;
}
