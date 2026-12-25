import { Red_Hat_Display, Red_Hat_Text } from 'next/font/google';
import Header from './components/Header';
import './globals.css';

const display = Red_Hat_Display({ subsets: ['latin'], variable: '--font-display' });
const text = Red_Hat_Text({ subsets: ['latin'], variable: '--font-text' });

const siteUrl =
  process.env.APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'DevScope: a year of GitHub work at a glance', template: '%s | DevScope' },
  description: 'See when a GitHub user contributes, what they build with, and which of their projects matter.',
  openGraph: { siteName: 'DevScope', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport = { themeColor: '#0b0d14' };

// Dark unless the visitor chose light. Runs before paint so the choice never flashes.
const themeScript = `try{var t=localStorage.getItem('devscope.theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-sky-text focus:p-3 focus:text-sky">Skip to content</a>
        <Header />
        <main id="main" className="flex-1">{children}</main>
        <footer className="wrap py-8 text-sm text-muted">
          DevScope reads public GitHub data only. It is not affiliated with GitHub.
        </footer>
      </body>
    </html>
  );
}
