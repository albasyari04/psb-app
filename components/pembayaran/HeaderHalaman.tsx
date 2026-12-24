'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

// Ukuran & warna disamakan dengan header halaman Status Pendaftaran
export const TINGGI_HEADER = 84

interface Props { judul: string; sub: string; href: string; gelap: boolean; isEn: boolean }

export function HeaderHalaman({ judul, sub, href, gelap, isEn }: Props) {
  const satuBaris = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } as const
  return (
    <header style={{ position: 'fixed', top: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 430, height: TINGGI_HEADER, zIndex: 40, background: gelap ? '#15201B' : '#FFFFFF', borderBottom: `1px solid ${gelap ? '#22332B' : '#E7EEE9'}`, padding: '0 16px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 12 }}>
      <Link href={href} aria-label={isEn ? 'Back' : 'Kembali'}
        style={{ width: 40, height: 40, minWidth: 40, borderRadius: '50%', background: gelap ? '#16302A' : '#E8F4EE', border: `1px solid ${gelap ? '#22443A' : '#CFE6DA'}`, boxShadow: gelap ? 'none' : '0 1px 2px rgba(15,107,74,.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: gelap ? '#4ADE98' : '#0F6B4A', textDecoration: 'none', flexShrink: 0 }}>
        <ArrowLeft size={18} strokeWidth={2.3} />
      </Link>
      <div style={{ minWidth: 0, flex: 1 }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: gelap ? '#EEF5F1' : '#14231C', lineHeight: 1.25, ...satuBaris }}>{judul}</h1>
        <p style={{ margin: '2px 0 0', fontSize: 13, fontWeight: 500, color: gelap ? '#8FA89B' : '#6B7F74', ...satuBaris }}>{sub}</p>
      </div>
    </header>
  )
}