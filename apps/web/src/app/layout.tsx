import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PrepMate',
  description: 'Self-hosted skill-learning and interview-prep platform',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
