import MobileMenu from '@/components/MobileMenu';
import Sidebar from '@/components/Sidebar';
import FateProvider from '@/components/providers/FateProvider';
import { SidebarProvider } from '@/components/ui/sidebar';
import type { Metadata } from 'next';
import { Public_Sans } from 'next/font/google';
import { cookies } from 'next/headers';
import './globals.css';

const publicSans = Public_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-public-sans',
});

export const metadata: Metadata = {
  title: 'Personal Finance App',
  description: 'A Frontend Mentor challenge to build a personal finance app.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  // Open unless the user collapsed it before (no cookie on a first visit).
  const defaultOpen = cookieStore.get('sidebar_state')?.value !== 'false';

  return (
    <html lang="en" className={`${publicSans.variable} antialiased`}>
      <head>
        <link rel="icon" href="/images/favicon-32x32.png" />
      </head>
      {/* Browser extensions (e.g. Grammarly) inject attributes into <body>; this only silences mismatches on this element's own attributes, not its children. */}
      <body className="bg-beige-100" suppressHydrationWarning>
        <SidebarProvider
          className="grid grid-rows-[1fr_auto] antialiased lg:grid-cols-[300px_1fr]"
          defaultOpen={defaultOpen}
        >
          <Sidebar />

          <main className="px-4 py-6 md:px-10 md:py-8">
            {/* The enter animation lives in app/template.tsx (re-mounts per navigation). */}
            <FateProvider>{children}</FateProvider>
          </main>

          <MobileMenu />
        </SidebarProvider>
      </body>
    </html>
  );
}
