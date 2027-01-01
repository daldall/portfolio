import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isMusicPlaying, playSfx, startMusic, stopMusic } from '@/lib/music';

export default function MusicButton() {
    const [on, setOn] = useState(isMusicPlaying);
    // Efek scroll hanya berbunyi sekali saat pertama kali masuk section.
    useEffect(() => {
        let lastY = window.scrollY;
        let hasPlayed = false;
        const observer = new IntersectionObserver((entries) => {
            if (!hasPlayed && window.scrollY > lastY && entries.some((entry) => entry.isIntersecting)) {
                hasPlayed = true;
                playSfx();
                observer.disconnect();
            }
            lastY = window.scrollY;
        }, { rootMargin: '0px 0px -35% 0px' });
        document.querySelectorAll('.section, .credential-grid, .footer').forEach((element) => observer.observe(element));
        return () => observer.disconnect();
    }, []);
    const toggle = () => {
        if (on) stopMusic();
        else startMusic();
        setOn(!on);
    };
    return <button className="music-button" type="button" onClick={toggle} aria-label={on ? 'Matikan musik' : 'Nyalakan musik'}>{on ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>;
}