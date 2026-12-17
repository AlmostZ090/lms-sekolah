'use client';

import { useEffect, useState } from 'react';
import styles from '../murid.module.css';

interface Material {
  _id: string;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  teacher: { username: string; subject?: string };
  createdAt: string;
}

export default function MateriMuridPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/murid/materi')
      .then((r) => r.json())
      .then((d) => { if (d.success) setMaterials(d.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className={styles.loading}><div className={styles.spinner}></div></div>;
  }

  return (
    <div>
      <h1 className={styles.pageTitle}>Materi Pembelajaran</h1>

      {materials.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyStateIcon}>📚</div>
          <div className={styles.emptyStateTitle}>Belum Ada Materi</div>
          <div className={styles.emptyStateText}>
            Guru belum mengupload materi untuk kelas Anda.
          </div>
        </div>
      ) : (
        <div className={styles.cardGrid}>
          {materials.map((m) => (
            <div key={m._id} className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardIcon}>📄</div>
                <div className={styles.cardHeaderText}>
                  <div className={styles.cardTitle}>{m.title}</div>
                  <div className={styles.cardSubtitle}>
                    {m.teacher?.username}
                    {m.teacher?.subject && ` • ${m.teacher.subject}`}
                  </div>
                </div>
              </div>
              <div className={styles.cardBody}>
                {m.description && (
                  <div className={styles.cardDescription}>{m.description}</div>
                )}
                <div className={styles.metaItem}>
                  📅 {new Date(m.createdAt).toLocaleDateString('id-ID', {
                    day: 'numeric', month: 'long', year: 'numeric',
                  })}
                </div>
              </div>
              <div className={styles.cardFooter}>
                <a
                  href={m.fileUrl}
                  target="_blank"
                  rel="noopener"
                  className={styles.btnPrimary}
                  download
                >
                   Download Materi
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}