// app/guru/kelas/[id]/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './detail.module.css';

interface StudentStat {
  _id: string;
  username: string;
  email: string;
  totalAssessments: number;
  submittedCount: number;
  gradedCount: number;
  average: number | null;
  onTimeCount: number;
  onTimeTotal: number;
  onTimePercent: number | null;
  tugas: { total: number; done: number; average: number | null };
  kuis: { total: number; done: number; average: number | null };
  ujian: { total: number; done: number; average: number | null };
  project: { total: number; done: number; average: number | null };
}

interface KelasDetail {
  _id: string;
  name: string;
  grade: string;
  major: string;
  academicYear: string;
  homeroomTeacher?: { username: string; email: string; subject?: string };
}

interface Summary {
  totalStudents: number;
  totalAssessments: number;
  totalMateri: number;
  classAverage: number | null;
  totalSubmissions: number;
  totalPossibleSubmissions: number;
  completionRate: number;
}

// Warna badge berdasarkan nilai
function getGradeColor(value: number | null): string {
  if (value === null) return '#8891a3';
  if (value >= 85) return '#059669';
  if (value >= 70) return '#2563eb';
  if (value >= 60) return '#d97706';
  return '#dc2626';
}

function getInitials(username: string): string {
  if (!username) return '?';
  const parts = username.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return username.slice(0, 2).toUpperCase();
}

