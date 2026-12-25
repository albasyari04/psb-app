'use client'

import { ArrowRight } from 'lucide-react'

export function TombolAksi({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="tombol-aksi" onClick={onClick}>
      <i aria-hidden="true"><ArrowRight size={20} strokeWidth={2.6} /></i>
      <span>{label}</span>
      <style jsx global>{`
        .tombol-aksi {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          width: 100%;
          height: 58px;
          padding: 0 24px;
          border-radius: 999px;
          border: 1.5px solid rgba(255, 255, 255, 0.95);
          background:
            linear-gradient(180deg,
              rgba(255, 255, 255, 0.92) 0%,
              rgba(244, 247, 255, 0.7) 46%,
              rgba(200, 215, 255, 0.5) 54%,
              rgba(226, 234, 255, 0.72) 100%);
          -webkit-backdrop-filter: blur(18px) saturate(160%);
          backdrop-filter: blur(18px) saturate(160%);
          box-shadow:
            0 12px 26px rgba(50, 80, 170, 0.22),
            0 2px 5px rgba(50, 80, 170, 0.14),
            inset 0 2px 0 rgba(255, 255, 255, 1),
            inset 0 -4px 10px rgba(140, 165, 235, 0.35);
          color: #0A1A4F;
          font-family: inherit;
          font-weight: 800;
          font-size: 16px;
          letter-spacing: 0.2px;
          cursor: pointer;
          transition: transform 0.15s ease, box-shadow 0.2s ease;
          -webkit-tap-highlight-color: transparent;
        }

        /* Kilau kaca di separuh atas */
        .tombol-aksi::before {
          content: '';
          position: absolute;
          left: 4%;
          right: 4%;
          top: 3px;
          height: 46%;
          border-radius: 999px 999px 40px 40px;
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0));
          pointer-events: none;
          z-index: -1;
        }

        /* Pantulan biru lembut di bawah tombol */
        .tombol-aksi::after {
          content: '';
          position: absolute;
          left: 12%;
          right: 12%;
          bottom: -6px;
          height: 16px;
          border-radius: 999px;
          background: radial-gradient(ellipse at center, rgba(96, 140, 250, 0.45), rgba(96, 140, 250, 0) 70%);
          pointer-events: none;
          z-index: -2;
        }

        .tombol-aksi span {
          position: relative;
          z-index: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          text-shadow: 0 1px 0 rgba(255, 255, 255, 0.7);
        }

        .tombol-aksi i {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #0A1A4F;
          filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.7));
          transition: transform 0.2s ease;
        }

        .tombol-aksi:hover {
          transform: translateY(-1px);
          box-shadow:
            0 16px 32px rgba(50, 80, 170, 0.26),
            0 3px 7px rgba(50, 80, 170, 0.16),
            inset 0 2px 0 #fff,
            inset 0 -4px 10px rgba(140, 165, 235, 0.4);
        }

        .tombol-aksi:hover i {
          transform: translateX(2px);
        }

        .tombol-aksi:active {
          transform: scale(0.98);
        }

        .tombol-aksi:focus-visible {
          outline: 3px solid rgba(37, 99, 235, 0.5);
          outline-offset: 4px;
        }

        @media (prefers-reduced-motion: reduce) {
          .tombol-aksi, .tombol-aksi i { transition: none; }
        }
      `}</style>
    </button>
  )
}