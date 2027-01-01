import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import type { PortfolioProject } from '@/types/portfolio';

const Portfolio3DStage = lazy(() => import('@/components/portfolio-3d-stage'));

class StageErrorBoundary extends Component<PropsWithChildren<{ onFallback: () => void }>, { hasError: boolean }> {
    state = { hasError: false };

    static getDerivedStateFromError(): { hasError: boolean } {
        return { hasError: true };
    }

    render() {
        if (this.state.hasError) {
            return <div className="stage-empty" role="alert"><p>Panggung 3D gagal dimuat.</p><button className="secondary-btn" onClick={this.props.onFallback}>Buka tampilan datar</button></div>;
        }

        return this.props.children;
    }
}

const FILTERS = ['Laravel', 'React', 'MySQL', 'SQLite', 'Tailwind', 'Bootstrap'];

// Semua versi digabung: "Laravel 9", "Laravel 11", dan "Laravel 12" masuk ke "Laravel".
const uses = (project: PortfolioProject, name: string) => [project.database_engine, ...project.tech_stack].some((tech) => tech.toLowerCase().startsWith(name.toLowerCase()));

type Props = {
    projects: PortfolioProject[];
    onOpen: (project: PortfolioProject) => void;
};

export default function PortfolioStage({ projects, onOpen }: Props) {
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('All');
    const [active, setActive] = useState(0);
    const [mode, setMode] = useState<'3D' | 'flat'>(() => typeof window !== 'undefined' && (window.innerWidth < 760 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'flat' : '3D');
    const [flatOnly, setFlatOnly] = useState(false);
    const [paused, setPaused] = useState(false);
    const [dragX, setDragX] = useState<number | null>(null);
    const options = useMemo(() => ['All', ...FILTERS.filter((name) => projects.some((project) => uses(project, name)))], [projects]);
    const [opening, setOpening] = useState(false);
    const stageRef = useRef<HTMLDivElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const open = (project: PortfolioProject) => {
        if (mode !== '3D' || paused) return onOpen(project);
        if (opening) return;
        setOpening(true);
        stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        timer.current = window.setTimeout(() => onOpen(project), 750);
    };
    // Reset saat kembali lewat tombol Back browser.
    useEffect(() => {
        const reset = () => setOpening(false);
        window.addEventListener('pageshow', reset);
        return () => { window.removeEventListener('pageshow', reset); window.clearTimeout(timer.current); };
    }, []);
    const filtered = projects.filter((project) => {
        const matchesQuery = project.title.toLowerCase().includes(query.toLowerCase());
        const matchesFilter = filter === 'All' || uses(project, filter);
        return matchesQuery && matchesFilter;
    });
    useEffect(() => setActive(0), [filter, query]);
    useEffect(() => {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const updateFallback = () => {
            const shouldUseFlat = window.innerWidth < 760 || reducedMotion.matches;
            setFlatOnly(shouldUseFlat);
            if (shouldUseFlat) setMode('flat');
        };
        updateFallback();
        window.addEventListener('resize', updateFallback);
        reducedMotion.addEventListener('change', updateFallback);
        return () => {
            window.removeEventListener('resize', updateFallback);
            reducedMotion.removeEventListener('change', updateFallback);
        };
    }, []);
    useEffect(() => {
        if (opening || paused || mode !== '3D' || filtered.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const timer = window.setInterval(() => setActive((index) => (index + 1) % filtered.length), 8000);
        return () => window.clearInterval(timer);
    }, [opening, paused, mode, filtered.length]);
    useEffect(() => {
        const handleKey = (event: KeyboardEvent) => {
            if ((event.target as HTMLElement).matches('input, textarea, select, [contenteditable="true"]')) return;
            if (event.key === 'ArrowLeft') setActive((index) => (index - 1 + filtered.length) % (filtered.length || 1));
            if (event.key === 'ArrowRight') setActive((index) => (index + 1) % (filtered.length || 1));
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [filtered.length]);
    const current = filtered[active];
    const shift = (direction: number) => setActive((index) => (index + direction + filtered.length) % (filtered.length || 1));

    return (
        <div>
            <div className="stage-tools">
                <input className="portfolio-input" aria-label="Cari proyek" placeholder="Cari judul proyek" value={query} onChange={(event) => setQuery(event.target.value)} />
                {options.map((option) => <button key={option} className="filter-chip" aria-pressed={filter === option} onClick={() => setFilter(option)}>{option}</button>)}
                <button className="filter-chip" aria-pressed={mode === '3D'} onClick={() => setMode(mode === '3D' || flatOnly ? 'flat' : '3D')}>{mode === '3D' ? 'Mode 3D' : flatOnly ? 'Tampilan Datar · Otomatis' : 'Tampilan Datar'}</button>
                <button className="filter-chip" aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? 'Motion dijeda' : 'Pause Motion'}</button>
            </div>
            <div ref={stageRef} className={`stage-wrap ${opening ? 'opening' : ''}`} onPointerDown={(event) => setDragX(event.clientX)} onPointerUp={(event) => { if (dragX !== null && Math.abs(event.clientX - dragX) > 45) shift(event.clientX < dragX ? 1 : -1); setDragX(null); }}>
                {filtered.length === 0 ? <div className="stage-empty"><p>Tidak ada proyek yang cocok dengan filter ini.</p><button className="secondary-btn" onClick={() => { setFilter('All'); setQuery(''); }}>Atur ulang filter</button></div> : <>
                    {mode === '3D' ? <StageErrorBoundary onFallback={() => setMode('flat')}><Suspense fallback={<div className="stage-empty">Menyiapkan panggung proyek...</div>}><Portfolio3DStage projects={filtered} active={active} paused={paused} opening={opening} onSelect={(index) => { if (index === active && current) open(current); else setActive(index); }} /></Suspense></StageErrorBoundary> : <div className="flat-stage">{filtered.map((project, index) => { const cover = project.images.find((image) => image.is_cover) ?? project.images[0]; return <button key={project.id} className={`flat-card ${index === active ? 'active' : ''}`} onClick={() => { setActive(index); if (index === active) open(project); }}>{cover ? <img src={cover.url} alt={`Sampul ${project.title}`} width="1600" height="1000" /> : <span className="flat-card-placeholder" aria-label={`Belum ada screenshot untuk ${project.title}`}>Belum ada screenshot</span>}<strong>{project.title}</strong></button>; })}</div>}
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 10, padding: '0 0 18px' }}><button className="icon-button" aria-label="Proyek sebelumnya" onClick={() => shift(-1)}>←</button><span className="index-label" style={{ alignSelf: 'center' }}>{String(active + 1).padStart(2, '0')} / {String(filtered.length).padStart(2, '0')}</span><button className="icon-button" aria-label="Proyek berikutnya" onClick={() => shift(1)}>→</button></div>
                </>}
            </div>
            {current && <article className="active-project"><div><span className="index-label">{String(active + 1).padStart(2, '0')} / {String(filtered.length).padStart(2, '0')}</span><h3>{current.title}</h3><p>{current.summary}</p><div className="metadata">DB: {current.database_engine} &nbsp;|&nbsp; {current.status_label}</div><div className="tags">{current.tech_stack.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div></div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}><button className="primary-btn" onClick={() => open(current)}>Lihat Galeri &amp; Penjelasan</button><a className="secondary-btn" href={current.github_url} target="_blank" rel="noreferrer">Buka GitHub</a></div></article>}
            <span className="sr-only">{paused ? 'Animasi berhenti' : 'Animasi aktif'}</span>
        </div>
    );
}