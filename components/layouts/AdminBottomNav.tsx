'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useSettings } from '@/contexts/SettingsContext'
import styles from './AdminBottomNav.module.css'

// Isian ikon saat aktif
const fill = (active: boolean) => (active ? 'var(--nav-icon-fill)' : 'none')

// ── Types ─────────────────────────────────────────────────────────────────────
interface NavItem {
  href:      string
  labelKey:  'nav_beranda' | 'nav_pendaftar' | 'nav_pembayaran' | 'nav_laporan' | 'nav_profil'
  key:       string
  badge?:    number | null
  icon: (active: boolean) => ReactNode
}

/** Pembungkus SVG: warna mengikuti CSS lewat currentColor */
function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

// ── Nav items ─────────────────────────────────────────────────────────────────
const navItems: NavItem[] = [
  {
    href:     '/admin/dashboard',
    labelKey: 'nav_beranda',
    key:      'beranda',
    icon: (active) => (
      <Svg>
        {/* Atap dan dinding */}
        <path
          d="M10.9 3.1Q12 2.3 13.1 3.1L21.5 9.7C22.9 10.8 22.2 12.5 20.4 12.5V19C20.4 20.8 19.4 21.8 17.6 21.8H6.4C4.6 21.8 3.6 20.8 3.6 19V12.5C1.8 12.5 1.1 10.8 2.5 9.7Z"
          fill={fill(active)}
        />
        {/* Pintu */}
        <path
          d="M9.4 21.8V16.3C9.4 14.9 10.2 14.1 11.5 14.1H12.5C13.8 14.1 14.6 14.9 14.6 16.3V21.8"
          fill={active ? 'var(--nav-bg)' : 'none'}
        />
      </Svg>
    ),
  },
  {
    href:     '/admin/pendaftar',
    labelKey: 'nav_pendaftar',
    key:      'pendaftar',
    icon: (active) => (
      <Svg>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" fill={fill(active)} />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </Svg>
    ),
  },
  {
    href:     '/admin/pembayaran',
    labelKey: 'nav_pembayaran',
    key:      'pembayaran',
    icon: (active) => (
      <Svg>
        <path d="M17 6 14.3 3.6a1.6 1.6 0 0 0-2.1-.1L6 6" />
        <rect x="3" y="6" width="18" height="14" rx="3.5" fill={fill(active)} />
        <path d="M21 11h-4a2 2 0 0 0 0 4h4" />
        <circle cx="17.2" cy="13" r="0.7" fill="currentColor" stroke="none" />
      </Svg>
    ),
  },
  {
    href:     '/admin/laporan',
    labelKey: 'nav_laporan',
    key:      'laporan',
    icon: (active) => (
      <Svg>
        <path d="M3 3v16a2 2 0 0 0 2 2h16" />
        <rect x="7"  y="13" width="3" height="5"  rx="0.8" fill={fill(active)} />
        <rect x="12" y="8"  width="3" height="10" rx="0.8" fill={fill(active)} />
        <rect x="17" y="11" width="3" height="7"  rx="0.8" fill={fill(active)} />
      </Svg>
    ),
  },
  {
    href:     '/admin/profile',
    labelKey: 'nav_profil',
    key:      'profil',
    icon: (active) => (
      <Svg>
        <circle cx="12" cy="8" r="4" fill={fill(active)} />
        <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
      </Svg>
    ),
  },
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

// ── Props ─────────────────────────────────────────────────────────────────────
interface AdminBottomNavProps {
  /** Badge counts: key = nav key, value = count */
  badges?: Partial<Record<string, number>>
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function AdminBottomNav({ badges = {} }: AdminBottomNavProps) {
  const pathname = usePathname()
  const { t } = useSettings()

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

  const badgeOf     = (item: NavItem) => badges[item.key] ?? item.badge ?? 0
  const formatBadge = (count: number) => (count > 99 ? '99+' : count)

  return (
    <>
      <div className={styles.spacer} />

      <nav className={styles.nav} aria-label="Navigasi utama admin">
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
                {activeItem.icon(true)}
                {badgeOf(activeItem) > 0 && (
                  <span className={styles.badge}>{formatBadge(badgeOf(activeItem))}</span>
                )}
              </span>
            </span>
          )}

          <div className={styles.navInner}>
            {navItems.map((item, index) => {
              const isActive  = index === activeIndex
              const count     = badgeOf(item)
              const label     = t(item.labelKey)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={`${label}${count > 0 ? `, ${count} notifikasi` : ''}`}
                  onClick={(e) => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
                    if (pathname !== item.href) setClicked(index)
                  }}
                >
                  <span className={styles.iconWrap}>
                    {item.icon(false)}
                    {count > 0 && !isActive && (
                      <span className={styles.badge} aria-hidden="true">{formatBadge(count)}</span>
                    )}
                  </span>
                  <span className={styles.navLabel}>{label}</span>
                </Link>
              )
            })}
          </div>
        </div>
      </nav>
    </>
  )
}