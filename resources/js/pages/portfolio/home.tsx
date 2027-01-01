import { Head, useForm } from '@inertiajs/react';
import { ArrowDownToLine, ArrowRight, Award, BriefcaseBusiness, Check, Copy, ExternalLink, Mail, MapPin, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import IntroScreen, { shouldShowIntro } from '@/components/intro-screen';
import MusicButton from '@/components/music-button';
import PortfolioStage from '@/components/portfolio-stage';
import useScroll3D from '@/hooks/use-scroll-3d';
import type { PortfolioProfile, PortfolioProject } from '@/types/portfolio';

type Props = { projects: PortfolioProject[]; profile: PortfolioProfile };

const experiences = [
    { role: 'Backend Developer', org: 'PT Ciptrada Softindo', date: 'Dec 2026 - Now', detail: 'Fulltime · Depok · Di lokasi', text: 'Mengembangkan dan memelihara sistem backend, merancang dan mengimplementasikan API, serta bekerja sama dengan tim frontend untuk memastikan integrasi yang optimal.' },
    { role: 'Multimedia Developer', org: 'Rodja TV', date: 'Jun 2026 - Sep 2026', detail: 'Paruh waktu · Cileungsi · Gabungan', text: 'Multimedia Journalism dan Digital Media Design.' },
    { role: 'Web Developer', org: 'Desa Singgasari', date: 'Apr 2025 - Mei 2025', detail: 'Purnawaktu · Cileungsi · Jarak jauh', text: 'Mengembangkan dan mengoptimalkan website resmi desa, merancang portal informasi dan administrasi responsif, menguji kode, memperbaiki bug, meningkatkan performa dan keamanan, serta mengintegrasikan struktur data layanan desa.' },
    { role: 'Multimedia', org: 'Rodja TV', date: 'Jan 2025 - Mar 2025', detail: 'Magang · Cileungsi · Di lokasi', text: 'Desain grafis dan pengeditan video.' },
];
const education = [
    { role: 'Sarjana Komputer, Information Systems', org: 'Universitas Bina Sarana Informatika', date: 'Sep 2026 - Now', text: 'Fokus: Python & Sistem Informasi.' },
    { role: 'Computer Software Engineering', org: 'SMK Fatahillah Cileungsi', date: 'Jul 2023 - Mei 2026', text: 'Fokus: Back-End Web Development & Vue.js.' },
];
const certificates = [
   ['Junior Web Developer', 'BNSP', 'Feb 2026 - Feb 2029', 'TIK.1977.00042 2026'],
  ['Front-End Web Development', 'Dicoding Indonesia', 'Mar 2026 - Mar 2029', 'QLZ99QW27Z5D'],
  ['Web Programming', 'Dicoding Indonesia', 'Mar 2026 - Mar 2029', '0LZ0Y9KG3X65'],
  ['JavaScript Programming', 'Dicoding Indonesia', 'Mar 2026 - Mar 2029', 'JMZVO96GRXN9'],
  ['Artificial Intelligence (AI)', 'Dicoding Indonesia', 'Okt 2025 - Okt 2028', 'GRX5J36VYX0M'],
];

export default function Home({ projects, profile }: Props) {
    const [intro, setIntro] = useState(shouldShowIntro);
    const [entered, setEntered] = useState(() => !shouldShowIntro());
    useScroll3D(entered);
    const [copied, setCopied] = useState(false);
    const [copyError, setCopyError] = useState(false);
    const [sent, setSent] = useState(false);
    const form = useForm({ name: '', email: '', body: '', website: '' });
    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText('afdalrahman459@gmail.com');
            setCopied(true);
            setCopyError(false);
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopyError(true);
        }
    };
    const send = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post('/messages', { preserveScroll: true, onSuccess: () => { form.reset(); setSent(true); } });
    };
    return <div className="portfolio">
        <Head title="Afdal Habibur Rahman | Web Developer" />
        {intro && <IntroScreen onEnter={() => setEntered(true)} onDone={() => setIntro(false)} />}
        {!intro && <MusicButton />}
        <header className="topbar"><div className="topbar-inner"><a className="brand" href="#home">Afdal<span style={{ color: '#00FFA1' }}>.</span></a><nav className="nav-links" aria-label="Navigasi utama"><a href="#projects">Proyek</a><a href="#experience">Pengalaman</a><a href="#certifications">Sertifikasi</a><a href="#contact">Kontak</a></nav><a className="nav-cta" href="#contact">Hubungi <ArrowRight size={16} /></a></div></header>
        <main>
            <section className="hx" id="home">
                <div className="hx-inner">
                    <div>
                        <p className="hx-role">Web Developer, UI/UX &amp; Multimedia, Information Systems</p>
                        <h1>Afdal Habibur <span>Rahman</span></h1>
                        <p className="hx-copy">Membangun aplikasi web berbasis database yang <span className="mint-text">rapi di balik layar</span> dan tajam di mata pengguna.</p>
                        <div className="hero-actions"><a className="primary-btn" href="#projects">Jelajahi Panggung Proyek <ArrowRight size={17} /></a><a className="secondary-btn" href="https://github.com/daldall" target="_blank" rel="noreferrer">Buka GitHub <ExternalLink size={15} /></a>{profile.hasCv && <a className="secondary-btn" href="/cv/download"><ArrowDownToLine size={16} /> Unduh CV (PDF)</a>}</div>
                        <div className="hx-info"><span><MapPin size={14} /> Cileungsi, Jawa Barat</span><span>Terbuka untuk bekerja: On-site, Hybrid, Remote</span><a href="https://www.linkedin.com/in/afdalrhmn" target="_blank" rel="noreferrer">LinkedIn</a><a href="mailto:afdalrahman459@gmail.com">Email</a></div>
                    </div>
                    <div className="hx-scene" onPointerMove={(event) => {
                        if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                        const box = event.currentTarget.getBoundingClientRect();
                        event.currentTarget.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * 18}deg`);
                        event.currentTarget.style.setProperty('--rx', `${-((event.clientY - box.top) / box.height - 0.5) * 12}deg`);
                    }} onPointerLeave={(event) => event.currentTarget.removeAttribute('style')}>
                        <div className="hx-card">
                            <div className="hx-photo">{profile.avatar ? <img src={profile.avatar} alt="Foto Afdal Habibur Rahman" fetchPriority="high" /> : <span>AH</span>}</div>
                            <div className="hx-chip hx-chip-top"><small>Sekarang</small><strong>Backend Developer, PT Ciptrada Softindo</strong></div>
                            <div className="hx-chip hx-chip-bottom"><small>Junior Web Developer, BNSP</small><strong>TIK.1977.00042 2026</strong></div>
                        </div>
                    </div>
                </div>
            </section>
            <section className="section section-blue" id="projects"><div className="section-inner"><div className="section-head"><div><span className="index-label">01 / PROJECTS</span><h2>Ruang untuk <span className="mint-text">hasil kerja.</span></h2><p>Pilih teknologi, putar panggung, lalu buka detail untuk melihat proses dan tangkapan layar.</p></div><span className="metadata">{String(projects.length).padStart(2, '0')} PROJECTS</span></div><PortfolioStage projects={projects} onOpen={(project) => { window.location.href = `/projects/${project.slug}`; }} /></div></section>
            <section className="section section-white" id="experience"><div className="section-inner"><div className="section-head"><div><span className="index-label" style={{ color: '#0B66B0' }}>02 / BACKGROUND</span><h2>Kerja, belajar, <span style={{ color: '#0B66B0' }}>bertumbuh.</span></h2><p>Pengalaman dan pendidikan yang membentuk cara saya membangun produk digital.</p></div></div><div className="timeline-grid"><article className="panel"><h3><BriefcaseBusiness size={20} style={{ display: 'inline', marginRight: 8 }} />Pengalaman</h3>{experiences.map((item) => <div className="timeline-item" key={item.role + item.date}><h4>{item.role} · {item.org}</h4><p><strong>{item.date}</strong> · {item.detail}</p><p>{item.text}</p></div>)}</article><article className="panel"><h3>Pendidikan</h3>{education.map((item) => <div className="timeline-item" key={item.org}><h4>{item.org}</h4><p>{item.role}</p><p><strong>{item.date}</strong></p><p>{item.text}</p></div>)}</article></div></div></section>
            <section className="section section-blue" id="certifications"><div className="section-inner"><div className="section-head"><div><span className="index-label">03 / CREDENTIALS</span><h2>Lisensi &amp; <span className="mint-text">sertifikasi.</span></h2><p>Kredensial profesional dan pembelajaran dengan ID yang dapat diperiksa.</p></div></div><div className="credential-grid">{certificates.map(([title, issuer, date, id]) => <article className="cert-card" key={id}><div className="cert-mark" aria-hidden="true"><Award size={20} /></div><h3>{title}</h3><p>{issuer}</p><p>{date}</p><code>{id}</code></article>)}</div></div></section>
            <section className="section section-white" id="contact"><div className="section-inner"><div className="section-head"><div><span className="index-label" style={{ color: '#0B66B0' }}>04 / CONTACT</span><h2>Mulai dari <span style={{ color: '#0B66B0' }}>percakapan.</span></h2><p>Untuk peluang kerja, kolaborasi, atau pertanyaan tentang proyek.</p></div></div><div className="contact-grid"><article className="panel"><h3>Terhubung langsung</h3><p><Mail size={17} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} /><a href="mailto:afdalrahman459@gmail.com">afdalrahman459@gmail.com</a></p><button className="small-btn" type="button" onClick={copyEmail}>{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Email tersalin' : 'Salin email'}</button><p><MapPin size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Cileungsi, Jawa Barat, Indonesia</p><div className="quick-links"><a style={{ color: '#0B66B0', borderColor: '#6B8299' }} href="https://github.com/daldall" target="_blank" rel="noreferrer">GitHub</a><a style={{ color: '#0B66B0', borderColor: '#6B8299' }} href="https://www.linkedin.com/in/afdalrhmn" target="_blank" rel="noreferrer">LinkedIn</a>{profile.hasCv && <a style={{ color: '#0B66B0', borderColor: '#6B8299' }} href="/cv/download">Unduh CV</a>}</div></article><article className="panel"><h3>Kirim pesan</h3>{sent && <div className="flash" role="status">Terima kasih, pesan Anda sudah terkirim.</div>}<form className="contact-form" onSubmit={send}><div className="form-field"><label htmlFor="name">Nama</label><input id="name" value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} autoComplete="name" required maxLength={100} />{form.errors.name && <span className="form-error">{form.errors.name}</span>}</div><div className="form-field"><label htmlFor="email">Email</label><input id="email" type="email" value={form.data.email} onChange={(event) => form.setData('email', event.target.value)} autoComplete="email" required maxLength={180} />{form.errors.email && <span className="form-error">{form.errors.email}</span>}</div><div className="form-field"><label htmlFor="body">Pesan</label><textarea id="body" value={form.data.body} onChange={(event) => form.setData('body', event.target.value)} required minLength={10} maxLength={5000} />{form.errors.body && <span className="form-error">{form.errors.body}</span>}</div><div className="honeypot" aria-hidden="true"><label htmlFor="website">Website</label><input id="website" tabIndex={-1} autoComplete="off" value={form.data.website} onChange={(event) => form.setData('website', event.target.value)} /></div><button className="primary-btn" disabled={form.processing} type="submit"><Send size={16} />{form.processing ? 'Mengirim...' : 'Kirim pesan'}</button>{form.errors.website && <span className="form-error">Permintaan tidak valid.</span>}</form></article></div></div></section>
        </main><footer className="footer"><div className="footer-inner"><span>© {new Date().getFullYear()} Afdal Habibur Rahman</span><span>Web · Sistem · Visual</span></div></footer>
    </div>;
}