import { useLayoutEffect } from 'react';

/* [selector, arah muncul] */
const REVEAL: [string, string][] = [
    ['.hero-inner > div', 'left'],
    ['.hero-card', 'right'],
    ['.section-head', 'up'],
    ['.section-inner > div:not([class])', 'fade'],
    ['.timeline-grid > .panel:first-child, .contact-grid > .panel:first-child', 'left'],
    ['.timeline-grid > .panel:last-child, .contact-grid > .panel:last-child', 'right'],
    ['.timeline-item', 'up'],
    ['.cert-card', 'flip'],
    ['.detail-head-inner', 'up'],
    ['.detail-gallery, .caption-panel', 'flip'],
];
const TILT = '.hero-card, .cert-card, .gallery-frame';

export default function useScroll3D(enabled = true) {
    useLayoutEffect(() => {
        if (!enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const timers: number[] = [];
        const hidden: HTMLElement[] = [];
        const observer = new IntersectionObserver((entries) => {
            entries.filter((entry) => entry.isIntersecting).forEach((entry, order) => {
                const element = entry.target as HTMLElement;
                const delay = order * 220;
                element.style.transitionDelay = `${delay}ms`;
                element.classList.add('is-visible');
                observer.unobserve(element);
                // Lepas atribut setelah selesai supaya efek hover kembali normal.
                timers.push(window.setTimeout(() => {
                    element.removeAttribute('data-reveal');
                    element.classList.remove('is-visible');
                    element.style.transitionDelay = '';
                }, delay + 1700));
            });
        }, { rootMargin: '0px 0px -15% 0px' });

        REVEAL.forEach(([selector, direction]) => document.querySelectorAll<HTMLElement>(selector).forEach((element) => {
            element.dataset.reveal = direction;
            hidden.push(element);
            observer.observe(element);
        }));

        // Miring 3D mengikuti kursor (hanya perangkat dengan mouse).
        const cleanups: (() => void)[] = [];
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            document.querySelectorAll<HTMLElement>(TILT).forEach((element) => {
                const move = (event: PointerEvent) => {
                    const box = element.getBoundingClientRect();
                    const x = (event.clientX - box.left) / box.width - 0.5;
                    const y = (event.clientY - box.top) / box.height - 0.5;
                    element.style.transform = `perspective(900px) rotateX(${-y * 10}deg) rotateY(${x * 12}deg) translateY(-4px)`;
                };
                const leave = () => { element.style.transform = ''; };
                element.addEventListener('pointermove', move);
                element.addEventListener('pointerleave', leave);
                cleanups.push(() => {
                    element.removeEventListener('pointermove', move);
                    element.removeEventListener('pointerleave', leave);
                    leave();
                });
            });
        }

        return () => {
            observer.disconnect();
            timers.forEach(window.clearTimeout);
            hidden.forEach((element) => { element.removeAttribute('data-reveal'); element.classList.remove('is-visible'); element.style.transitionDelay = ''; });
            cleanups.forEach((cleanup) => cleanup());
        };
    }, [enabled]);
}