import { AppShell } from '@/components/app-shell';
import { Protected } from '@/components/auth/protected';
import { LanguagesView } from '@/features/languages/languages-view';

export default function LanguagesPage() {
  return (
    <Protected minimumRole="REVIEWER">
      <AppShell>
        <LanguagesView />
      </AppShell>
    </Protected>
  );
}
