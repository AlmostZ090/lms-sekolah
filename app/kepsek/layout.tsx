// app/kepsek/layout.tsx
'use client';

import { ReactNode, useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import styles from './kepsek.module.css';
import TopBar from '../_components/TopBar';

const navItems = [
  { name: 'Pemantauan', href: '/kepsek', icon: '📊' },
  { name: 'Unduh Laporan', href: '/kepsek/laporan', icon: '📥' },
];

export default function KepsekLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);

  useEffect(() => {
    try {
      const u = localStorage.getItem('user');
      if (u) setUser(JSON.parse(u));
    } catch (error) {
      console.error('Error parsing user:', error);
    }
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      localStorage.removeItem('user');
      router.push('/login');
    } catch {
      router.push('/login');
    }
  };

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className={styles.kepsekLayout}>
      {/* Overlay untuk mobile */}
      <div
        className={`${styles.sidebarOverlay} ${sidebarOpen ? '' : styles.sidebarOverlayHidden}`}
        onClick={closeSidebar}
      />

      {/* Sidebar */}
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sidebarBrand}>
          <div className={styles.sidebarLogo}>
            <Image
              src="/logo-sekolah.png"
              alt="Logo Sekolah"
              width={32}
              height={32}
              style={{ objectFit: 'contain' }}
              priority
            />
          </div>
          <div>
            <h1>LMS Sekolah</h1>
            <span>Kepala Sekolah</span>
          </div>
        </div>

        <nav className={styles.sidebarNav}>
          <div className={styles.navLabel}>Menu Utama</div>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navLink} ${pathname === item.href ? styles.navLinkActive : ''}`}
              onClick={closeSidebar}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              {item.name}
            </Link>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.sidebarAvatar}>
            {user?.username?.charAt(0).toUpperCase() || 'K'}
          </div>
          <div className={styles.sidebarUserInfo}>
            <span className={styles.name}>{user?.username || 'Kepsek'}</span>
            <span className={styles.role}>{user?.role || 'KEPSEK'}</span>
          </div>
          <button className={styles.sidebarLogout} onClick={handleLogout} title="Logout">
            ⏻
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={styles.mainContent}>
        <button className={styles.hamburger} onClick={toggleSidebar}>
          ☰
        </button>
        <TopBar />
        {children}
      </main>
    </div>
  );
}