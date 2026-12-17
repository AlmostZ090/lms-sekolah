// app/guru/kelas/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from '../guru.module.css';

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

interface HomeroomStats {
  totalStudents: number;
  totalAssessments: number;
  totalMateri: number;
  classAverage: number | null;
}

function getInitials(username: string): string {
  if (!username) return '?';
  const parts = username.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return username.slice(0, 2).toUpperCase();
}

export default function KelasGuruPage() {
  const [teachingClasses, setTeachingClasses] = useState<Kelas[]>([]);
  const [homeroomClass, setHomeroomClass] = useState<Kelas | null>(null);
  const [homeroomStats, setHomeroomStats] = useState<HomeroomStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/guru/kelas')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setTeachingClasses(d.data.teachingClasses || []);
          setHomeroomClass(d.data.homeroomClass || null);
          setHomeroomStats(d.data.homeroomStats || null);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <div>Memuat data kelas...</div>
      </div>
    );
  }

  return (
    <div>
      <h1 className={styles.pageTitle}>Kelas Saya</h1>

      {/* ============================================================
          WALI KELAS
      ============================================================ */}
      <h2 className={styles.sectionTitle}>
        <span>🏫</span> Wali Kelas
      </h2>

      {homeroomClass ? (
        <div className={styles.classGrid}>
          <Link
            href={`/guru/kelas/${homeroomClass._id}`}
            style={{ textDecoration: 'none', color: 'inherit', gridColumn: '1 / -1' }}
          >
            <div className={styles.homeroomCard}>
              <div className={styles.homeroomInner}>
                {/* ===== KOLOM KIRI: INFO & STATS ===== */}
                <div className={styles.homeroomLeft}>
                  <div className={styles.homeroomHeaderRow}>
                    <div className={styles.homeroomHeaderIcon}>🏫</div>
                    <div style={{ flex: 1 }}>
                      <div className={styles.homeroomTitle}>{homeroomClass.name}</div>
                      <div className={styles.homeroomSubtitle}>
                        {homeroomClass.grade} {homeroomClass.major}
                      </div>
                    </div>
                    <span className={styles.homeroomArrow}>→</span>
                  </div>

                  {/* Stats grid */}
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

                {/* ===== KOLOM KANAN: DAFTAR SISWA ===== */}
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
                            <div className={styles.studentName}>{s.username}</div>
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
      ) : (
        <div className={styles.emptyState}>
          <div className={styles.emptyStateIcon}>🏫</div>
          <div className={styles.emptyStateTitle}>Belum Jadi Wali Kelas</div>
          <div className={styles.emptyStateText}>
            Anda belum ditugaskan sebagai wali kelas. Hubungi admin untuk menugaskan Anda.
          </div>
        </div>
      )}

      {/* ============================================================
          KELAS YANG DIAJAR
      ============================================================ */}
      <h2 className={styles.sectionTitle}>
        <span>📚</span> Kelas yang Diajar
      </h2>

      {teachingClasses.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyStateIcon}>📚</div>
          <div className={styles.emptyStateTitle}>Belum Ada Kelas</div>
          <div className={styles.emptyStateText}>
            Anda belum memiliki jadwal mengajar. Hubungi admin untuk menambahkan jadwal.
          </div>
        </div>
      ) : (
        <div className={styles.classGrid}>
          {teachingClasses.map((k) => (
            <Link
              key={k._id}
              href={`/guru/kelas/${k._id}`}
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <div className={styles.classCard}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}>📖</div>
                  <div className={styles.cardHeaderText}>
                    <div className={styles.name}>{k.name}</div>
                    <div className={styles.cardSubtitle}>
                      {k.grade} {k.major}
                    </div>
                  </div>
                  <span style={{ fontSize: '1.2rem', color: '#8891a3' }}>→</span>
                </div>
                <div className={styles.cardMeta}>
                  <span className={styles.metaItem}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                    </svg>
                    {k.students?.length || 0} siswa
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}