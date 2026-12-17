// app/murid/jadwal/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../murid.module.css';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

interface JadwalItem {
  _id: string;
  subject: string;
  day: string;
  startTime: string;
  endTime: string;
  teacher: { username: string; subject?: string };
  class: { name: string; grade: string; major: string };
}

function isNow(startTime: string, endTime: string): boolean {
  const now = new Date();
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  return nowMin >= startMin && nowMin <= endMin;
}

export default function JadwalMuridPage() {
  const [schedules, setSchedules] = useState<JadwalItem[]>([]);
  const [today, setToday] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/murid/jadwal')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setSchedules(d.data.schedules || []);
          setToday(d.data.today || '');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
      </div>
    );
  }

  // Group by day
  const byDay: Record<string, JadwalItem[]> = {};
  DAYS.forEach((d) => (byDay[d] = []));
  schedules.forEach((s) => {
    if (byDay[s.day]) byDay[s.day].push(s);
  });

  // Jadwal hari ini
  const todaySchedules = byDay[today] || [];

  return (
    <div>
      <h1 className={styles.pageTitle}>Jadwal Pelajaran</h1>

      {/* Jadwal Hari Ini */}
      <div className={styles.todayHeader}>
        <span className={styles.todayBadge}>🗓️ {today}</span>
        <span style={{ fontSize: '0.85rem', color: '#8891a3' }}>
          {todaySchedules.length} pelajaran
        </span>
      </div>

      {todaySchedules.length === 0 ? (
        <div className={styles.emptyJadwal}>
          <div className={styles.emptyJadwalIcon}>☕</div>
          Tidak ada jadwal pelajaran hari ini.
        </div>
      ) : (
        <div className={styles.jadwalList} style={{ marginBottom: 24 }}>
          {todaySchedules.map((j) => {
            const sedangBerlangsung = isNow(j.startTime, j.endTime);
            return (
              <div
                key={j._id}
                className={`${styles.jadwalItem} ${
                  sedangBerlangsung ? styles.jadwalItemNow : ''
                }`}
              >
                <div className={styles.jadwalTime}>
                  <div className={styles.jadwalTimeStart}>{j.startTime}</div>
                  <div className={styles.jadwalTimeEnd}>{j.endTime}</div>
                </div>
                <div className={styles.jadwalInfo}>
                  <div className={styles.jadwalSubject}>{j.subject}</div>
                  <div className={styles.jadwalMeta}>
                    <span className={styles.jadwalMetaItem}>
                      👨‍🏫 {j.teacher?.username || '-'}
                    </span>
                    {sedangBerlangsung && (
                      <span className={styles.jadwalNow}>● Berlangsung</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Jadwal Mingguan */}
      <h2 className={styles.sectionTitle}>
        <span>🗓️</span> Jadwal Mingguan
      </h2>

      <div className={styles.weekGrid}>
        {DAYS.map((day) => {
          const isToday = day === today;
          const items = byDay[day] || [];
          return (
            <div
              key={day}
              className={`${styles.dayCard} ${
                isToday ? styles.dayCardToday : ''
              }`}
            >
              <div
                className={`${styles.dayCardHeader} ${
                  isToday ? styles.dayCardHeaderToday : ''
                }`}
              >
                <span className={styles.dayName}>{day}</span>
                <span className={styles.dayCount}>{items.length}</span>
              </div>
              <div className={styles.dayCardBody}>
                {items.length === 0 ? (
                  <div className={styles.dayEmpty}>Tidak ada pelajaran</div>
                ) : (
                  items.map((j) => (
                    <div key={j._id} className={styles.miniJadwal}>
                      <div className={styles.miniJadwalTime}>
                        {j.startTime} - {j.endTime}
                      </div>
                      <div className={styles.miniJadwalSubject}>{j.subject}</div>
                      <div className={styles.miniJadwalClass}>
                        👨‍🏫 {j.teacher?.username || '-'}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}