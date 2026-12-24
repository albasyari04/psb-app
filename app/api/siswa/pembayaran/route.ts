// app/api/siswa/pembayaran/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getSupabaseAdmin } from '@/lib/supabase'
import { BIAYA } from '@/components/pembayaran/biaya'
import { notifyAllAdmins, NotifTemplate } from '@/lib/notifications'

// ── GET: Ambil semua pembayaran milik siswa ───────────────────────────────────
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('pembayaran')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[GET /api/siswa/pembayaran]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data: data ?? [] })
  } catch (err) {
    console.error('[GET /api/siswa/pembayaran] Unexpected:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// ── POST: Buat data pembayaran baru (siswa submit) ────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const supabase = getSupabaseAdmin()

    // Nominal & jenis ditentukan server, bukan dari browser
    const item = BIAYA.find((b) => b.no === Number(body.biaya_no))
    if (!item) {
      return NextResponse.json({ error: 'Tagihan tidak valid' }, { status: 400 })
    }
    const namaSiswa: string = session.user.name ?? 'Siswa'
    const jenisPembayaran: string = item.jenis
    const nominal: number = item.nominal

    // Cegah kiriman ganda selagi masih menunggu verifikasi
    const { data: ganda, error: gandaErr } = await supabase
      .from('pembayaran')
      .select('id')
      .eq('user_id', session.user.id)
      .eq('jenis_pembayaran', jenisPembayaran)
      .eq('status', 'menunggu')
      .limit(1)
    if (gandaErr) {
      return NextResponse.json({ error: gandaErr.message }, { status: 500 })
    }
    if (ganda?.length) {
      return NextResponse.json({ error: 'Tagihan ini masih menunggu verifikasi admin' }, { status: 409 })
    }

    const payload = {
      user_id:           session.user.id,
      nama_siswa:        namaSiswa,
      nominal,
      jenis_pembayaran:  jenisPembayaran,
      metode_pembayaran: body.metode_pembayaran === 'DANA' ? 'DANA' : 'Bank BRI',
      no_referensi:      null,
      bukti_url:         null,
      status:            'menunggu' as const,
      catatan:           null,
      tanggal_bayar:     new Date().toISOString(),
      pendaftaran_id:    null,
    }

    const { data, error } = await supabase
      .from('pembayaran')
      .insert(payload)
      .select()
      .single()

    if (error) {
      console.error('[POST /api/siswa/pembayaran]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Notifikasi pembayaran masuk hanya untuk admin. Gagal notifikasi tidak boleh menggagalkan pembayaran yang sudah tersimpan
    try {
      await notifyAllAdmins(NotifTemplate.pembayaranBaru(namaSiswa, jenisPembayaran, nominal))
    } catch (e) {
      console.error('[POST /api/siswa/pembayaran] Notifikasi:', e)
    }

    return NextResponse.json({ data }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/siswa/pembayaran] Unexpected:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// ── PUT: Update data pembayaran (contoh: re-upload bukti) ─────────────────────
export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { id } = body
    // Hanya kolom ini yang boleh diubah siswa
    const ubah: Record<string, unknown> = {}
    for (const k of ['bukti_url', 'catatan', 'no_referensi']) {
      if (k in body) ubah[k] = body[k]
    }

    if (!id) {
      return NextResponse.json({ error: 'ID pembayaran diperlukan' }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()

    // Pastikan pembayaran milik user ini
    const { data: existing, error: fetchErr } = await supabase
      .from('pembayaran')
      .select('id, user_id, status, jenis_pembayaran, nama_siswa, nominal')
      .eq('id', id)
      .maybeSingle()

    if (fetchErr || !existing) {
      return NextResponse.json({ error: 'Data pembayaran tidak ditemukan' }, { status: 404 })
    }
    if (existing.user_id !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    if (existing.status === 'dikonfirmasi') {
      return NextResponse.json({ error: 'Pembayaran sudah dikonfirmasi, tidak dapat diubah' }, { status: 422 })
    }

    const { data, error } = await supabase
      .from('pembayaran')
      .update({ ...ubah, status: 'menunggu', updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('[PUT /api/siswa/pembayaran]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Notif admin: bukti diperbarui
    await notifyAllAdmins({
      title:   'Bukti Pembayaran Diperbarui 🔄',
      message: `${existing.nama_siswa} memperbarui bukti pembayaran ${existing.jenis_pembayaran}. Mohon periksa kembali.`,
      type:    'info',
    })

    return NextResponse.json({ data })
  } catch (err) {
    console.error('[PUT /api/siswa/pembayaran] Unexpected:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}