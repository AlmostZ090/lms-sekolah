// app/guru/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from './guru.module.css';

interface Student {
  _id: string;
  username: string;
  email: string;
}

interface Kelas {
  _id: string;
  name: string;
  grade: string;
  major: string;
  students?: Student[];
}

interface JadwalItem {
  _id: string;
  class: Kelas;
  subject: string;
  day: string;
  startTime: string;
  endTime: string;
}

interface Stats {
  subjects?: string[]; // <-- TAMBAHKAN INTERFACE INI
  totalKelasDiajar: number;
  isHomeroom: boolean;
  homeroomClassName: string | null;
  totalMateri: number;
  totalTugas: number;
  totalUjian: number;
  totalSubmission: number;
  totalUngraded: number;
  jadwalHariIni: JadwalItem[];
  today: string;
}

interface HomeroomStats {
  totalStudents: number;
  totalAssessments: number;
  totalMateri: number;
  classAverage: number | null;
}

interface Ungraded {
  _id: string;
  student: { _id: string; username: string };
  assessment: { _id: string; title: string; type: string };
  createdAt: string;
}

interface Upcoming {
  _id: string;
  title: string;
  type: string;
  deadline: string;
}

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function getInitials(username: string): string {
  if (!username) return '?';
  const parts = username.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return username.slice(0, 2).toUpperCase();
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

export default function GuruDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [allSchedules, setAllSchedules] = useState<JadwalItem[]>([]);
  const [ungraded, setUngraded] = useState<Ungraded[]>([]);
  const [upcoming, setUpcoming] = useState<Upcoming[]>([]);
  const [homeroomClass, setHomeroomClass] = useState<Kelas | null>(null);
  const [homeroomStats, setHomeroomStats] = useState<HomeroomStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, jadwalRes, pendingRes, kelasRes] = await Promise.all([
          fetch('/api/guru/stats'),
          fetch('/api/guru/jadwal'),
          fetch('/api/guru/pending'),
          fetch('/api/guru/kelas'),
        ]);
        const statsData = await statsRes.json();
        const jadwalData = await jadwalRes.json();
        const pendingData = await pendingRes.json();
        const kelasData = await kelasRes.json();

        if (statsData.success) setStats(statsData.data);
        if (jadwalData.success) setAllSchedules(jadwalData.data.schedules || []);
        if (pendingData.success) {
          setUngraded(pendingData.data.ungraded || []);
          setUpcoming(pendingData.data.upcoming || []);
        }
        if (kelasData.success) {
          setHomeroomClass(kelasData.data.homeroomClass || null);
          setHomeroomStats(kelasData.data.homeroomStats || null);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <div>Memuat dashboard...</div>
      </div>
    );
  }

  const schedulesByDay: Record<string, JadwalItem[]> = {};
  DAYS.forEach((d) => (schedulesByDay[d] = []));
  allSchedules.forEach((s) => {
    if (schedulesByDay[s.day]) schedulesByDay[s.day].push(s);
  });

  return (
    <div>
      {/* ============================================================
          WELCOME CARD
      ============================================================ */}
      <div className={styles.welcomeCard}>
        <h1>Selamat datang, Guru! 👋</h1>
        <p>Kelola kelas, materi, tugas, dan ujian Anda dari sini.</p>
        
        {/* TAMPILAN MATA PELAJARAN */}
        {stats?.subjects && stats.subjects.length > 0 && (
          <div style={{ marginTop: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.7)', marginRight: '4px' }}>
              Mata Pelajaran:
            </span>
            {stats.subjects.map((subj, idx) => (
              <span key={idx} style={{
                background: 'rgba(240, 169, 58, 0.2)',
                color: '#f6c369',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '0.85rem',
                fontWeight: '600',
                border: '1px solid rgba(240, 169, 58, 0.3)'
              }}>
                {subj}
              </span>
            ))}
          </div>
        )}

        {stats?.isHomeroom && (
          <p style={{ marginTop: 16, color: '#f6c369', fontWeight: 500 }}>
            🎓 Anda adalah wali kelas <strong>{stats.homeroomClassName}</strong>
          </p>
        )}
      </div>

      {/* ... SISA KODE DI BAWAHNYA TETAP SAMA ... */}
      
      {/* ============================================================
          STATS
      ============================================================ */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Kelas Diajar</div>
          <div className={styles.statValue}>{stats?.totalKelasDiajar || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Materi</div>
          <div className={styles.statValue}>{stats?.totalMateri || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Tugas</div>
          <div className={styles.statValue}>{stats?.totalTugas || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Ujian</div>
          <div className={styles.statValue}>{stats?.totalUjian || 0}</div>
        </div>
      </div>

      {/* ============================================================
          JADWAL HARI INI
      ============================================================ */}
      <h2 className={styles.sectionTitle}>
        <span>📅</span> Jadwal Hari Ini
      </h2>

      <div className={styles.todayHeader}>
        <span className={styles.todayBadge}>
          🗓️ {stats?.today || 'Hari ini'}
        </span>
        <span style={{ fontSize: '0.85rem', color: '#8891a3' }}>
          {stats?.jadwalHariIni?.length || 0} jadwal mengajar
        </span>
      </div>

      {!stats?.jadwalHariIni || stats.jadwalHariIni.length === 0 ? (
        <div className={styles.emptyJadwal}>
          <div className={styles.emptyJadwalIcon}>☕</div>
          Tidak ada jadwal mengajar hari ini. Nikmati waktu luang Anda!
        </div>
      ) : (
        <div className={styles.jadwalList}>
          {stats.jadwalHariIni.map((j) => {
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
                      🏫 {j.class?.name} ({j.class?.grade} {j.class?.major})
                    </span>
                    <span className={styles.jadwalMetaItem}>
                      👥 {j.class?.students?.length || 0} siswa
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

      {/* ============================================================
          AKSES CEPAT
      ============================================================ */}
      <h2 className={styles.sectionTitle}>
        <span>⚡</span> Akses Cepat
      </h2>
      <div className={styles.quickActions}>
        <Link href="/guru/materi" className={styles.quickAction}>
          <div className={styles.quickActionIcon}>📚</div>
          <div className={styles.quickActionLabel}>Upload Materi</div>
          <div className={styles.quickActionDesc}>Bagikan materi baru</div>
        </Link>
        <Link href="/guru/assesmen" className={styles.quickAction}>
          <div className={styles.quickActionIcon}>📝</div>
          <div className={styles.quickActionLabel}>Buat Assesmen</div>
          <div className={styles.quickActionDesc}>Kuis, ujian, tugas</div>
        </Link>
        <Link href="/guru/kelas" className={styles.quickAction}>
          <div className={styles.quickActionIcon}>🏫</div>
          <div className={styles.quickActionLabel}>Kelas Saya</div>
          <div className={styles.quickActionDesc}>Lihat daftar kelas</div>
        </Link>
        <Link href="/guru/assesmen" className={styles.quickAction}>
          <div className={styles.quickActionIcon}>✅</div>
          <div className={styles.quickActionLabel}>Beri Nilai</div>
          <div className={styles.quickActionDesc}>
            {stats?.totalUngraded || 0} perlu dinilai
          </div>
        </Link>
      </div>

      {/* ============================================================
          PENDING & UPCOMING
      ============================================================ */}
      <div className={styles.twoColGrid}>
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <span>📥</span> Perlu Dinilai
            </div>
            {ungraded.length > 0 && (
              <span className={styles.panelCount}>{ungraded.length}</span>
            )}
          </div>
          <div className={styles.panelBody}>
            {ungraded.length === 0 ? (
              <div className={styles.panelEmpty}>
                <div className={styles.panelEmptyIcon}>✅</div>
                Semua sudah dinilai. Mantap!
              </div>
            ) : (
              ungraded.map((u) => (
                <Link
                  key={u._id}
                  href="/guru/assesmen"
                  className={styles.panelItem}
                >
                  <div className={styles.panelItemIcon}>📝</div>
                  <div className={styles.panelItemContent}>
                    <div className={styles.panelItemTitle}>{u.assessment?.title}</div>
                    <div className={styles.panelItemMeta}>
                      {u.student?.username} •{' '}
                      {new Date(u.createdAt).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <span>⏰</span> Deadline Dekat
            </div>
            {upcoming.length > 0 && (
              <span className={`${styles.panelCount} ${styles.panelCountInfo}`}>
                {upcoming.length}
              </span>
            )}
          </div>
          <div className={styles.panelBody}>
            {upcoming.length === 0 ? (
              <div className={styles.panelEmpty}>
                <div className={styles.panelEmptyIcon}>📅</div>
                Tidak ada deadline dalam 7 hari ke depan.
              </div>
            ) : (
              upcoming.map((u) => (
                <Link
                  key={u._id}
                  href="/guru/assesmen"
                  className={styles.panelItem}
                >
                  <div className={styles.panelItemIcon}>
                    {u.type === 'UJIAN' ? '📋' : u.type === 'KUIS' ? '❓' : u.type === 'TUGAS' ? '📝' : '🎨'}
                  </div>
                  <div className={styles.panelItemContent}>
                    <div className={styles.panelItemTitle}>{u.title}</div>
                    <div className={styles.panelItemMeta}>
                      {u.type} •{' '}
                      {new Date(u.deadline).toLocaleString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ============================================================
          JADWAL MINGGUAN
      ============================================================ */}
      <h2 className={styles.sectionTitle}>
        <span>🗓️</span> Jadwal Mingguan
      </h2>

      <div className={styles.weekGrid}>
        {DAYS.map((day) => {
          const isToday = day === stats?.today;
          const items = schedulesByDay[day] || [];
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
                  <div className={styles.dayEmpty}>Tidak ada jadwal</div>
                ) : (
                  items.map((j) => (
                    <div key={j._id} className={styles.miniJadwal}>
                      <div className={styles.miniJadwalTime}>
                        {j.startTime} - {j.endTime}
                      </div>
                      <div className={styles.miniJadwalSubject}>{j.subject}</div>
                      <div className={styles.miniJadwalClass}>
                        {j.class?.name}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ============================================================
          WALI KELAS
      ============================================================ */}
      {homeroomClass && (
        <>
          <h2 className={styles.sectionTitle}>
            <span>🎓</span> Wali Kelas
          </h2>

          <div className={styles.classGrid}>
            <Link
              href={`/guru/kelas/${homeroomClass._id}`}
              style={{
                textDecoration: 'none',
                color: 'inherit',
                gridColumn: '1 / -1',
              }}
            >
              <div className={styles.homeroomCard}>
                <div className={styles.homeroomInner}>
                  <div className={styles.homeroomLeft}>
                    <div className={styles.homeroomHeaderRow}>
                      <div className={styles.homeroomHeaderIcon}>🏫</div>
                      <div style={{ flex: 1 }}>
                        <div className={styles.homeroomTitle}>
                          {homeroomClass.name}
                        </div>
                        <div className={styles.homeroomSubtitle}>
                          {homeroomClass.grade} {homeroomClass.major}
                        </div>
                      </div>
                      <span className={styles.homeroomArrow}>→</span>
                    </div>

                    <div className={styles.homeroomStatsGrid}>
                      <div className={styles.homeroomStat}>
                        <div className={styles.homeroomStatIcon}>👥</div>
                        <div className={styles.homeroomStatValue}>
                          {homeroomStats?.totalStudents ?? 0}
                        </div>
                        <div className={styles.homeroomStatLabel}>Siswa</div>
                      </div>
                      <div className={styles.homeroomStat}>
                        <div className={styles.homeroomStatIcon}>📝</div>
                        <div className={styles.homeroomStatValue}>
                          {homeroomStats?.totalAssessments ?? 0}
                        </div>
                        <div className={styles.homeroomStatLabel}>Assesmen</div>
                      </div>
                      <div className={styles.homeroomStat}>
                        <div className={styles.homeroomStatIcon}>📚</div>
                        <div className={styles.homeroomStatValue}>
                          {homeroomStats?.totalMateri ?? 0}
                        </div>
                        <div className={styles.homeroomStatLabel}>Materi</div>
                      </div>
                      <div className={styles.homeroomStat}>
                        <div className={styles.homeroomStatIcon}>⭐</div>
                        <div className={styles.homeroomStatValue}>
                          {homeroomStats?.classAverage !== null &&
                          homeroomStats?.classAverage !== undefined
                            ? homeroomStats.classAverage
                            : '-'}
                        </div>
                        <div className={styles.homeroomStatLabel}>Rata-rata</div>
                      </div>
                    </div>

                    <span className={styles.homeroomBadge}>★ Wali Kelas</span>
                  </div>

                  <div className={styles.homeroomRight}>
                    <div className={styles.studentListHeader}>
                      <span>Daftar Siswa</span>
                      <span className={styles.studentListCount}>
                        {homeroomClass.students?.length || 0}
                      </span>
                    </div>

                    {homeroomClass.students && homeroomClass.students.length > 0 ? (
                      <div className={styles.studentList}>
                        {homeroomClass.students.map((s) => (
                          <div key={s._id} className={styles.studentItem}>
                            <div className={styles.studentAvatar}>
                              {getInitials(s.username)}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className={styles.studentName}>
                                {s.username}
                              </div>
                              <div className={styles.studentEmail}>{s.email}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#8891a3',
                          fontSize: '0.85rem',
                          fontStyle: 'italic',
                        }}
                      >
                        Belum ada siswa di kelas ini
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}