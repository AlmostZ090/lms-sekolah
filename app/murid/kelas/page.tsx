// app/murid/kelas/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../murid.module.css';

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
  academicYear: string;
  homeroomTeacher?: { _id: string; username: string; email: string; subject?: string };
  totalStudents: number;
  classmates: Student[];
}

interface ClassStats {
  totalMateri: number;
  totalAssessments: number;
  totalStudents: number;
}

interface Activity {
  _id: string;
  kind: 'MATERI' | 'ASSESMEN';
  type?: string;
  title: string;
  description: string;
  createdAt: string;
  deadline?: string;
  teacher: { username: string; subject?: string };
  fileUrl?: string;
  fileName?: string;
}

interface SelfInfo {
  _id: string;
  username: string;
  email: string;
}

const TYPE_INFO: Record<string, { label: string; icon: string; tagClass: string; iconClass: string }> = {
  KUIS: { label: 'Kuis', icon: '❓', tagClass: 'activityItemTagKuis', iconClass: 'activityItemIconKuis' },
  UJIAN: { label: 'Ujian', icon: '📋', tagClass: 'activityItemTagUjian', iconClass: 'activityItemIconUjian' },
  TUGAS: { label: 'Tugas', icon: '📝', tagClass: 'activityItemTagTugas', iconClass: 'activityItemIconTugas' },
  PROJECT: { label: 'Project', icon: '🎨', tagClass: 'activityItemTagProject', iconClass: 'activityItemIconProject' },
};

function getInitials(username: string): string {
  if (!username) return '?';
  const parts = username.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return username.slice(0, 2).toUpperCase();
}

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Baru saja';
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function isNew(dateStr: string): boolean {
  const diff = Date.now() - new Date(dateStr).getTime();
  return diff < 3 * 24 * 60 * 60 * 1000; // 3 hari
}

