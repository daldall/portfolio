import { Head } from '@inertiajs/react';
import { ArrowLeft, ExternalLink, X } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { PortfolioProject } from '@/types/portfolio';

type Props = { project: PortfolioProject };

function tilt(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 8}deg)`;
}

export default function ProjectDetail({ project }: Props) {
    const [open, setOpen] = useState<number | null>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const images = project.images;
    const cover = images.find((image) => image.is_cover) ?? images[0];
    const others = images.filter((image) => image.id !== cover?.id);
    const [lead, ...rest] = project.description.split(/\n\s*\n/);
    const shown = open === null ? null : images[open];

    useEffect(() => {
        if (open === null) return;
        closeRef.current?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(null);
            if (event.key === 'ArrowRight') setOpen((open + 1) % images.length);
            if (event.key === 'ArrowLeft') setOpen((open - 1 + images.length) % images.length);
            if (event.key === 'Tab') { event.preventDefault(); closeRef.current?.focus(); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, images.length]);

    const shot = (image: typeof cover, className: string) => <figure className={className}>
        <button className="pd-shot" onClick={() => setOpen(images.indexOf(image))} onPointerMove={tilt} onPointerLeave={(event) => { event.currentTarget.style.transform = ''; }} aria-label="Perbesar screenshot">
            <img src={image.url} alt={image.caption || project.title} width="1600" height="1000" />
        </button>
        {image.caption && <figcaption>{image.caption}</figcaption>}
    </figure>;

    const links = <div className="pd-actions">
        <a className="primary-btn" href={project.github_url} target="_blank" rel="noreferrer">Buka repository GitHub <ExternalLink size={16} /></a>
        {project.demo_url && <a className="secondary-btn" href={project.demo_url} target="_blank" rel="noreferrer">Lihat demo <ExternalLink size={15} /></a>}
    </div>;

    return <div className="portfolio pd">
        <Head title={`${project.title} | Afdal Habibur Rahman`} />
        <header className="pd-hero">
            <div className="pd-wrap">
                <a className="pd-back" href="/#projects"><ArrowLeft size={16} /> Kembali ke proyek</a>
                <div className="pd-hero-grid">
                    <div><h1>{project.title}</h1><p>{project.summary}</p>{links}</div>
                    {cover && shot(cover, 'pd-cover')}
                </div>
            </div>
        </header>
        <main className="pd-wrap pd-body">
            <article>
                <h2>Tentang proyek</h2>
                <p className="pd-lead">{lead}</p>
                {rest.map((text, index) => <p className="pd-block" key={index}>{text}</p>)}
            </article>
            <aside className="pd-facts">
                <dl>
                    <dt>Database</dt><dd>{project.database_engine}</dd>
                    <dt>Status</dt><dd>{project.status_label}</dd>
                    <dt>Dilihat</dt><dd>{project.views_count} kali</dd>
                </dl>
                <h3>Teknologi</h3>
                <ul>{project.tech_stack.map((tech) => <li key={tech}>{tech}</li>)}</ul>
            </aside>
        </main>
        {others.length > 0 && <section className="pd-wrap pd-gallery"><h2>Tampilan lainnya</h2><div>{others.map((image) => <div key={image.id}>{shot(image, 'pd-item')}</div>)}</div></section>}
        <footer className="footer"><div className="footer-inner"><span>Afdal Habibur Rahman</span><a href="/#projects" style={{ color: 'white' }}>Kembali ke panggung</a></div></footer>
        {shown && <div className="lightbox" role="dialog" aria-modal="true" aria-label="Perbesar screenshot" onClick={() => setOpen(null)}>
            <button ref={closeRef} className="icon-button" style={{ position: 'absolute', top: 18, right: 18 }} aria-label="Tutup gambar"><X /></button>
            <img src={shown.url} alt={shown.caption || project.title} />
        </div>}
    </div>;
}