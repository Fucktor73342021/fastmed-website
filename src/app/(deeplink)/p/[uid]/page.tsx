import { redirect } from 'next/navigation';

export default function NonDoctorDeepLinkRedirect() {
  redirect('/doctors');
}
