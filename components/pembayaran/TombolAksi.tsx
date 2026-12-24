'use client'

import { ArrowRight } from 'lucide-react'

export function TombolAksi({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="tombol-aksi" onClick={onClick}>
      <span>{label}</span>
      <i aria-hidden="true"><ArrowRight size={19} strokeWidth={2.4} /></i>
      <style jsx global>{`
        .tombol-aksi { position:relative; display:flex; align-items:center; justify-content:center; width:100%; height:56px; padding:0 56px; border:1px solid rgba(255,255,255,.22); border-radius:32px; background:linear-gradient(105deg,#22C55E 0%,#15803D 52%,#14532D 100%); color:#fff; font-family:inherit; font-weight:800; font-size:15px; cursor:pointer; box-shadow:0 14px 28px rgba(21,128,61,.35), inset 0 1px 0 rgba(255,255,255,.3); transition:transform .15s; }
        .tombol-aksi:active { transform:scale(.98); }
        .tombol-aksi:focus-visible { outline:3px solid #D9BC7A; outline-offset:3px; }
        .tombol-aksi i { position:absolute; right:8px; top:50%; translate:0 -50%; display:flex; align-items:center; justify-content:center; width:40px; height:40px; border-radius:50%; background:rgba(255,255,255,.18); border:1px solid rgba(255,255,255,.25); }
      `}</style>
    </button>
  )
}