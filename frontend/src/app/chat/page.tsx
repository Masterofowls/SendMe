import { redirect } from 'next/navigation';

export default function ChatIndexPage() {
  // Will redirect to first server once we have real data.
  // For now redirect to the app home.
  redirect('/');
}
