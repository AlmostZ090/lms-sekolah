// app/wakakur/layout.tsx
'use client';

import { ReactNode, useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import styles from './wakakur.module.css';
import TopBar from '../_components/TopBar';

const navItems = [
  { name: 'Dashboard', href: '/wakakur', icon: '📊' },
  { name: 'Data Guru', href: '/wakakur/guru', icon: '👨‍🏫' },
  { name: 'Data Siswa', href: '/wakakur/siswa', icon: '👨‍🎓' },
  { name: 'Data Kelas', href: '/wakakur/kelas', icon: '🏫' },
  { name: 'Jadwal', href: '/wakakur/jadwal', icon: '📅' },
];

export default function WakakurLayout({ children }: { children: ReactNode }) {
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
    <div className={styles.wakakurLayout}>
      <div
        className={`${styles.sidebarOverlay} ${sidebarOpen ? '' : styles.sidebarOverlayHidden}`}
        onClick={closeSidebar}
      />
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
            <span>Waka Kurikulum</span>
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
            {user?.username?.charAt(0).toUpperCase() || 'W'}
          </div>
          <div className={styles.sidebarUserInfo}>
            <span className={styles.name}>{user?.username || 'Wakakur'}</span>
            <span className={styles.role}>{user?.role || 'WAKAKURI'}</span>
          </div>
          <button className={styles.sidebarLogout} onClick={handleLogout} title="Logout">
            ⏻
          </button>
        </div>
      </aside>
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