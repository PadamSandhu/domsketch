import React from 'react';
import Link from 'next/link';
import './globals.css';

export const metadata = {
  title: 'DOMSketch - Spatial Wireframe Compiler & IoU Evaluator',
  description:
    'Recursive XY-Cut spatial layout solver, semantic ARIA TSX synthesizer, and IoU/Kendall-Tau fidelity evaluator.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="ds-topbar">
          <div className="ds-topbar-inner">
            <div className="ds-brand">
              <span className="ds-brand-gridmark">CAD</span>
              <span className="ds-brand-name">DOMSketch</span>
              <span className="ds-brand-sub">XY-Cut Layout Solver &amp; TSX Synthesizer</span>
            </div>
            <nav className="ds-nav" aria-label="Primary navigation">
              <Link href="/" className="ds-nav-link">
                Studio
              </Link>
              <Link href="/benchmarks" className="ds-nav-link">
                Benchmarks
              </Link>
            </nav>
          </div>
        </header>
        <main className="ds-container">{children}</main>
      </body>
    </html>
  );
}
