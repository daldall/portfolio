/* Memutar public/music.mp3. Kalau file tidak ada, musik tenang dibuat langsung di browser. */
let context: AudioContext | null = null;
let master: GainNode | null = null;
let file: HTMLAudioElement | null = null;
let timer = 0;

export const isMusicPlaying = () => context !== null;

export const isAudible = () => context?.state === 'running';

export function startMusic() {
    if (context) return;
    const ctx = new AudioContext();
    context = ctx;
    file = new Audio('/music.mp3');
    file.loop = true;
    file.volume = 1;
    // Browser bisa menahan suara sampai ada klik, sentuhan, atau tombol ditekan.
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    void ctx.resume();
    playFile(ctx, file);
}

function unlock(event: Event) {
    if (!context || (event.target as Element).closest?.('[data-silent]')) return;
    void context.resume();
    if (file?.paused && !master) playFile(context, file);
}

function playFile(ctx: AudioContext, audio: HTMLAudioElement) {
    audio.play().catch((error: DOMException) => {
        if (context === ctx && !master && error.name !== 'NotAllowedError') playAmbient(ctx);
    });
}

/* Efek saat scroll: desir ombak pendek dan satu tetes air. */
export function playSfx() {
    const ctx = context;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const noise = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const wash = ctx.createGain();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.7);
    wash.gain.setValueAtTime(0.0001, now);
    wash.gain.linearRampToValueAtTime(0.22, now + 0.3);
    wash.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    source.connect(filter).connect(wash).connect(ctx.destination);
    source.start(now);

    const drop = ctx.createOscillator();
    const level = ctx.createGain();
    drop.frequency.setValueAtTime(520, now + 0.15);
    drop.frequency.exponentialRampToValueAtTime(980, now + 0.3);
    level.gain.setValueAtTime(0.0001, now + 0.15);
    level.gain.linearRampToValueAtTime(0.16, now + 0.17);
    level.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    drop.connect(level).connect(ctx.destination);
    drop.start(now + 0.15);
    drop.stop(now + 0.65);
}

export function stopMusic() {
    const ctx = context;
    if (!ctx) return;
    window.clearInterval(timer);
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    file?.pause();
    master?.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
    context = master = file = null;
    window.setTimeout(() => void ctx.close(), 600);
}

function playAmbient(ctx: AudioContext) {
    const output = ctx.createGain();
    master = output;
    output.gain.setValueAtTime(0, ctx.currentTime);
    output.gain.linearRampToValueAtTime(0.7, ctx.currentTime + 3);
    output.connect(ctx.destination);

    // Suara ombak: noise lembut yang volumenya naik turun pelan.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        data[i] = last * 3.5;
    }
    const sea = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const volume = ctx.createGain();
    const swell = ctx.createOscillator();
    const depth = ctx.createGain();
    sea.buffer = buffer;
    sea.loop = true;
    filter.frequency.value = 600;
    volume.gain.value = 0.30;
    swell.frequency.value = 0.11;
    depth.gain.value = 0.1;
    sea.connect(filter).connect(volume).connect(output);
    swell.connect(depth).connect(volume.gain);
    sea.start();
    swell.start();

    const note = (frequency: number, start: number, length: number, level: number, attack: number) => {
        const tone = ctx.createOscillator();
        const envelope = ctx.createGain();
        tone.frequency.value = frequency;
        envelope.gain.setValueAtTime(0.0001, start);
        envelope.gain.linearRampToValueAtTime(level, start + attack);
        envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
        tone.connect(envelope).connect(output);
        tone.start(start);
        tone.stop(start + length);
    };
    const chords = [[130.81, 196, 246.94, 329.63], [110, 164.81, 196, 261.63], [87.31, 130.81, 164.81, 220], [98, 146.83, 164.81, 246.94]];
    const bells = [523.25, 587.33, 659.25, 783.99, 880];
    let step = 0;
    const play = () => {
        const now = ctx.currentTime;
        chords[step++ % chords.length].forEach((frequency) => note(frequency, now, 11, 0.12, 3));
        [1.5, 4, 6.2].forEach((offset) => note(bells[Math.floor(Math.random() * bells.length)], now + offset + Math.random(), 3.5, 0.055, 0.03));
    };
    play();
    timer = window.setInterval(() => { if (ctx.state === 'running') play(); }, 8000);
}