// app/login/page.tsx
'use client';

import Image from 'next/image';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './login.module.css';

export default function LoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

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

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Login gagal');
        return;
      }

      if (!data.user) {
        setError('Data pengguna tidak ditemukan');
        return;
      }

      // Simpan data user ke localStorage agar sidebar dashboard bisa membacanya
      try {
        localStorage.setItem('user', JSON.stringify(data.user));
      } catch (err) {
        console.error('Gagal menyimpan user ke localStorage:', err);
      }

      // Redirect berdasarkan role
      switch (data.user.role) {
        case 'ADMIN':
          router.push('/admin');
          break;
        case 'GURU':
          router.push('/guru');
          break;
        case 'MURID':
          router.push('/murid');
          break;
        case 'WAKAKURI':
          router.push('/wakakur');
          break;
        case 'KEPSEK':
          router.push('/kepsek');
          break;
        default:
          setError('Role pengguna tidak dikenali');
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.loginPage}>
      {/* Tombol Ganti Tema */}
      <button
        type="button"
        onClick={toggleTheme}
        className={styles.themeToggle}
        title={theme === 'dark' ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode'}
      >
        <span className={styles.themeIcon}>{theme === 'dark' ? '' : ''}</span>
        <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
      </button>

      <div className={styles.loginWrapper}>
        {/* ============================================================
            LEFT SIDE – Video Background
        ============================================================ */}
        <section className={styles.loginVisual}>
          <video className={styles.bgVideo} autoPlay loop muted playsInline>
            <source src="/video/background.mp4" type="video/mp4" />
          </video>
          <div className={styles.overlay}></div>

          <div className={styles.visualHeader}>
            <div className={styles.visualBrand}>
              <div className={styles.visualLogo}>
                <Image
                  src="/logo-sekolah.png"
                  alt="Logo Sekolah"
                  width={56}
                  height={56}
                  priority
                />
              </div>
              <div>
                <h3>LMS Sekolah</h3>
                <span>Learning Management System</span>
              </div>
            </div>
          </div>

          <div className={styles.visualContent}>
            <div className={styles.smallLabel}>SMART EDUCATION PLATFORM</div>
            <h1>
              Belajar.
              <br />
              Berkembang.
              <br />
              <span>Berprestasi.</span>
            </h1>
            <p>
              Satu platform untuk mengelola pembelajaran, materi, tugas,
              dan perkembangan siswa.
            </p>
          </div>

          <div className={styles.visualFooter}>© 2026 LMS Sekolah</div>
        </section>

        {/* ============================================================
            RIGHT SIDE – Form Login
        ============================================================ */}
        <section className={styles.loginSection}>
          <div className={styles.loginForm}>
            <div className={styles.loginLogo}>
              <Image
                src="/logo-sekolah.png"
                alt="Logo Sekolah"
                width={76}
                height={76}
                priority
              />
            </div>

            <div className={styles.loginHeading}>
              <span className={styles.loginLabel}>LOGIN</span>
              <h2>Selamat datang</h2>
              <p>Masuk untuk melanjutkan ke LMS Sekolah.</p>
            </div>

            <form onSubmit={handleLogin}>
              {/* Username */}
              <div className={styles.field}>
                <label htmlFor="username">Username</label>
                <div className={styles.inputBox}>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <input
                    id="username"
                    type="text"
                    placeholder="Masukkan username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className={styles.field}>
                <div className={styles.labelRow}>
                  <label htmlFor="password">Password</label>
                  <button
                    type="button"
                    className={styles.forgot}
                    onClick={() =>
                      alert('Silakan hubungi administrator sekolah.')
                    }
                  >
                    Lupa password?
                  </button>
                </div>
                <div className={styles.inputBox}>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <rect x="4" y="10" width="16" height="11" rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className={styles.passwordToggle}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Sembunyikan' : 'Lihat'}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className={styles.loginError}>
                  <span>!</span>
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                className={styles.loginButton}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className={styles.spinner}></span>
                    Memproses...
                  </>
                ) : (
                  <>
                    Masuk
                    <span className={styles.buttonArrow}>→</span>
                  </>
                )}
              </button>
            </form>

            <div className={styles.security}>
              <span className={styles.securityDot}></span>
              Sistem LMS Sekolah
              <span className={styles.securitySeparator}>•</span>
              Secure Login
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}