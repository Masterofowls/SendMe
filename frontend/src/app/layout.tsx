import type { Metadata } from 'next';
import { JetBrains_Mono, Manrope, Syne, Geist } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import { TooltipProvider } from '@/components/ui/tooltip';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin'],
});

const syne = Syne({
  variable: '--font-syne',
  subsets: ['latin'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'SendMe',
  description: 'Realtime chat — servers, channels, and direct messages.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang='en'
      className={cn(
        'h-full antialiased',
        manrope.variable,
        syne.variable,
        jetbrainsMono.variable,
        'font-sans',
        geist.variable,
      )}
    >
      <body className='min-h-full flex flex-col'>
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
