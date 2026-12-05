'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAdminToken, getAdminUser } from '@/lib/session';

/** Sends people without an admin login to /login. */
export function useAdminGuard() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getAdminToken()) {
      router.replace('/login');
      return;
    }
    setUser(getAdminUser());
    setReady(true);
  }, [router]);

  return { ready, user };
}
