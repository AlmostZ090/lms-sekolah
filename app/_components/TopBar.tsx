// app/_components/TopBar.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from './TopBar.module.css';

export default function TopBar() {
  const [now, setNow] = useState<Date | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Jam real-time
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Baca tema awal dari DOM
  useEffect(() => {
    const current = document.documentElement.getAttribute('data-theme');
    if (current === 'dark') setTheme('dark');
    else setTheme('light');
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('theme', next);
    } catch {}
  };

  const formattedDate = now
    ? now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Memuat tanggal...';

  const formattedTime = now
    ? now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).replace(/\./g, ':')
    : '--:--:--';

  return (
    <div className={styles.topBar}>
      <div className={styles.clockBox}>
        <span className={styles.clockIcon}>🕒</span>
        <div className={styles.clockText}>
          <span className={styles.dateText}>{formattedDate}</span>
          <span className={styles.timeText}>{formattedTime}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        className={styles.themeBtn}
        title={theme === 'dark' ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode'}
      >
        <span className={styles.themeIcon}>{theme === 'dark' ? '' : ''}</span>
        <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
      </button>
    </div>
  );
}