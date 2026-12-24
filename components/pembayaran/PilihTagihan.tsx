'use client'

import { useRef, useState } from 'react'
import { Check, ChevronDown, ReceiptText, X } from 'lucide-react'
import { BIAYA } from './biaya'
import { palet, rupiah } from './kartu'

interface Props {
  value: number
  onChange: (no: number) => void
  disabled?: boolean
  gelap: boolean
  isEn: boolean
}

const KATEGORI = Array.from(new Set(BIAYA.map((b) => b.kategori)))

export function PilihTagihan({ value, onChange, disabled, gelap, isEn }: Props) {
  const c = palet(gelap)
  const ref = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState(KATEGORI[0])
  const item = BIAYA.find((b) => b.no === value)
  const judul = isEn ? 'Choose a bill' : 'Pilih tagihan'

  const buka = () => {
    if (item) setTab(item.kategori)
    ref.current?.showModal()
  }
  const tutup = () => ref.current?.close()

  return (
    <>
      <button type="button" className="pt-pemicu" onClick={buka} disabled={disabled} aria-haspopup="dialog">
        <span className="pt-ikon"><ReceiptText size={18} /></span>
        <span className="pt-teks">
          <b>{item ? item.jenis : judul}</b>
          <small>{item ? rupiah(item.nominal) : isEn ? 'Tap to see the list' : 'Ketuk untuk melihat daftar'}</small>
        </span>
        <span className="pt-panah"><ChevronDown size={18} strokeWidth={2.5} /></span>
      </button>

      {/* klik area gelap untuk menutup */}
      <dialog ref={ref} className="pt-lembar" aria-label={judul} onClick={(e) => e.target === e.currentTarget && tutup()}>
        <div className="pt-isi">
          <div className="pt-kepala">
            <h2>{judul}</h2>
            <button type="button" onClick={tutup} aria-label={isEn ? 'Close' : 'Tutup'}><X size={18} /></button>
          </div>
          <div className="pt-tab">
            {KATEGORI.map((k) => (
              <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{k}</button>
            ))}
          </div>
          <ul>
            {BIAYA.filter((b) => b.kategori === tab).map((b) => (
              <li key={b.no}>
                <button type="button" aria-pressed={value === b.no} onClick={() => { onChange(b.no); tutup() }}>
                  <span className="pt-teks"><b>{b.jenis}</b><small>{rupiah(b.nominal)}</small></span>
                  <span className="pt-cek">{value === b.no && <Check size={14} strokeWidth={3} />}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>

      <style jsx global>{`
        .pt-pemicu, .pt-lembar button { font-family:inherit; cursor:pointer; color:${c.text}; }
        .pt-pemicu { display:flex; align-items:center; gap:12px; width:100%; margin-top:18px; padding:12px; border-radius:18px; border:1px solid ${c.gold}; background:${c.surface}; text-align:left; box-shadow:0 6px 16px rgba(6,70,53,.08); }
        .pt-pemicu:disabled { opacity:.6; cursor:default; }
        .pt-ikon, .pt-panah { flex:none; display:flex; align-items:center; justify-content:center; width:38px; height:38px; }
        .pt-ikon { border-radius:12px; background:#064635; color:#F3DFAE; }
        .pt-panah { border-radius:50%; width:32px; height:32px; background:rgba(217,188,122,.22); }
        .pt-teks { flex:1; min-width:0; display:flex; flex-direction:column; gap:3px; }
        .pt-teks b { font-size:13.5px; line-height:1.35; }
        .pt-teks small { font-size:12.5px; color:${c.muted}; font-variant-numeric:tabular-nums; }
        .pt-lembar { margin:auto auto 0; width:100%; max-width:430px; max-height:80vh; padding:0; border:0; border-radius:26px 26px 0 0; background:${c.bg}; color:${c.text}; overflow:hidden; }
        .pt-lembar[open] { display:flex; flex-direction:column; animation:pt-naik .3s ease-out; }
        .pt-lembar::backdrop { background:rgba(3,25,18,.55); backdrop-filter:blur(3px); }
        @keyframes pt-naik { from { transform:translateY(40px); opacity:0 } }
        .pt-isi { display:flex; flex-direction:column; min-height:0; max-height:80vh; padding:16px 16px calc(16px + env(safe-area-inset-bottom, 0px)); }
        .pt-kepala { display:flex; justify-content:space-between; align-items:center; }
        .pt-kepala h2 { margin:0; font-size:18px; }
        .pt-kepala button { display:flex; padding:8px; border-radius:50%; border:1px solid ${c.line}; background:${c.surface}; }
        .pt-tab { display:flex; flex-wrap:wrap; gap:8px; margin:14px 0 12px; }
        .pt-tab button { padding:8px 18px; border-radius:20px; border:1px solid ${c.line}; background:${c.surface}; font-weight:800; font-size:12.5px; }
        .pt-tab button[aria-pressed='true'] { background:#064635; border-color:#D9BC7A; color:#F3DFAE; }
        .pt-isi ul { list-style:none; margin:0; padding:0; overflow-y:auto; min-height:0; display:flex; flex-direction:column; gap:8px; }
        .pt-isi li button { display:flex; align-items:center; gap:12px; width:100%; padding:13px 14px; border-radius:16px; border:1px solid ${c.line}; background:${c.surface}; text-align:left; }
        .pt-isi li button[aria-pressed='true'] { border-color:#0B6B4F; box-shadow:inset 0 0 0 1px #0B6B4F; }
        .pt-cek { flex:none; display:flex; align-items:center; justify-content:center; width:22px; height:22px; border-radius:50%; border:1.5px solid #D9BC7A; }
        li button[aria-pressed='true'] .pt-cek { background:#0B6B4F; border-color:#0B6B4F; color:#fff; }
        @media (prefers-reduced-motion: reduce) { .pt-lembar[open] { animation:none } }
      `}</style>
    </>
  )
}