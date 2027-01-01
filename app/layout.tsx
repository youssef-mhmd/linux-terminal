import type { Metadata } from 'next';
import { Ubuntu_Sans, Ubuntu_Sans_Mono } from 'next/font/google';
import './globals.css';

const sans = Ubuntu_Sans({ variable: '--sans', subsets: ['latin'] });
const mono = Ubuntu_Sans_Mono({ variable: '--mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Linux practice desktop',
  description: 'A Linux desktop in your browser. Type real commands, watch the desktop react, and learn as you go.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${sans.variable} ${mono.variable}`}><body>{children}</body></html>;
}
