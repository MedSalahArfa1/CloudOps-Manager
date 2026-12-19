'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, getUser, logout, Role, SessionUser } from '@/lib/api';

// Menu : chaque lien indique les rôles qui peuvent le voir
const LINKS: { href: string; label: string; roles?: Role[] }[] = [
  { href: '/', label: 'Dashboard' },
  { href: '/projects', label: 'Projets' },
  { href: '/teams', label: 'Équipes' },
  { href: '/servers', label: 'Serveurs' },
  { href: '/applications', label: 'Applications' },
  { href: '/alerts', label: 'Alertes' },
  { href: '/users', label: 'Utilisateurs', roles: ['ADMIN'] },
  { href: '/profile', label: 'Mon profil' },
];

const PUBLIC_PAGES = ['/login', '/register'];

// Mise en page commune : vérifie la connexion puis affiche le menu latéral
export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  const isPublic = PUBLIC_PAGES.includes(pathname);

  useEffect(() => {
    const u = getUser();
    if (!u && !isPublic) router.replace('/login');
    setUser(u);
    setReady(true);

    // Synchronise le rôle et le nom courant avec le backend
    if (u && !isPublic) {
      api('/auth/me')
        .then((me) => {
          if (!me) return;
          const synced: SessionUser = { id: me.id, email: me.email, fullName: me.fullName, role: me.role };
          localStorage.setItem('user', JSON.stringify(synced));
          setUser(synced);
        })
        .catch(() => {});
    }
  }, [pathname, isPublic, router]);

  if (isPublic) return <>{children}</>;
  if (!ready || !user) return null;

  const activeLink = LINKS.find((l) => (l.href === '/' ? pathname === '/' : pathname.startsWith(l.href)));
  const forbidden = activeLink?.roles && !activeLink.roles.includes(user.role);

  return (
    <div className="layout">
      <aside className="sidebar">
        <h2>☁ CloudOps</h2>
        <nav>
          {LINKS.filter((l) => !l.roles || l.roles.includes(user.role)).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={(l.href === '/' ? pathname === '/' : pathname.startsWith(l.href)) ? 'active' : ''}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="user-box">
          <div>{user.fullName}</div>
          <span className={`badge ${user.role}`}>{user.role}</span>
          <button className="secondary" onClick={logout}>Déconnexion</button>
        </div>
      </aside>
      <main className="content">
        {forbidden ? (
          <div className="card">
            <h1>Accès refusé</h1>
            <p className="muted">Cette page est réservée aux administrateurs.</p>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}

// Petit badge coloré pour les statuts / gravités
export function Badge({ value }: { value: string }) {
  return <span className={`badge ${value}`}>{value}</span>;
}
