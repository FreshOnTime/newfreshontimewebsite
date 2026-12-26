import { AccountPage } from '@/components/account/AccountPage';
import OwnerRequests from '@/components/requests/OwnerRequests';

export const metadata = { title: 'Requests' };

export default function RequestsPage() {
  return <AccountPage title="Requests" description="Orders, bookings and questions from your customers, in one place.">
    <OwnerRequests />
  </AccountPage>;
}
