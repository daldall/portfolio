import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { MeshReflectorMaterial, RoundedBox, Sparkles, useCursor } from '@react-three/drei';
import { Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AdditiveBlending, CanvasTexture, SRGBColorSpace, TextureLoader, type Group, type MeshBasicMaterial } from 'three';
import type { PortfolioProject } from '@/types/portfolio';

type Props = { projects: PortfolioProject[]; active: number; paused: boolean; opening: boolean; onSelect: (index: number) => void };
const EMPTY = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="16" height="10"%3E%3Crect width="16" height="10" fill="%230B4A7E"/%3E%3C/svg%3E';
const W = 4.4;
const BG = '#06283F';
const H = W / 1.6;

type ScreenProps = { project: PortfolioProject; offset: number; paused: boolean; opening: boolean; onClick: () => void };

function Screen({ project, offset, paused, opening, onClick }: ScreenProps) {
    const group = useRef<Group>(null);
    const image = useRef<MeshBasicMaterial>(null);
    const [hovered, setHovered] = useState(false);
    useCursor(hovered);
    const cover = project.images.find((item) => item.is_cover) ?? project.images[0];
    const texture = useLoader(TextureLoader, cover?.url ?? EMPTY);

    // Potong gambar seperti object-fit: cover supaya tidak gepeng.
    useLayoutEffect(() => {
        const ratio = texture.image.width / texture.image.height / 1.6;
        texture.repeat.set(Math.min(1, 1 / ratio), Math.min(1, ratio));
        texture.offset.set((1 - texture.repeat.x) / 2, (1 - texture.repeat.y) / 2);
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 8;
        texture.needsUpdate = true;
    }, [texture]);

    const side = Math.sign(offset);
    const far = Math.abs(offset) > 1;
    const isActive = offset === 0;

    useFrame(({ pointer, clock }, delta) => {
        const node = group.current;
        if (!node) return;
        const ease = 1 - Math.exp(-6 * delta);
        const tilt = isActive && !paused && !opening;
        node.position.x += ((far ? 0 : side * 3.8) - node.position.x) * ease;
        node.position.z += ((isActive ? (opening ? 4.2 : 0.3) : far ? -4 : -1.6) - node.position.z) * ease;
        const float = tilt ? Math.sin(clock.elapsedTime * 1.2) * 0.04 : 0;
        node.position.y += ((opening && isActive ? 0 : 0.1) + float - node.position.y) * ease;
        node.rotation.y += ((tilt ? pointer.x * 0.18 : -side * 0.6) - node.rotation.y) * ease;
        node.rotation.x += ((tilt ? -pointer.y * 0.1 : 0) - node.rotation.x) * ease;
        node.scale.setScalar(node.scale.x + ((isActive ? 1 : 0.8) - node.scale.x) * ease);
        const light = isActive || hovered ? 1 : 0.45;
        image.current?.color.setScalar(image.current.color.r + (light - image.current.color.r) * ease);
    });

    return <group ref={group} visible={!far} onClick={(event) => { event.stopPropagation(); onClick(); }} onPointerOver={(event) => { event.stopPropagation(); setHovered(true); }} onPointerOut={() => setHovered(false)}>
        <RoundedBox args={[W + 0.16, H + 0.16, 0.14]} radius={0.06} smoothness={4}>
            <meshStandardMaterial color="#0A2236" metalness={0.6} roughness={0.35} />
        </RoundedBox>
        {isActive && <mesh position={[0, -H / 2 - 0.085, 0.08]}>
            <boxGeometry args={[W * 0.7, 0.025, 0.02]} />
            <meshBasicMaterial color="#00FFA1" toneMapped={false} />
        </mesh>}
        <mesh position={[0, 0, 0.075]}>
            <planeGeometry args={[W, H]} />
            <meshBasicMaterial ref={image} map={texture} toneMapped={false} />
        </mesh>
    </group>;
}

/* Lantai mengilap, cahaya latar, dan kamera yang mengikuti kursor. */
function Scenery({ paused }: { paused: boolean }) {
    const glow = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        const ctx = canvas.getContext('2d')!;
        const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        gradient.addColorStop(0, '#fff');
        gradient.addColorStop(1, '#000');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);
        return new CanvasTexture(canvas);
    }, []);

    useFrame(({ camera, pointer }, delta) => {
        const ease = 1 - Math.exp(-3 * delta);
        camera.position.x += ((paused ? 0 : pointer.x * 0.5) - camera.position.x) * ease;
        camera.position.y += ((paused ? 0.5 : 0.5 + pointer.y * 0.2) - camera.position.y) * ease;
        camera.lookAt(0, -0.2, 0);
    });

    return <>
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 10, 19]} />
        <mesh position={[0, 0.4, -2.6]}>
            <planeGeometry args={[11, 4]} />
            <meshBasicMaterial color="#1B9CC4" alphaMap={glow} transparent opacity={0.6} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[40, 30]} />
            <MeshReflectorMaterial color="#0A3A5C" resolution={1024} blur={[300, 80]} mixBlur={0.8} mixStrength={2.5} mirror={0.75} roughness={0.8} metalness={0.4} depthScale={1} minDepthThreshold={0.4} maxDepthThreshold={1.4} />
        </mesh>
        <Sparkles count={40} position={[0, 0.5, -1]} scale={[10, 3, 3]} size={2} speed={paused ? 0 : 0.25} color="#7DFFD0" opacity={0.5} />
    </>;
}

export default function Portfolio3DStage({ projects, active, paused, opening, onSelect }: Props) {
    const total = projects.length;

    return <div className="stage-canvas" aria-label="Panggung proyek 3D">
        <Canvas camera={{ position: [0, 0.5, 9.4], fov: 30 }} dpr={[1, 1.5]}>
            <Scenery paused={paused || opening} />
            <ambientLight intensity={1.2} />
            <directionalLight position={[3, 4, 5]} intensity={2} />
            <Suspense fallback={null}>
                {projects.map((project, index) => {
                    let offset = (index - active + total) % total;
                    if (offset > total / 2) offset -= total;
                    return <Screen key={project.id} project={project} offset={offset} paused={paused} opening={opening} onClick={() => onSelect(index)} />;
                })}
            </Suspense>
        </Canvas>
    </div>;
}