export default function DetailKelasPage() {
  const params = useParams();
  const router = useRouter();
  const kelasId = params.id as string;

  const [kelas, setKelas] = useState<KelasDetail | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [students, setStudents] = useState<StudentStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'average' | 'onTime'>('name');

  useEffect(() => {
    fetch(`/api/guru/kelas/${kelasId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setKelas(d.data.class);
          setSummary(d.data.summary);
          setStudents(d.data.students);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [kelasId]);

  // Filter & sort
  const filtered = students.filter((s) =>
    s.username.toLowerCase().includes(search.toLowerCase())
  );

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'average') {
      return (b.average ?? -1) - (a.average ?? -1);
    }
    if (sortBy === 'onTime') {
      return (b.onTimePercent ?? -1) - (a.onTimePercent ?? -1);
    }
    return a.username.localeCompare(b.username);
  });

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <div>Memuat data kelas...</div>
      </div>
    );
  }

  if (!kelas) {
    return (
      <div className={styles.emptyState}>
        <div style={{ fontSize: '3rem' }}>❌</div>
        <div className={styles.emptyStateTitle}>Kelas Tidak Ditemukan</div>
        <Link href="/guru/kelas" className={styles.backLink}>← Kembali ke Kelas</Link>
      </div>
    );
  }

  return (
    <div>
      {/* Breadcrumb */}
      <div className={styles.breadcrumb}>
        <Link href="/guru/kelas" className={styles.breadcrumbLink}>
          ← Kelas Saya
        </Link>
        <span className={styles.breadcrumbSep}>/</span>
        <span className={styles.breadcrumbCurrent}>{kelas.name}</span>
      </div>

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerIcon}>🏫</div>
        <div className={styles.headerText}>
          <h1 className={styles.headerTitle}>{kelas.name}</h1>
          <div className={styles.headerSubtitle}>
            {kelas.grade} {kelas.major} • {kelas.academicYear}
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className={styles.summaryGrid}>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>👥</div>
            <div className={styles.summaryInfo}>
              <div className={styles.summaryLabel}>Total Siswa</div>
              <div className={styles.summaryValue}>{summary.totalStudents}</div>
            </div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>📝</div>
            <div className={styles.summaryInfo}>
              <div className={styles.summaryLabel}>Assesmen</div>
              <div className={styles.summaryValue}>{summary.totalAssessments}</div>
            </div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>📚</div>
            <div className={styles.summaryInfo}>
              <div className={styles.summaryLabel}>Materi</div>
              <div className={styles.summaryValue}>{summary.totalMateri}</div>
            </div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>⭐</div>
            <div className={styles.summaryInfo}>
              <div className={styles.summaryLabel}>Rata-rata Kelas</div>
              <div
                className={styles.summaryValue}
                style={{ color: getGradeColor(summary.classAverage) }}
              >
                {summary.classAverage ?? '-'}
              </div>
            </div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>✅</div>
            <div className={styles.summaryInfo}>
              <div className={styles.summaryLabel}>Penyelesaian</div>
              <div className={styles.summaryValue}>{summary.completionRate}%</div>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.searchWrapper}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Cari siswa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button className={styles.searchClear} onClick={() => setSearch('')}>×</button>
          )}
        </div>

        <div className={styles.sortWrapper}>
          <label>Urutkan:</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className={styles.sortSelect}
          >
            <option value="name">Nama (A-Z)</option>
            <option value="average">Nilai Tertinggi</option>
            <option value="onTime">Paling Tepat Waktu</option>
          </select>
        </div>
      </div>

      {/* Tabel Siswa */}
      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Siswa</th>
              <th className={styles.centerCell}>Tugas</th>
              <th className={styles.centerCell}>Kuis</th>
              <th className={styles.centerCell}>Ujian</th>
              <th className={styles.centerCell}>Project</th>
              <th className={styles.centerCell}>Rata-rata</th>
              <th className={styles.centerCell}>Tepat Waktu</th>
              <th className={styles.centerCell}>Progress</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((s) => (
              <tr key={s._id}>
                <td>
                  <div className={styles.studentCell}>
                    <div className={styles.studentAvatar}>
                      {getInitials(s.username)}
                    </div>
                    <div>
                      <div className={styles.studentName}>{s.username}</div>
                      <div className={styles.studentEmail}>{s.email}</div>
                    </div>
                  </div>
                </td>
                <td className={styles.centerCell}>
                  <GradeBadge done={s.tugas.done} total={s.tugas.total} avg={s.tugas.average} />
                </td>
                <td className={styles.centerCell}>
                  <GradeBadge done={s.kuis.done} total={s.kuis.total} avg={s.kuis.average} />
                </td>
                <td className={styles.centerCell}>
                  <GradeBadge done={s.ujian.done} total={s.ujian.total} avg={s.ujian.average} />
                </td>
                <td className={styles.centerCell}>
                  <GradeBadge done={s.project.done} total={s.project.total} avg={s.project.average} />
                </td>
                <td className={styles.centerCell}>
                  <span
                    className={styles.avgBadge}
                    style={{
                      background: `${getGradeColor(s.average)}15`,
                      color: getGradeColor(s.average),
                    }}
                  >
                    {s.average !== null ? s.average : '-'}
                  </span>
                </td>
                <td className={styles.centerCell}>
                  {s.onTimePercent !== null ? (
                    <div className={styles.onTimeBar}>
                      <div
                        className={styles.onTimeFill}
                        style={{
                          width: `${s.onTimePercent}%`,
                          background:
                            s.onTimePercent >= 80
                              ? '#059669'
                              : s.onTimePercent >= 60
                              ? '#d97706'
                              : '#dc2626',
                        }}
                      />
                      <span className={styles.onTimeText}>{s.onTimePercent}%</span>
                    </div>
                  ) : (
                    <span style={{ color: '#8891a3' }}>-</span>
                  )}
                </td>
                <td className={styles.centerCell}>
                  <div className={styles.progressText}>
                    {s.submittedCount}/{s.totalAssessments}
                  </div>
                  <div className={styles.miniProgress}>
                    <div
                      className={styles.miniProgressFill}
                      style={{
                        width: `${
                          s.totalAssessments > 0
                            ? (s.submittedCount / s.totalAssessments) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={8} className={styles.emptyCell}>
                  {search ? `Tidak ada siswa cocok dengan "${search}"` : 'Belum ada siswa'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className={styles.legend}>
        <div className={styles.legendItem}>
          <span className={styles.legendColor} style={{ background: '#059669' }}></span>
          ≥ 85 (Sangat Baik)
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendColor} style={{ background: '#2563eb' }}></span>
          70-84 (Baik)
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendColor} style={{ background: '#d97706' }}></span>
          60-69 (Cukup)
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendColor} style={{ background: '#dc2626' }}></span>
          &lt; 60 (Perlu Perbaikan)
        </div>
      </div>
    </div>
  );
}

// ===== Sub-component: Badge nilai per tipe =====
function GradeBadge({
  done,
  total,
  avg,
}: {
  done: number;
  total: number;
  avg: number | null;
}) {
  if (total === 0) {
    return <span style={{ color: '#8891a3', fontSize: '0.85rem' }}>-</span>;
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <span
        style={{
          fontWeight: 700,
          fontSize: '0.9rem',
          color: getGradeColor(avg),
        }}
      >
        {avg !== null ? avg : '-'}
      </span>
      <span style={{ fontSize: '0.7rem', color: '#8891a3' }}>
        {done}/{total}
      </span>
    </div>
  );
}