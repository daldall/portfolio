<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreContactMessageRequest;
use App\Http\Requests\StoreProjectRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Models\ContactMessage;
use App\Models\ProfileSetting;
use App\Models\Project;
use App\Models\ProjectImage;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class PortfolioController extends Controller
{
    public function home(): Response
    {
        $profile = ProfileSetting::current();
        $projects = Project::query()->where('is_published', true)->with('images')->orderByDesc('is_featured')->orderBy('sort_order')->get();

        return Inertia::render('portfolio/home', [
            'projects' => $projects->map(fn (Project $project): array => $this->projectData($project)),
            'profile' => ['avatar' => $profile->avatar_path ? $this->publicUrl($profile->avatar_path) : null, 'hasCv' => (bool) $profile->cv_path],
        ]);
    }

    public function showProject(Request $request, string $slug): Response
    {
        $project = Project::query()->where('slug', $slug)->where('is_published', true)->with('images')->firstOrFail();
        $seen = $request->session()->get('viewed_projects', []);
        if (! in_array($project->id, $seen, true)) {
            $project->increment('views_count');
            $seen[] = $project->id;
            $request->session()->put('viewed_projects', array_slice($seen, -100));
            $project->refresh();
        }

        return Inertia::render('portfolio/project-detail', ['project' => $this->projectData($project)]);
    }

    public function downloadCv(): mixed
    {
        $profile = ProfileSetting::current();
        abort_unless($profile->cv_path && $this->publicDisk()->exists($profile->cv_path), 404);
        $profile->increment('cv_downloads_count');

        return $this->publicDisk()->download($profile->cv_path, $profile->cv_original_name ?: 'Afdal-Habibur-Rahman-CV.pdf');
    }

    public function sendMessage(StoreContactMessageRequest $request): RedirectResponse
    {
        if (filled($request->input('website'))) {
            return back()->with('success', 'Pesan berhasil dikirim.');
        }
        ContactMessage::query()->create($request->safe()->only(['name', 'email', 'body']));

        return back()->with('success', 'Terima kasih, pesan Anda sudah terkirim.');
    }

    public function adminProjects(Request $request): Response
    {
        $query = Project::query()->withCount('images')->orderBy('sort_order');
        if ($request->filled('q')) {
            $query->where('title', 'like', '%'.$request->string('q')->toString().'%');
        }
        if (in_array($request->input('status'), ['published', 'draft'], true)) {
            $query->where('is_published', $request->input('status') === 'published');
        }
        $stats = [
            'total' => Project::count(),
            'published' => Project::where('is_published', true)->count(),
            'draft' => Project::where('is_published', false)->count(),
            'views' => (int) Project::sum('views_count'),
            'cvDownloads' => (int) ProfileSetting::current()->cv_downloads_count,
        ];

        return Inertia::render('admin/projects/index', ['projects' => $query->paginate(12)->withQueryString(), 'stats' => $stats, 'filters' => $request->only('q', 'status')]);
    }

    public function createProject(): Response
    {
        return Inertia::render('admin/projects/form', ['project' => null]);
    }

    public function editProject(Project $project): Response
    {
        return Inertia::render('admin/projects/form', ['project' => $this->projectData($project->load('images'))]);
    }

    public function storeProject(StoreProjectRequest $request): RedirectResponse
    {
        $uploads = $this->storeProjectUploads($request);
        try {
            DB::transaction(function () use ($request, $uploads): void {
                $project = Project::query()->create($this->projectFields($request));
                foreach ($uploads as $upload) {
                    $project->images()->create($upload);
                }
                $this->setCover($request, $project, []);
            });
        } catch (\Throwable $exception) {
            $this->publicDisk()->delete(array_column($uploads, 'image_path'));
            throw $exception;
        }

        return to_route('admin.projects.index')->with('success', 'Proyek berhasil dibuat.');
    }

    public function updateProject(StoreProjectRequest $request, Project $project): RedirectResponse
    {
        $uploads = $this->storeProjectUploads($request);
        $removedPaths = [];
        try {
            DB::transaction(function () use ($request, $project, $uploads, &$removedPaths): void {
                $project->update($this->projectFields($request));
                $keepIds = array_map('intval', $request->input('keep_images', []));
                $deleteIds = array_map('intval', $request->input('delete_images', []));
                $keepIds = array_values(array_diff($keepIds, $deleteIds));
                foreach ($project->images as $image) {
                    if (! in_array($image->id, $keepIds, true)) {
                        $removedPaths[] = $image->image_path;
                        $image->delete();
                    }
                }
                foreach ($request->input('captions.existing', []) as $id => $caption) {
                    $project->images()->whereKey($id)->update(['caption' => $caption]);
                }
                foreach ($uploads as $upload) {
                    $project->images()->create($upload);
                }
                $this->setCover($request, $project, $uploads);
            });
        } catch (\Throwable $exception) {
            $this->publicDisk()->delete(array_column($uploads, 'image_path'));
            throw $exception;
        }
        if ($removedPaths !== []) {
            $this->publicDisk()->delete($removedPaths);
        }

        return to_route('admin.projects.index')->with('success', 'Perubahan proyek disimpan.');
    }

    /** @return array<int, array{image_path: string, caption: string|null, is_cover: bool, sort_order: int}> */
    private function storeProjectUploads(StoreProjectRequest $request): array
    {
        $uploads = [];
        try {
            foreach ($request->file('images', []) as $index => $file) {
                $caption = $request->input("captions.new.$index");
                $uploads[] = [
                    'image_path' => $this->storeUpload($file, 'projects'),
                    'caption' => is_string($caption) ? $caption : null,
                    'is_cover' => false,
                    'sort_order' => $index,
                ];
            }
        } catch (\Throwable $exception) {
            $this->publicDisk()->delete(array_column($uploads, 'image_path'));
            throw $exception;
        }

        return $uploads;
    }

    public function toggleProject(Project $project): RedirectResponse
    {
        $project->update(['is_published' => ! $project->is_published]);

        return back()->with('success', $project->is_published ? 'Proyek dipublikasikan.' : 'Proyek menjadi draft.');
    }

    public function deleteProject(Project $project): RedirectResponse
    {
        foreach ($project->images as $image) {
            $this->publicDisk()->delete($image->image_path);
        }
        $project->delete();

        return back()->with('success', 'Proyek dan seluruh gambarnya dihapus.');
    }

    public function adminProfile(): Response
    {
        $profile = ProfileSetting::current();

        return Inertia::render('admin/profile', ['profile' => ['avatar' => $profile->avatar_path ? $this->publicUrl($profile->avatar_path) : null, 'cvPath' => $profile->cv_path, 'cvName' => $profile->cv_original_name, 'cvDownloads' => $profile->cv_downloads_count, 'hasCv' => (bool) $profile->cv_path]]);
    }

    public function updateProfile(UpdateProfileRequest $request): RedirectResponse
    {
        $profile = ProfileSetting::current();
        $oldAvatarPath = $profile->avatar_path;
        $oldCvPath = $profile->cv_path;
        $newPaths = [];
        try {
            $avatar = $request->file('avatar');
            if ($request->boolean('remove_avatar') || $avatar instanceof UploadedFile) {
                $profile->avatar_path = $avatar instanceof UploadedFile
                    ? $this->storeUpload($avatar, 'profile')
                    : null;
                if ($profile->avatar_path !== null) {
                    $newPaths[] = $profile->avatar_path;
                }
            }
            $cv = $request->file('cv');
            if ($request->boolean('remove_cv') || $cv instanceof UploadedFile) {
                $profile->cv_path = $cv instanceof UploadedFile
                    ? $this->storeUpload($cv, 'cv')
                    : null;
                if ($profile->cv_path !== null) {
                    $newPaths[] = $profile->cv_path;
                }
                $profile->cv_original_name = $cv instanceof UploadedFile
                    ? $cv->getClientOriginalName()
                    : null;
            }
            $profile->save();
        } catch (\Throwable $exception) {
            $this->publicDisk()->delete($newPaths);
            throw $exception;
        }
        $pathsToDelete = array_values(array_filter([
            $oldAvatarPath !== $profile->avatar_path ? $oldAvatarPath : null,
            $oldCvPath !== $profile->cv_path ? $oldCvPath : null,
        ]));
        if ($pathsToDelete !== []) {
            $this->publicDisk()->delete($pathsToDelete);
        }

        return back()->with('success', 'Profil dan dokumen diperbarui.');
    }

    public function adminMessages(Request $request): Response
    {
        $query = ContactMessage::query()->latest();
        if ($request->input('filter') === 'unread') {
            $query->where('is_read', false);
        }

        return Inertia::render('admin/messages', ['messages' => $query->paginate(15)->withQueryString(), 'filter' => $request->input('filter', 'all')]);
    }

    public function readMessage(ContactMessage $message): RedirectResponse
    {
        $message->update(['is_read' => true, 'read_at' => now()]);

        return back();
    }

    public function deleteMessage(ContactMessage $message): RedirectResponse
    {
        $message->delete();

        return back()->with('success', 'Pesan dihapus.');
    }

    /** @return array<string, mixed> */
    private function projectFields(StoreProjectRequest $request): array
    {
        return [...$request->safe()->only(['title', 'slug', 'summary', 'description', 'database_engine', 'tech_stack', 'github_url', 'demo_url', 'status_label', 'sort_order']), 'is_featured' => $request->boolean('is_featured'), 'is_published' => $request->boolean('is_published')];
    }

    /** @param array<int, array{image_path: string, caption: string|null, is_cover: bool, sort_order: int}> $uploads */
    private function setCover(StoreProjectRequest $request, Project $project, array $uploads): void
    {
        $cover = (string) $request->input('cover_image', '');
        $project->images()->update(['is_cover' => false]);
        if (str_starts_with($cover, 'existing-')) {
            $coverId = (int) substr($cover, 9);
            $project->images()->whereKey($coverId)->update(['is_cover' => true]);
        } elseif (str_starts_with($cover, 'new-')) {
            $coverIndex = (int) substr($cover, 4);
            $coverPath = $uploads[$coverIndex]['image_path'] ?? null;
            if ($coverPath !== null) {
                $project->images()->where('image_path', $coverPath)->update(['is_cover' => true]);
            }
        }
        if (! $project->images()->where('is_cover', true)->exists()) {
            $project->images()->orderBy('sort_order')->first()?->update(['is_cover' => true]);
        }

        $orderedIds = array_values(array_filter(array_map('intval', $request->input('image_order', []))));
        foreach ($orderedIds as $index => $id) {
            $project->images()->whereKey($id)->update(['sort_order' => $index + 1]);
        }
        $nextOrder = count($orderedIds) + 1;
        foreach ($uploads as $upload) {
            $project->images()->where('image_path', $upload['image_path'])->update(['sort_order' => $nextOrder++]);
        }
    }

    /** @return array<string, mixed> */
    private function projectData(Project $project): array
    {
        return [...$project->toArray(), 'images' => $project->images->map(fn (ProjectImage $image): array => ['id' => $image->id, 'url' => $this->publicUrl($image->image_path), 'caption' => $image->caption, 'is_cover' => $image->is_cover, 'sort_order' => $image->sort_order])->values()];
    }

    private function publicDisk(): FilesystemAdapter
    {
        return Storage::disk('public');
    }

    private function publicUrl(string $path): string
    {
        return $this->publicDisk()->url($path);
    }

    private function storeUpload(UploadedFile $file, string $directory): string
    {
        $path = $file->store($directory, 'public');
        if ($path === false) {
            throw new RuntimeException('File gagal disimpan.');
        }

        return $path;
    }
}
