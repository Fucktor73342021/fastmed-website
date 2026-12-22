import { redirect } from 'next/navigation';

export default function DashboardHomeRedirectPage() {
  redirect('/doctor');
}
