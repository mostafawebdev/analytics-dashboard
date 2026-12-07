import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Traffic dashboard',
  description: 'A small analytics dashboard over a local metrics API. Demo data for a portfolio project.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <div className="wrap topbar__inner">
            <div className="topbar__brand">
              <span className="dot" aria-hidden="true" />
              Northline <span>Traffic</span>
            </div>
            <nav className="topbar__nav">
              <a href="/api/metrics?range=30">The API</a>
              <a href="https://github.com/mostafawebdev/analytics-dashboard">Source</a>
            </nav>
          </div>
        </header>
        {children}
        <footer className="footer">
          <div className="wrap">
            <p>
              Demo data: 210 days of generated traffic for a fictional shop. Nothing here comes from a real site.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
