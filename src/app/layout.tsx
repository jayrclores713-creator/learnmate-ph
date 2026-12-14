import type { Metadata } from 'next';
import './globals.css';
import './theme.css';
export const metadata: Metadata = { title: 'LearnMate PH | Learn, Practice, Improve', description: 'A colorful elementary practice reviewer for learners and teachers.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
