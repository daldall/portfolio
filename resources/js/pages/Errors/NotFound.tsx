import { Head } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function NotFound() {
    return <main className="not-found"><Head title="Halaman Tidak Ditemukan" /><section className="not-found-card"><div className="not-found-number">404</div><h1 className="font-display" style={{ fontSize: 'clamp(27px,5vw,42px)', margin: '20px 0 10px' }}>Halaman ini tidak ditemukan.</h1><p style={{ color: '#D5E6F5', lineHeight: 1.7, maxWidth: 450 }}>Alamat mungkin salah, atau proyek yang Anda cari sudah tidak tersedia.</p><div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 28 }}><a href="/" className="primary-btn"><ArrowLeft size={17} /> Kembali ke Beranda</a><a href="/#projects" className="secondary-btn">Lihat Panggung Proyek <ArrowRight size={16} /></a></div></section></main>;
}
