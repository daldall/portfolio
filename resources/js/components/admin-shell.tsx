import { Link, router, usePage } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import type { PropsWithChildren } from 'react';

export default function AdminShell({ children }: PropsWithChildren) {
    const { flash } = usePage<{ flash: { success?: string | null } }>().props;
    return <div className="admin-shell"><header className="admin-nav"><div className="admin-nav-inner"><Link href="/admin/projects" className="brand">Afdal <span style={{ color: '#00FFA1' }}>·</span> Admin</Link><nav className="admin-nav-links" aria-label="Navigasi admin"><Link href="/admin/projects">Proyek</Link><Link href="/admin/profile">Profil &amp; CV</Link><Link href="/admin/messages">Kotak masuk</Link><a href="/" target="_blank" rel="noreferrer">Lihat situs</a></nav><button className="small-btn" onClick={() => router.post('/logout')}><LogOut size={15} /> Keluar</button></div></header><main className="admin-main">{flash.success && <div className="flash" role="status">{flash.success}</div>}{children}</main></div>;
}
