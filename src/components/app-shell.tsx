'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from 'react-oidc-context';
import {
  BookOpen,
  LayoutDashboard,
  Languages as LanguagesIcon,
  Tag,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { cognitoLogoutUrl } from '@/lib/auth/oidc-config';
import { groupsFromUser, highestRole } from '@/lib/auth/rbac';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  soon?: boolean;
}

const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/languages', label: 'Languages', icon: LanguagesIcon },
  { href: '/books', label: 'Books', icon: BookOpen, soon: true },
  { href: '/taxonomy', label: 'Taxonomy', icon: Tag, soon: true },
  { href: '/people', label: 'People', icon: Users, soon: true },
];

function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden w-56 shrink-0 border-r border-neutral-200 bg-white md:block">
      <div className="flex h-14 items-center px-6 font-semibold">Boilab</div>
      <nav className="space-y-1 px-3 py-2">
        {NAV.map((item) => {
          const active = pathname === item.href;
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
  const email =
    (auth.user?.profile.email as string | undefined) ??
    (auth.user?.profile['cognito:username'] as string | undefined) ??
    'staff';
  const role = highestRole(groupsFromUser(auth.user));

  const logout = async () => {
    await auth.removeUser();
    window.location.href = cognitoLogoutUrl();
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
              <Button variant="outline" size="sm" onClick={() => void logout()}>
                Sign out
              </Button>
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
