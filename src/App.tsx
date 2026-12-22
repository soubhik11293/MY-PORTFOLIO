import { lazy, Suspense, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { PublicOSApp } from './components/PublicOSApp';

const AdminPortalRoute = lazy(() =>
  import('./components/admin/AdminPortalRoute').then((m) => ({
    default: m.AdminPortalRoute,
  })),
);

export default function App() {
  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  return (
    <MotionConfig reducedMotion="user">
      {isAdminRoute ? (
        <Suspense
          fallback={
            <div
              className="min-h-screen flex items-center justify-center p-6 os-grid-bg"
              style={{ backgroundColor: 'var(--os-bg)', color: 'var(--os-accent)' }}
            >
              <div className="font-mono text-xs">Loading secure workspace...</div>
            </div>
          }
        >
          <AdminPortalRoute />
        </Suspense>
      ) : (
        <PublicOSApp />
      )}
    </MotionConfig>
  );
}