export default function KelasMuridPage() {
  const [kelas, setKelas] = useState<Kelas | null>(null);
  const [stats, setStats] = useState<ClassStats | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selfInfo, setSelfInfo] = useState<SelfInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const u = localStorage.getItem('user');
      if (u) setSelfInfo(JSON.parse(u));
    } catch {}

    fetch('/api/murid/kelas')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setKelas(d.data.class);
          setStats(d.data.stats);
          setActivities(d.data.activities || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
      </div>
    );
  }

  if (!kelas) {
    return (
      <div>
        <h1 className={styles.pageTitle}>Kelas Saya</h1>
        <div className={styles.emptyState}>
          <div className={styles.emptyStateIcon}>🏫</div>
          <div className={styles.emptyStateTitle}>Belum Ada Kelas</div>
          <div className={styles.emptyStateText}>
            Anda belum terdaftar di kelas manapun. Hubungi admin sekolah.
          </div>
        </div>
      </div>
    );
  }

  const totalClassmates = kelas.totalStudents;

  return (
    <div>
      <h1 className={styles.pageTitle}>Kelas Saya</h1>

      {/* ============================================================
          HERO KELAS
      ============================================================ */}
      <div className={styles.classHero}>
        <div className={styles.classHeroContent}>
          <div className={styles.classHeroIcon}>🏫</div>
          <div className={styles.classHeroText}>
            <div className={styles.classHeroTitle}>{kelas.name}</div>
            <div className={styles.classHeroSubtitle}>
              <span>🎓 {kelas.grade} {kelas.major}</span>
              <span>📅 Tahun Ajaran {kelas.academicYear}</span>
            </div>
          </div>
        </div>

        <div className={styles.classHeroStats}>
          <div className={styles.classHeroStat}>
            <div className={styles.classHeroStatIcon}>👥</div>
            <div className={styles.classHeroStatValue}>{stats?.totalStudents || 0}</div>
            <div className={styles.classHeroStatLabel}>Siswa</div>
          </div>
          <div className={styles.classHeroStat}>
            <div className={styles.classHeroStatIcon}>📚</div>
            <div className={styles.classHeroStatValue}>{stats?.totalMateri || 0}</div>
            <div className={styles.classHeroStatLabel}>Materi</div>
          </div>
          <div className={styles.classHeroStat}>
            <div className={styles.classHeroStatIcon}>📝</div>
            <div className={styles.classHeroStatValue}>{stats?.totalAssessments || 0}</div>
            <div className={styles.classHeroStatLabel}>Assesmen</div>
          </div>
          {/* KARTU RATA-RATA KELAS SUDAH DIHAPUS */}
        </div>
      </div>

      {/* ============================================================
          WALI KELAS
      ============================================================ */}
      {kelas.homeroomTeacher && (
        <div className={styles.waliKelasCard}>
          <div className={styles.waliKelasContent}>
            <div className={styles.waliKelasAvatar}>
              {getInitials(kelas.homeroomTeacher.username)}
            </div>
            <div className={styles.waliKelasInfo}>
              <div className={styles.waliKelasLabel}>Wali Kelas</div>
              <div className={styles.waliKelasName}>{kelas.homeroomTeacher.username}</div>
              <div className={styles.waliKelasMeta}>
                {kelas.homeroomTeacher.subject && (
                  <span>📖 {kelas.homeroomTeacher.subject}</span>
                )}
                {kelas.homeroomTeacher.email && (
                  <span>✉️ {kelas.homeroomTeacher.email}</span>
                )}
              </div>
            </div>
            <span className={styles.waliKelasBadge}>★ Wali Kelas</span>
          </div>
        </div>
      )}

      {/* ============================================================
          📢 AKTIVITAS TERBARU DI KELAS
      ============================================================ */}
      <div className={styles.activityFeedCard}>
        <div className={styles.activityFeedHeader}>
          <div className={styles.activityFeedTitle}>
            <span>📢</span> Aktivitas Terbaru di Kelas
          </div>
        </div>
        <div className={styles.activityFeedBody}>
          {activities.length === 0 ? (
            <div className={styles.activityFeedEmpty}>
              <div className={styles.activityFeedEmptyIcon}>📭</div>
              Belum ada aktivitas dari guru.
            </div>
          ) : (
            activities.map((a) => {
              const isNewItem = isNew(a.createdAt);
              if (a.kind === 'MATERI') {
                return (
                  <a
                    key={a._id}
                    href={a.fileUrl}
                    target="_blank"
                    rel="noopener"
                    className={`${styles.activityItem} ${
                      isNewItem ? styles.activityItemNew : ''
                    }`}
                  >
                    <div
                      className={`${styles.activityItemIcon} ${styles.activityItemIconMateri}`}
                    >
                      📚
                    </div>
                    <div className={styles.activityItemContent}>
                      <div className={styles.activityItemTop}>
                        <span className={`${styles.activityItemTag} ${styles.activityItemTagMateri}`}>
                          Materi Baru
                        </span>
                      </div>
                      <div className={styles.activityItemTitle}>{a.title}</div>
                      <div className={styles.activityItemMeta}>
                        <span>👨‍🏫 {a.teacher?.username}</span>
                        <span>🕒 {timeAgo(a.createdAt)}</span>
                      </div>
                    </div>
                    {isNewItem && <span className={styles.activityItemNewBadge}>Baru</span>}
                  </a>
                );
              }

              // Assesmen
              const info = TYPE_INFO[a.type || 'TUGAS'];
              return (
                <a
                  key={a._id}
                  href="/murid/assesmen"
                  className={`${styles.activityItem} ${
                    isNewItem ? styles.activityItemNew : ''
                  }`}
                >
                  <div className={`${styles.activityItemIcon} ${styles[info.iconClass]}`}>
                    {info.icon}
                  </div>
                  <div className={styles.activityItemContent}>
                    <div className={styles.activityItemTop}>
                      <span className={`${styles.activityItemTag} ${styles[info.tagClass]}`}>
                        {info.label} Baru
                      </span>
                    </div>
                    <div className={styles.activityItemTitle}>{a.title}</div>
                    <div className={styles.activityItemMeta}>
                      <span>👨‍🏫 {a.teacher?.username}</span>
                      {a.deadline && (
                        <span>
                          ⏰ {new Date(a.deadline).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      )}
                      <span>🕒 {timeAgo(a.createdAt)}</span>
                    </div>
                  </div>
                  {isNewItem && <span className={styles.activityItemNewBadge}>Baru</span>}
                </a>
              );
            })
          )}
        </div>
      </div>

      {/* BAGIAN PERBANDINGAN NILAI SUDAH DIHAPUS TOTAL */}

      {/* ============================================================
          TEMAN SEKELAS
      ============================================================ */}
      <div className={styles.classmatesCard}>
        <div className={styles.classmatesHeader}>
          <div className={styles.classmatesTitle}>
            <span>👥</span> Teman Sekelas
          </div>
          <span className={styles.classmatesCount}>{totalClassmates} siswa</span>
        </div>

        {!kelas.classmates || kelas.classmates.length === 0 ? (
          <div className={styles.classmatesEmpty}>
            <div className={styles.classmatesEmptyIcon}>👤</div>
            Anda satu-satunya siswa di kelas ini.
          </div>
        ) : (
          <div className={styles.classmatesBody}>
            {selfInfo && (
              <div className={`${styles.classmateItem} ${styles.classmateItemSelf}`}>
                <div className={styles.classmateAvatar}>
                  {getInitials(selfInfo.username)}
                </div>
                <div className={styles.classmateInfo}>
                  <div className={styles.classmateName}>{selfInfo.username}</div>
                  <div className={styles.classmateEmail}>{selfInfo.email || 'Anda'}</div>
                </div>
                <span className={styles.classmateSelfTag}>Anda</span>
              </div>
            )}

            {kelas.classmates.map((c) => (
              <div key={c._id} className={styles.classmateItem}>
                <div className={styles.classmateAvatar}>{getInitials(c.username)}</div>
                <div className={styles.classmateInfo}>
                  <div className={styles.classmateName}>{c.username}</div>
                  <div className={styles.classmateEmail}>{c.email}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}