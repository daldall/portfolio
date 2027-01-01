import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowDown, ArrowUp, ImagePlus, Save, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import AdminShell from '@/components/admin-shell';
import type { PortfolioProject } from '@/types/portfolio';

type Props = { project: PortfolioProject | null };
type Captions = { existing: Record<string, string>; new: Record<string, string> };

export default function ProjectForm({ project }: Props) {
    const originalImages = project?.images ?? [];
    const [imageOrder, setImageOrder] = useState(originalImages.map((image) => image.id));
    const [fileNames, setFileNames] = useState<string[]>([]);
    const [quotaMessage, setQuotaMessage] = useState('');
    const form = useForm({ title: project?.title ?? '', slug: project?.slug ?? '', summary: project?.summary ?? '', description: project?.description ?? '', database_engine: project?.database_engine ?? 'MySQL', tech_stack: project?.tech_stack?.join(', ') ?? '', github_url: project?.github_url ?? 'https://github.com/daldall', demo_url: project?.demo_url ?? '', status_label: project?.status_label ?? 'Repo Only', is_featured: project?.is_featured ?? false, is_published: project?.is_published ?? false, sort_order: project?.sort_order ?? 0, images: [] as File[], keep_images: originalImages.map((image) => image.id), delete_images: [] as number[], image_order: originalImages.map((image) => image.id), captions: { existing: Object.fromEntries(originalImages.map((image) => [String(image.id), image.caption ?? ''])), new: {} } as Captions, cover_image: originalImages.find((image) => image.is_cover) ? `existing-${originalImages.find((image) => image.is_cover)?.id}` : '' });
    const remaining = useMemo(() => form.data.keep_images.filter((id) => !form.data.delete_images.includes(id)).length, [form.data.keep_images, form.data.delete_images]);
    const change = (key: 'title' | 'slug', value: string) => { form.setData(key, value); if (key === 'title' && !project) form.setData('slug', value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')); };
    const setCaption = (kind: 'existing' | 'new', key: string, value: string) => form.setData('captions', { ...form.data.captions, [kind]: { ...form.data.captions[kind], [key]: value } });
    const removeExisting = (id: number) => {
        const deleting = form.data.delete_images.includes(id);
        form.setData('delete_images', deleting ? form.data.delete_images.filter((item) => item !== id) : [...form.data.delete_images, id]);
        form.setData('keep_images', deleting ? [...form.data.keep_images, id] : form.data.keep_images.filter((item) => item !== id));
    };
    const selectFiles = (files: FileList | null) => {
        const selected = Array.from(files ?? []);
        const capacity = Math.max(0, 4 - remaining);
        const accepted = selected.slice(0, capacity);
        setQuotaMessage(selected.length > capacity ? `Kuota hanya menyisakan ${capacity} gambar. File sisanya tidak ditambahkan.` : '');
        setFileNames(accepted.map((file) => file.name));
        form.setData('images', accepted);
        form.setData('captions', { ...form.data.captions, new: Object.fromEntries(accepted.map((_, index) => [String(index), ''])) });
    };
    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (project) {
            form.transform((data) => ({ ...data, _method: 'put' }));
            form.post(`/admin/projects/${project.id}`, { forceFormData: true });
        }
        else form.post('/admin/projects', { forceFormData: true });
    };
    const moveImage = (id: number, direction: number) => setImageOrder((order) => {
        const index = order.indexOf(id);
        const target = index + direction;
        if (target < 0 || target >= order.length) return order;
        const result = [...order];
        [result[index], result[target]] = [result[target], result[index]];
        form.setData('image_order', result);
        return result;
    });
    const orderedImages = imageOrder.map((id) => originalImages.find((image) => image.id === id)).filter((image): image is NonNullable<typeof image> => Boolean(image));
    return <AdminShell><Head title={project ? 'Edit Proyek' : 'Proyek Baru'} /><div className="admin-title"><div><span className="index-label" style={{ color: '#0B66B0' }}>KONTEN / PROYEK</span><h1>{project ? 'Edit proyek' : 'Proyek baru'}</h1></div><Link className="small-btn" href="/admin/projects">Kembali</Link></div><form className="admin-form" onSubmit={submit}>
        <section className="panel"><h3>Informasi proyek</h3><div className="timeline-grid"><Field label="Judul" error={form.errors.title}><input id="title" value={form.data.title} onChange={(event) => change('title', event.target.value)} required maxLength={160} /></Field><Field label="Slug" error={form.errors.slug}><input id="slug" value={form.data.slug} onChange={(event) => change('slug', event.target.value)} required maxLength={180} /></Field><Field label="Ringkasan" error={form.errors.summary}><input id="summary" value={form.data.summary} onChange={(event) => form.setData('summary', event.target.value)} required maxLength={255} /></Field><Field label="Database engine" error={form.errors.database_engine}><input id="database_engine" value={form.data.database_engine} onChange={(event) => form.setData('database_engine', event.target.value)} required /></Field><Field label="GitHub URL" error={form.errors.github_url}><input id="github_url" type="url" value={form.data.github_url} onChange={(event) => form.setData('github_url', event.target.value)} required /></Field><Field label="Demo URL (opsional)" error={form.errors.demo_url}><input id="demo_url" type="url" value={form.data.demo_url} onChange={(event) => form.setData('demo_url', event.target.value)} /></Field><Field label="Status proyek" error={form.errors.status_label}><input id="status_label" value={form.data.status_label} onChange={(event) => form.setData('status_label', event.target.value)} required /></Field><Field label="Urutan proyek" error={form.errors.sort_order}><input id="sort_order" type="number" min="0" value={form.data.sort_order} onChange={(event) => form.setData('sort_order', Number(event.target.value))} /></Field></div><div className="form-field" style={{ marginTop: 16 }}><label htmlFor="description">Deskripsi lengkap</label><textarea id="description" value={form.data.description} onChange={(event) => form.setData('description', event.target.value)} required maxLength={10000} />{form.errors.description && <small className="form-error">{form.errors.description}</small>}</div><div className="form-field" style={{ marginTop: 16 }}><label htmlFor="tech_stack">Tech stack, pisahkan dengan koma</label><input id="tech_stack" value={form.data.tech_stack} onChange={(event) => form.setData('tech_stack', event.target.value)} placeholder="Laravel, MySQL, React" required />{form.errors.tech_stack && <small className="form-error">{form.errors.tech_stack}</small>}</div><div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginTop: 16 }}><label><input type="checkbox" checked={form.data.is_featured} onChange={(event) => form.setData('is_featured', event.target.checked)} /> Proyek unggulan</label><label><input type="checkbox" checked={form.data.is_published} onChange={(event) => form.setData('is_published', event.target.checked)} /> Published</label></div></section>
        <section className="panel"><h3>Screenshot <span className="font-mono">{remaining + form.data.images.length} / 4 gambar</span></h3><p style={{ color: '#425B73', fontSize: 13 }}>JPG, PNG, atau WebP. Maksimal 3 MB per gambar.</p>{form.errors.images && <p className="form-error">{form.errors.images}</p>}<div className="image-manage">{orderedImages.filter((image) => !form.data.delete_images.includes(image.id)).map((image) => <div className="image-manage-card" key={image.id}><img src={image.url} alt={image.caption || project?.title} /><label style={{ display: 'block', margin: '8px 0' }}><input type="radio" name="cover_image" checked={form.data.cover_image === `existing-${image.id}`} onChange={() => form.setData('cover_image', `existing-${image.id}`)} /> Gambar cover</label><div className="form-field"><label htmlFor={`caption-${image.id}`}>Caption slide</label><textarea id={`caption-${image.id}`} style={{ minHeight: 76 }} value={form.data.captions.existing[String(image.id)] ?? ''} onChange={(event) => setCaption('existing', String(image.id), event.target.value)} /></div><div className="admin-actions" style={{ marginTop: 8 }}><button type="button" className="small-btn" aria-label="Geser gambar naik" onClick={() => moveImage(image.id, -1)}><ArrowUp size={14} /></button><button type="button" className="small-btn" aria-label="Geser gambar turun" onClick={() => moveImage(image.id, 1)}><ArrowDown size={14} /></button><button type="button" className="small-btn danger" onClick={() => removeExisting(image.id)}><Trash2 size={14} /> Hapus gambar</button></div></div>)}</div><div style={{ marginTop: 16 }}><label className="small-btn" style={{ gap: 8, width: 'fit-content', cursor: remaining + form.data.images.length >= 4 ? 'not-allowed' : 'pointer', opacity: remaining + form.data.images.length >= 4 ? .5 : 1 }}><ImagePlus size={16} /> Tambah gambar<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={remaining + form.data.images.length >= 4} onChange={(event) => selectFiles(event.target.files)} style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} /></label></div>{quotaMessage && <p className="form-error" role="status">{quotaMessage}</p>}{Object.entries(form.errors).filter(([key]) => key === 'images' || key.startsWith('images.')).map(([key, error]) => <p className="form-error" key={key}>{error}</p>)}{fileNames.map((name, index) => <div className="panel" style={{ marginTop: 12, padding: 14 }} key={`${name}-${index}`}><label style={{ display: 'block', marginBottom: 8 }}><input type="radio" name="new-cover" checked={form.data.cover_image === `new-${index}`} onChange={() => form.setData('cover_image', `new-${index}`)} /> Jadikan cover: {name}</label><div className="form-field"><label htmlFor={`new-caption-${index}`}>Caption slide</label><input id={`new-caption-${index}`} value={form.data.captions.new[String(index)] ?? ''} onChange={(event) => setCaption('new', String(index), event.target.value)} /></div></div>)}{form.errors['images.0'] && <p className="form-error">{form.errors['images.0']}</p>}</section>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><button className="primary-btn" type="submit" disabled={form.processing}><Save size={16} />{form.processing ? 'Menyimpan...' : 'Simpan proyek'}</button><button className="small-btn" type="button" onClick={() => router.visit('/admin/projects')}>Batal</button></div>
    </form></AdminShell>;
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
    const id = ({ 'Demo URL (opsional)': 'demo_url', 'Urutan proyek': 'sort_order' } as Record<string, string>)[label] ?? label.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    return <div className="form-field"><label htmlFor={id}>{label}</label>{children}{error && <small className="form-error">{error}</small>}</div>;
}
