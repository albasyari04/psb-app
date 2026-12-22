// File: app/(auth)/login/LoginForm.tsx
'use client'
import { useState, useMemo } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'

export default function LoginForm() {
  const router       = useRouter()
  const searchParams = useSearchParams()

  const [email, setEmail]                 = useState('')
  const [password, setPassword]           = useState('')
  const [loading, setLoading]             = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [formError, setFormError]         = useState('')
  const [showPass, setShowPass]           = useState(false)

  const authError = useMemo(() => {
    const e = searchParams.get('error')
    if (e === 'unauthorized' || e === 'Unauthorized')
      return 'Sesi Anda telah berakhir. Silakan login kembali.'
    if (e === 'OAuthAccountNotLinked')
      return 'Email ini sudah terdaftar dengan metode lain. Gunakan email & password.'
    if (e === 'OAuthCallback' || e === 'OAuthSignin')
      return 'Gagal login dengan Google. Silakan coba lagi.'
    if (e) return 'Terjadi kesalahan. Silakan login kembali.'
    return ''
  }, [searchParams])

  const error  = formError || authError
  const isBusy = loading || googleLoading

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    setFormError('')
    await signIn('google', { callbackUrl: '/' })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) { setFormError('Email dan password wajib diisi'); return }

    setLoading(true)
    setFormError('')

    const result = await signIn('credentials', { email, password, redirect: false })
    setLoading(false)

    if (result?.error) {
      setFormError('Email atau password salah. Silakan coba lagi.')
      return
    }

    const res     = await fetch('/api/auth/session')
    const session = await res.json()
    router.push(session?.user?.role === 'admin' ? '/admin/dashboard' : '/siswa/dashboard')
  }

  return (
    <div className="lgn-page">
      <div className="lgn-shell">

        {/* ── Hero ───────────────────────────────────────────────── */}
        <header className="lgn-hero">
          <div className="lgn-hero-img-wrap">
            <Image
              src="/image/render-gedung.png.png"
              alt="Gedung Pondok Pesantren Al-Istiqomah"
              fill
              sizes="(max-width: 440px) 100vw, 440px"
              className="lgn-hero-img"
              priority
            />
          </div>
          <div className="lgn-hero-overlay" />

          <div className="lgn-hero-content">
            <div className="lgn-logo-wrap">
              <Image
                src="/image/logo.png"
                alt="Logo Al-Istiqomah"
                width={68}
                height={68}
                className="lgn-logo-img"
                priority
              />
            </div>
            <h1 className="lgn-hero-title">PSMB</h1>
            <p className="lgn-hero-subtitle">
              Penerimaan Santri Baru Pondok Pesantren{'\u00A0'}Al-Istiqomah
            </p>
          </div>
        </header>

        {/* ── Form ───────────────────────────────────────────────── */}
        <main className="lgn-card">
          <h2 className="lgn-card-title">Welcome Back</h2>
          <p className="lgn-card-sub">Masuk untuk melanjutkan</p>

          <form onSubmit={handleSubmit} className="lgn-form">

            {error && (
              <div className="lgn-error" role="alert">
                <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" className="lgn-error-icon">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
                </svg>
                <span>{error}</span>
              </div>
            )}

            {/* Email */}
            <div className="lgn-input-wrap">
              <span className="lgn-input-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="4"/>
                  <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>
                </svg>
              </span>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Alamat email"
                aria-label="Alamat email"
                className="lgn-input"
                autoComplete="email"
                disabled={isBusy}
              />
            </div>

            {/* Password */}
            <div className="lgn-input-wrap">
              <span className="lgn-input-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="10" width="16" height="11" rx="3"/>
                  <path d="M8 10V7a4 4 0 0 1 8 0v3"/>
                  <line x1="12" y1="14.5" x2="12" y2="17"/>
                </svg>
              </span>
              <input
                id="password"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                aria-label="Password"
                className="lgn-input lgn-input-pass"
                autoComplete="current-password"
                disabled={isBusy}
              />
              <button
                type="button"
                onClick={() => setShowPass(v => !v)}
                className="lgn-eye-btn"
                aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/>
                  <circle cx="12" cy="12" r="3"/>
                  {!showPass && <line x1="4" y1="3" x2="20" y2="21"/>}
                </svg>
              </button>
            </div>

            {/* Tombol Log In */}
            <button type="submit" disabled={isBusy} className="lgn-btn">
              {loading ? (
                <span className="lgn-btn-label">
                  <span className="lgn-spinner" />
                  Masuk...
                </span>
              ) : (
                <>
                  <span className="lgn-btn-label">Log In</span>
                  <span className="lgn-btn-arrow" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="4" y1="12" x2="20" y2="12"/>
                      <polyline points="13,5 20,12 13,19"/>
                    </svg>
                  </span>
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="lgn-divider">
            <span className="lgn-divider-line" />
            <span className="lgn-divider-text">ATAU MASUK DENGAN</span>
            <span className="lgn-divider-line" />
          </div>

          {/* Google */}
          <div className="lgn-social">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isBusy}
              className="lgn-google-btn"
              aria-label="Masuk dengan Google"
            >
              {googleLoading ? (
                <span className="lgn-spinner lgn-spinner-dark" />
              ) : (
                <svg className="lgn-google-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
              )}
            </button>
          </div>

          {/* Footer */}
          <footer className="lgn-footer">
            <p className="lgn-footer-text">
              Belum punya akun?{' '}
              <a href="/register" className="lgn-footer-link">Daftar di sini</a>
            </p>
            <p className="lgn-tagline">Belajar • Beradab • Berkah</p>
          </footer>
        </main>
      </div>
    </div>
  )
}