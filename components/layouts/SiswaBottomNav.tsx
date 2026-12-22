'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import type { ReactElement } from 'react'
import { supabase } from '@/lib/supabase'
import { useSession } from 'next-auth/react'
import styles from './SiswaBottomNav.module.css'

/* ════════════════════════════════════════════════════════════════
   ICON SET — duotone konsisten (24×24, rounded stroke)
   - Warna diwarisi dari CSS lewat currentColor, jadi light/dark mode
     dan tema cukup diatur di SiswaBottomNav.module.css.
   - Saat aktif: stroke sedikit lebih tebal + isian lembut (duotone).
   ════════════════════════════════════════════════════════════════ */
interface IconProps { active: boolean }

function IconSvg({ active, children }: IconProps & { children: ReactElement | ReactElement[] }) {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

// Isian duotone: transparan saat non-aktif, lembut saat aktif
const tone = (active: boolean) => ({ fill: 'currentColor', fillOpacity: active ? 0.35 : 0 })

/* Beranda — rumah dengan ujung atap membulat dan pintu melengkung */
function IconHome({ active }: IconProps) {
  return (
    <IconSvg active={active}>
      {/* Atap dan dinding */}
      <path
        d="M10.9 3.1Q12 2.3 13.1 3.1L21.5 9.7C22.9 10.8 22.2 12.5 20.4 12.5V19C20.4 20.8 19.4 21.8 17.6 21.8H6.4C4.6 21.8 3.6 20.8 3.6 19V12.5C1.8 12.5 1.1 10.8 2.5 9.7Z"
        fill={active ? 'var(--nav-icon-fill)' : 'none'}
      />
      {/* Pintu */}
      <path
        d="M9.4 21.8V16.3C9.4 14.9 10.2 14.1 11.5 14.1H12.5C13.8 14.1 14.6 14.9 14.6 16.3V21.8"
        fill={active ? 'var(--nav-bg)' : 'none'}
      />
    </IconSvg>
  )
}

/* Daftar — papan formulir dengan centang */
function IconRegister({ active }: IconProps) {
  return (
    <IconSvg active={active}>
      <rect x="4.5" y="4" width="15" height="17" rx="3" {...tone(active)} />
      <path d="M9 4V3.5A1.5 1.5 0 0 1 10.5 2h3A1.5 1.5 0 0 1 15 3.5V4" />
      <path d="m8.8 13.2 2.2 2.2 4.2-4.4" />
    </IconSvg>
  )
}

/* Bayar — dompet dengan kartu */
function IconPay({ active }: IconProps) {
  return (
    <IconSvg active={active}>
      <rect x="2.5" y="5.5" width="19" height="14" rx="3" {...tone(active)} />
      <path d="M2.5 10h19" />
      <path d="M6.5 15h3.5" />
      <path d="M16.5 15h1" />
    </IconSvg>
  )
}

/* Status — grafik batang */
function IconStatus({ active }: IconProps) {
  return (
    <IconSvg active={active}>
      <rect x="3.5" y="12" width="4.5" height="8.5" rx="1.5" {...tone(active)} />
      <rect x="9.75" y="4" width="4.5" height="16.5" rx="1.5" {...tone(active)} />
      <rect x="16" y="8.5" width="4.5" height="12" rx="1.5" {...tone(active)} />
    </IconSvg>
  )
}

/* Profil — kepala dan bahu */
function IconProfile({ active }: IconProps) {
  return (
    <IconSvg active={active}>
      <circle cx="12" cy="7.5" r="4" {...tone(active)} />
      <path d="M4 21v-.5a8 8 0 0 1 16 0v.5z" {...tone(active)} />
    </IconSvg>
  )
}

/* ════════════════════════════════════════════════════════════════
   NAV ITEMS
   ════════════════════════════════════════════════════════════════ */
interface NavItem {
  href  : string
  label : string
  key   : 'beranda' | 'daftar' | 'pembayaran' | 'status' | 'profil'
  Icon  : (props: IconProps) => ReactElement
}

const navItems: readonly NavItem[] = [
  { href: '/siswa/dashboard',   label: 'Beranda', key: 'beranda',    Icon: IconHome },
  { href: '/siswa/pendaftaran', label: 'Daftar',  key: 'daftar',     Icon: IconRegister },
  { href: '/siswa/pembayaran',  label: 'Bayar',   key: 'pembayaran', Icon: IconPay },
  { href: '/siswa/status',      label: 'Status',  key: 'status',     Icon: IconStatus },
  { href: '/siswa/profile',     label: 'Profil',  key: 'profil',     Icon: IconProfile },
]

/* ════════════════════════════════════════════════════════════════
   BENTUK BAR + LEKUKAN
   ════════════════════════════════════════════════════════════════ */
const BAR_H    = 68   // tinggi bar (px)
const SIDE_PAD = 20   // jarak item pertama/terakhir dari tepi bar
const CORNER   = 20   // radius sudut bar
const NOTCH_W  = 48   // setengah lebar lekukan
const NOTCH_R  = 36   // kedalaman lekukan

function barPath(width: number, cx: number | null) {
  const w = width, h = BAR_H, r = CORNER
  const left  = cx === null ? r : Math.max(4, Math.min(r, cx - NOTCH_W))
  const right = cx === null ? r : Math.max(4, Math.min(r, w - cx - NOTCH_W))

  const notch = cx === null ? '' : [
    `L ${cx - NOTCH_W} 0`,
    `C ${cx - 40} 0 ${cx - 36.5} 5.6 ${cx - 33.6} 13`,
    `A ${NOTCH_R} ${NOTCH_R} 0 0 0 ${cx + 33.6} 13`,
    `C ${cx + 36.5} 5.6 ${cx + 40} 0 ${cx + NOTCH_W} 0`,
  ].join(' ')

  return [
    `M 0 ${left}`,
    `Q 0 0 ${left} 0`,
    notch,
    `L ${w - right} 0`,
    `Q ${w} 0 ${w} ${right}`,
    `L ${w} ${h - r}`,
    `Q ${w} ${h} ${w - r} ${h}`,
    `L ${r} ${h}`,
    `Q 0 ${h} 0 ${h - r}`,
    'Z',
  ].join(' ')
}

/* Menggeser posisi lekukan secara halus menuju target */
function useSlide(target: number | null) {
  const [value, setValue] = useState<number | null>(target)
  const current = useRef<number | null>(target)

  useEffect(() => {
    const from   = current.current
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const instant = from === null || target === null || reduce
    const start = performance.now()
    let frame = 0

    const step = (now: number) => {
      const t = instant ? 1 : Math.min(1, Math.max(0, (now - start) / 420))
      const eased = 1 - Math.pow(1 - t, 3)
      const next = from === null || target === null ? target : from + (target - from) * eased
      current.current = next
      setValue(next)
      if (t < 1) frame = requestAnimationFrame(step)
    }

    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return value
}

/* ════════════════════════════════════════════════════════════════
   COMPONENT
   ════════════════════════════════════════════════════════════════ */
export default function SiswaBottomNav() {
  const pathname          = usePathname()
  const { data: session } = useSession()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const uid = session?.user?.id
    if (!uid) return

    const fetchUnread = async () => {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', uid)
        .eq('is_read', false)
      setUnreadCount(count ?? 0)
    }

    void fetchUnread()

    const channel = supabase
      .channel(`nav-notif-${uid}`)
      .on(
        'postgres_changes',
        {
          event:  '*',
          schema: 'public',
          table:  'notifications',
          filter: `user_id=eq.${uid}`,
        },
        () => { void fetchUnread() }
      )
      .subscribe()

    return () => { void supabase.removeChannel(channel) }
  }, [session?.user?.id])

  /* Lebar bar diukur agar lekukan pas di semua ukuran layar */
  const barRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = barRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  /* Menu yang baru diklik langsung aktif, tanpa menunggu halaman selesai dimuat */
  const [clicked, setClicked]   = useState<number | null>(null)
  const [prevPath, setPrevPath] = useState(pathname)

  if (prevPath !== pathname) {
    setPrevPath(pathname)
    setClicked(null)
  }

  const routeIndex = navItems.findIndex(
    (item) =>
      pathname === item.href ||
      (item.key !== 'beranda' && pathname.startsWith(item.href))
  )
  const activeIndex = clicked ?? routeIndex
  const activeItem  = activeIndex >= 0 ? navItems[activeIndex] : null

  const itemWidth = (width - SIDE_PAD * 2) / navItems.length
  const target =
    width > 0 && activeIndex >= 0
      ? SIDE_PAD + itemWidth * (activeIndex + 0.5)
      : null
  const cx = useSlide(target)

  const badgeText = unreadCount > 99 ? '99+' : unreadCount

  return (
    <>
      <div className={styles.spacer} />

      <nav className={styles.nav} aria-label="Navigasi utama siswa">
        <div className={styles.bar} ref={barRef}>
          {/* Latar bar dengan lekukan */}
          {width > 0 && (
            <svg
              className={styles.barShape}
              width={width}
              height={BAR_H}
              viewBox={`0 0 ${width} ${BAR_H}`}
              aria-hidden="true"
            >
              <path d={barPath(width, cx)} />
            </svg>
          )}

          {/* Lingkaran melayang */}
          {activeItem && cx !== null && (
            <span
              className={styles.bubble}
              style={{ transform: `translateX(${cx}px)` }}
              aria-hidden="true"
            >
              {/* key membuat animasi "pop" diputar ulang setiap ganti menu */}
              <span key={activeItem.key} className={styles.bubbleIcon}>
                <activeItem.Icon active />
                {activeItem.key === 'beranda' && unreadCount > 0 && (
                  <span className={styles.badge}>{badgeText}</span>
                )}
              </span>
            </span>
          )}

          <div className={styles.navInner}>
            {navItems.map((item, index) => {
              const isActive  = index === activeIndex
              const showBadge = item.key === 'beranda' && unreadCount > 0

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={`${item.label}${showBadge ? `, ${unreadCount} notifikasi` : ''}`}
                  onClick={(e) => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
                    if (pathname !== item.href) setClicked(index)
                  }}
                >
                  <span className={styles.iconWrap}>
                    <item.Icon active={false} />
                    {showBadge && !isActive && (
                      <span className={styles.badge} aria-hidden="true">{badgeText}</span>
                    )}
                  </span>
                  <span className={styles.navLabel}>{item.label}</span>
                </Link>
              )
            })}
          </div>
        </div>
      </nav>
    </>
  )
}