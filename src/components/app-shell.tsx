'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from 'react-oidc-context';
import {
  BookOpen,
  LayoutDashboard,
  Languages as LanguagesIcon,
  LayoutTemplate,
  MessageSquare,
  ScrollText,
  Tag,
  UserCog,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InstallButton } from '@/components/pwa';
import { ErrorBoundary } from '@/components/error-boundary';
import { OfflineBanner } from '@/components/ui/offline-banner';
import { UpdateNotification } from '@/components/pwa';
import { useNetworkStatus } from '@/lib/hooks/use-network-status';
import { cn } from '@/lib/utils';
import { env } from '@/config/env';
import {
  groupsFromUser,
  hasMinimumRole,
  highestRole,
  type StaffRole,
} from '@/lib/auth/rbac';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  soon?: boolean;
  minRole?: StaffRole;
}

const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/languages', label: 'Languages', icon: LanguagesIcon },
  { href: '/books', label: 'Books', icon: BookOpen },
  { href: '/taxonomy', label: 'Taxonomy', icon: Tag },
  { href: '/people', label: 'People', icon: Users },
  { href: '/home', label: 'Home', icon: LayoutTemplate },
  { href: '/feedback', label: 'Feedback', icon: MessageSquare },
  { href: '/users', label: 'Users', icon: UserCog, minRole: 'ADMIN' },
  { href: '/audit', label: 'Audit', icon: ScrollText, minRole: 'ADMIN' },
];

function Sidebar() {
  const pathname = usePathname();
  const auth = useAuth();
  const groups = groupsFromUser(auth.user);
  const items = NAV.filter(
    (item) => !item.minRole || hasMinimumRole(groups, item.minRole),
  );
  return (
    <aside className="hidden w-56 shrink-0 border-r border-neutral-200 bg-white md:block">
      <div className="flex h-14 items-center px-6 font-semibold">Boilab</div>
      <nav className="space-y-1 px-3 py-2">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          const base =
            'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium';
          if (item.soon) {
            return (
              <span
                key={item.href}
                className={cn(base, 'cursor-not-allowed text-neutral-400')}
                title="Coming soon"
              >
                <Icon className="h-4 w-4" />
                {item.label}
                <span className="ml-auto text-[10px] uppercase">soon</span>
              </span>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                base,
                active
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-600 hover:bg-neutral-50',
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const router = useRouter();
  const { isOnline } = useNetworkStatus();
  const email =
    (auth.user?.profile.email as string | undefined) ??
    (auth.user?.profile['cognito:username'] as string | undefined) ??
    'staff';
  const role = highestRole(groupsFromUser(auth.user));

  const logout = () => {
    if (typeof window !== 'undefined') {
      // Clear the OIDC session directly from sessionStorage. This is
      // synchronous, so it completes before React can re-render and
      // trigger Protected.signinRedirect() (which would navigate to
      // Cognito login and auto-re-authenticate via SSO).
      const authority = env.cognito.authority;
      const clientId = env.cognito.clientId;
      window.sessionStorage.removeItem(`oidc.user:${authority}:${clientId}`);
      // Mark that we just signed out, so when the app reloads at '/', the
      // root page shows a "Signed out" screen instead of the Protected
      // guard auto-re-signing-in via Cognito SSO.
      window.sessionStorage.setItem('boilab:just-signed-out', 'true');
    }
    // Navigate away before React can re-render and trigger signinRedirect
    // in Protected. The root page handles the signed-out UI.
    router.push('/');
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white">
          <div className="flex h-14 items-center justify-between px-6">
            <span className="text-sm text-neutral-500 md:hidden">Boilab</span>
            <div className="ml-auto flex items-center gap-4 text-sm text-neutral-600">
              <span>
                {email}
                {role ? ` · ${role}` : ''}
              </span>
              <InstallButton />
              <Button variant="outline" size="sm" onClick={() => void logout()}>
                Sign out
              </Button>
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-6 py-8">
          {!isOnline && <OfflineBanner />}
          <UpdateNotification />
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
