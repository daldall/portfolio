import { useEffect, useRef, useState } from 'react';
import { isAudible, playSfx, startMusic, stopMusic } from '@/lib/music';

/* Tampil saat dibuka dan setiap refresh. Dilewati saat kembali dari halaman detail (/#projects). */
export function shouldShowIntro() {
    if (typeof window === 'undefined') return false;
    const navigation = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type === 'reload') return true;
    if (new URLSearchParams(window.location.search).has('intro')) return true;
    return navigation?.type !== 'back_forward' && !window.location.hash;
}

type Props = { onEnter: () => void; onDone: () => void };

const WAVE = 'M0 80C200 30 400 30 600 80S1000 130 1200 80S1600 30 1800 80S2200 130 2400 80V200H0Z';
const TAIL = 'M0 0H2400V60C2200 110 2000 110 1800 60S1400 10 1200 60S800 110 600 60S200 10 0 60Z';

export default function IntroScreen({ onEnter, onDone }: Props) {
    const [leaving, setLeaving] = useState(false);
    const [audible, setAudible] = useState(false);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        startMusic();
        const check = window.setInterval(() => setAudible(isAudible()), 250);
        return () => window.clearInterval(check);
    }, []);

    useEffect(() => {
        const page = document.documentElement;
        const siblings = Array.from(root.current?.parentElement?.children ?? []).filter((item) => item !== root.current) as HTMLElement[];
        page.style.overflow = 'hidden';
        siblings.forEach((item) => { item.inert = true; });
        window.scrollTo({ top: 0, behavior: 'instant' });
        const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setLeaving(true); };
        window.addEventListener('keydown', handleKey);
        return () => {
            window.removeEventListener('keydown', handleKey);
            page.style.overflow = '';
            siblings.forEach((item) => { item.inert = false; });
        };
    }, []);

    useEffect(() => {
        if (!leaving) return;
        window.scrollTo({ top: 0, behavior: 'instant' });
        onEnter();
        const timer = window.setTimeout(onDone, 1900);
        return () => window.clearTimeout(timer);
    }, [leaving]);

    return <div ref={root} className={`intro ${leaving ? 'intro-leave' : ''}`}>
        <div className="intro-greeting">
            <h2>{['Afdal', 'Habibur', 'Rahman'].map((word) => <span key={word}>{word} </span>)}</h2>
            <p>Web developer dari Cileungsi</p>
            <div className="intro-choice">
                <button type="button" onClick={() => { startMusic(); window.setTimeout(playSfx, 150); setLeaving(true); }}>Masuk</button>
                <button type="button" className="intro-quiet" data-silent onClick={() => { stopMusic(); setLeaving(true); }}>Tanpa suara</button>
            </div>
            <p className="intro-hint" style={{ visibility: audible ? 'hidden' : 'visible' }}>Klik di mana saja untuk menyalakan suara</p>
        </div>
        <div className="intro-sea" aria-hidden="true">
            {[1, 2, 3].map((layer) => <svg key={layer} viewBox="0 0 2400 200" preserveAspectRatio="none"><path d={WAVE} /></svg>)}
        </div>
        <div className="intro-tail" aria-hidden="true"><svg viewBox="0 0 2400 100" preserveAspectRatio="none"><path d={TAIL} /></svg></div>
    </div>;
}