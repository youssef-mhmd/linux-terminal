import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import './styles/desktop.css';
import './styles/terminal.css';
import './styles/lessons.css';
import './styles/files.css';
import './styles/utilities.css';
import './styles/cursors.css';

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

const scaleBoot = `(function(){try{var n=JSON.parse(localStorage.getItem("desk-scale")||"100");if([75,85,100,115,125].indexOf(n)<0)n=100;var r=document.documentElement;r.style.setProperty("--scale",String(n/100));r.setAttribute("data-scale",String(n));}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} data-scale="100" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scaleBoot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
