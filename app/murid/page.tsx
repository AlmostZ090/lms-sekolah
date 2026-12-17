// app/murid/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from './murid.module.css';

interface Stats {
  totalMateri: number;
  totalTugas: number;
  tugasSelesai: number;
  totalAssessments: number;
  pendingCount: number;
  overdueCount: number;
  jadwalHariIni: any[];
  today: string;
  progressPercent: number;
}

interface Kelas {
  _id: string;
  name: string;
  grade: string;
  major: string;
  homeroomTeacher?: { username: string; subject?: string };
}

interface Pending {
  _id: string;
  title: string;
  type: string;
  deadline: string | null;
  teacher: { username: string; subject?: string };
}

const TYPE_INFO: Record<string, { label: string; icon: string }> = {
  KUIS: { label: 'Kuis', icon: '❓' },
  UJIAN: { label: 'Ujian', icon: '📋' },
  TUGAS: { label: 'Tugas', icon: '📝' },
  PROJECT: { label: 'Project', icon: '🎨' },
};

function isNow(startTime: string, endTime: string): boolean {
  const now = new Date();
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  return nowMin >= startMin && nowMin <= endMin;
}

export default function MuridDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [kelas, setKelas] = useState<Kelas | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [upcoming, setUpcoming] = useState<Pending[]>([]);
  const [overdue, setOverdue] = useState<Pending[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [sRes, kRes, pRes] = await Promise.all([
          fetch('/api/murid/stats'),
          fetch('/api/murid/kelas'),
          fetch('/api/murid/pending'),
        ]);
        const sData = await sRes.json();
        const kData = await kRes.json();
        const pData = await pRes.json();

        if (sData.success) setStats(sData.data);
        if (kData.success) setKelas(kData.data.class);
        if (pData.success) {
          setPending(pData.data.pending || []);
          setUpcoming(pData.data.upcoming || []);
          setOverdue(pData.data.overdue || []);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <div>Memuat dashboard...</div>
      </div>
    );
  }

  const totalBelumSelesai = (stats?.pendingCount || 0) + (stats?.overdueCount || 0);

  return (
    <div>
      {/* WELCOME CARD */}
      <div className={styles.welcomeCard}>
        <h1>Halo, Siswa! 👋</h1>
        <p>Selamat datang di LMS Sekolah. Ayo semangat belajar hari ini!</p>
        {kelas && (
          <div className={styles.classBadge}>
            🏫 {kelas.name} — {kelas.grade} {kelas.major}
          </div>
        )}

        {/* Progress belajar */}
        {stats && stats.totalAssessments > 0 && (
          <div className={styles.progressCard}>
            <div className={styles.progressLabel}>
              <span>Progress Belajar</span>
              <span>
                {stats.tugasSelesai}/{stats.totalAssessments} assesmen ({stats.progressPercent}%)
              </span>
            </div>
            <div className={styles.progressBarLarge}>
              <div
                className={styles.progressFillLarge}
                style={{ width: `${stats.progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* STATS */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Materi</div>
          <div className={styles.statValue}>{stats?.totalMateri || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Sudah Dikerjakan</div>
          <div className={styles.statValue}>{stats?.tugasSelesai || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Belum Selesai</div>
          <div
            className={styles.statValue}
            style={{ color: totalBelumSelesai > 0 ? '#dc2626' : undefined }}
          >
            {totalBelumSelesai}
          </div>
        </div>
      </div>

      {/* JADWAL HARI INI */}
      <h2 className={styles.sectionTitle}>
        <span>📅</span> Jadwal Hari Ini
      </h2>

      <div className={styles.todayHeader}>
        <span className={styles.todayBadge}>
          🗓️ {stats?.today || 'Hari ini'}
        </span>
        <span style={{ fontSize: '0.85rem', color: '#8891a3' }}>
          {stats?.jadwalHariIni?.length || 0} pelajaran
        </span>
      </div>

      {!stats?.jadwalHariIni || stats.jadwalHariIni.length === 0 ? (
        <div className={styles.emptyJadwal}>
          <div className={styles.emptyJadwalIcon}>🎉</div>
          Tidak ada jadwal pelajaran hari ini. Selamat beristirahat!
        </div>
      ) : (
        <div className={styles.jadwalList}>
          {stats.jadwalHariIni.map((j: any) => {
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

      {/* AKSES CEPAT */}
      <h2 className={styles.sectionTitle}>
        <span>⚡</span> Akses Cepat
      </h2>
      <div className={styles.quickActions}>
        <Link href="/murid/assesmen" className={styles.quickAction}>
          <div className={styles.quickActionIcon}>📝</div>
          <div className={styles.quickActionLabel}>Kerjakan Assesmen</div>
          <div className={styles.quickActionDesc}>
            {totalBelumSelesai} menunggu
          </div>
          {totalBelumSelesai > 0 && (
            <span className={styles.quickActionBadge}>{totalBelumSelesai}</span>
          )}
        </Link>
        <Link href="/murid/materi" className={styles.quickAction}>
          <div className={styles.quickActionIcon}>📚</div>
          <div className={styles.quickActionLabel}>Lihat Materi</div>
          <div className={styles.quickActionDesc}>
            {stats?.totalMateri || 0} materi tersedia
          </div>
        </Link>
        <Link href="/murid/jadwal" className={styles.quickAction}>
          <div className={styles.quickActionIcon}>🗓️</div>
          <div className={styles.quickActionLabel}>Jadwal Pelajaran</div>
          <div className={styles.quickActionDesc}>Lihat jadwal lengkap</div>
        </Link>
      </div>

      {/* BELUM DIKERJAKAN & DEADLINE DEKAT */}
      <div className={styles.twoColGrid}>
        {/* Belum Selesai */}
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <span>📥</span> Belum Dikerjakan
            </div>
            {pending.length + upcoming.length + overdue.length > 0 && (
              <span className={styles.panelCount}>
                {pending.length + upcoming.length + overdue.length}
              </span>
            )}
          </div>
          <div className={styles.panelBody}>
            {pending.length + upcoming.length + overdue.length === 0 ? (
              <div className={styles.panelEmpty}>
                <div className={styles.panelEmptyIcon}>✅</div>
                Semua sudah dikerjakan. Hebat!
              </div>
            ) : (
              [...overdue, ...upcoming, ...pending].slice(0, 8).map((p) => (
                <Link
                  key={p._id}
                  href="/murid/assesmen"
                  className={styles.panelItem}
                >
                  <div className={styles.panelItemIcon}>
                    {TYPE_INFO[p.type]?.icon || '📝'}
                  </div>
                  <div className={styles.panelItemContent}>
                    <div className={styles.panelItemTitle}>{p.title}</div>
                    <div className={styles.panelItemMeta}>
                      {TYPE_INFO[p.type]?.label || p.type}
                      {p.teacher?.subject && ` • ${p.teacher.subject}`}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Deadline Dekat */}
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <span>⏰</span> Deadline Dekat
            </div>
            {upcoming.length + overdue.length > 0 && (
              <span className={`${styles.panelCount} ${styles.panelCountWarning}`}>
                {upcoming.length + overdue.length}
              </span>
            )}
          </div>
          <div className={styles.panelBody}>
            {upcoming.length + overdue.length === 0 ? (
              <div className={styles.panelEmpty}>
                <div className={styles.panelEmptyIcon}>📅</div>
                Tidak ada deadline dalam waktu dekat.
              </div>
            ) : (
              [...overdue, ...upcoming].map((p) => {
                const isOverdue = overdue.some((o) => o._id === p._id);
                return (
                  <Link
                    key={p._id}
                    href="/murid/assesmen"
                    className={styles.panelItem}
                  >
                    <div
                      className={styles.panelItemIcon}
                      style={{
                        background: isOverdue ? '#fee2e2' : '#fef3c7',
                      }}
                    >
                      {isOverdue ? '⚠️' : '⏰'}
                    </div>
                    <div className={styles.panelItemContent}>
                      <div className={styles.panelItemTitle}>{p.title}</div>
                      <div
                        className={styles.panelItemMeta}
                        style={{ color: isOverdue ? '#dc2626' : undefined }}
                      >
                        {isOverdue ? 'Terlambat • ' : ''}
                        {new Date(p.deadline!).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}