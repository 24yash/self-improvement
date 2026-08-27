import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Self Improvement · 30-Day Engineering Foundations',
  description: 'A local coding-fluency and system-design practice tracker.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
