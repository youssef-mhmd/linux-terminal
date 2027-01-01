import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import './styles/desktop.css';
import './styles/terminal.css';
import './styles/lessons.css';
import './styles/files.css';
import './styles/utilities.css';

const sans = localFont({
  src: '../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  variable: '--sans',
  weight: '100 900',
});
const mono = localFont({
  src: '../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2',
  variable: '--mono',
  weight: '100 800',
});

export const metadata: Metadata = {
  title: 'Linux Lab · Linux practice desktop',
  icons: { icon: `${process.env.PAGES_BASE_PATH || ''}/linux.svg` },
  description: 'A Linux desktop in your browser. Type real commands, watch the desktop react, and learn as you go.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${sans.variable} ${mono.variable}`}><body>{children}</body></html>;
}
