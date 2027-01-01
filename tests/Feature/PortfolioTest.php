<?php

namespace Tests\Feature;

use App\Models\ProfileSetting;
use App\Models\Project;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PortfolioTest extends TestCase
{
    use RefreshDatabase;

    public function test_home_page_displays_published_projects(): void
    {
        Project::query()->create([
            'title' => 'Portal Desa', 'slug' => 'portal-desa', 'summary' => 'Portal informasi desa.',
            'description' => 'Sistem informasi desa yang responsif.', 'database_engine' => 'MySQL',
            'tech_stack' => ['Laravel'], 'github_url' => 'https://github.com/daldall',
            'status_label' => 'Repo Only', 'is_published' => true,
        ]);

        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('portfolio/home')
            ->has('projects', 1)
            ->where('projects.0.slug', 'portal-desa')
        );
    }

    public function test_project_views_are_counted_once_per_session(): void
    {
        $project = Project::query()->create([
            'title' => 'Portal Desa', 'slug' => 'portal-desa', 'summary' => 'Portal informasi desa.',
            'description' => 'Sistem informasi desa yang responsif.', 'database_engine' => 'MySQL',
            'tech_stack' => ['Laravel'], 'github_url' => 'https://github.com/daldall',
            'status_label' => 'Repo Only', 'is_published' => true,
        ]);

        $this->withSession([])->get('/projects/portal-desa')->assertOk();
        $this->get('/projects/portal-desa')->assertOk();
        $this->assertSame(1, $project->fresh()->views_count);
    }

    public function test_contact_form_saves_valid_message_and_ignores_honeypot(): void
    {
        $data = ['name' => 'Rani', 'email' => 'rani@example.com', 'body' => 'Mari membahas proyek website ini.'];
        $this->post('/messages', [...$data, 'website' => 'spam.example'])->assertRedirect();
        $this->assertDatabaseCount('messages', 0);
        $this->post('/messages', $data)->assertRedirect();
        $this->assertDatabaseCount('messages', 1);
        $this->assertDatabaseHas('messages', ['email' => 'rani@example.com', 'is_read' => false]);
    }

    public function test_cv_download_increments_the_real_counter(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('cv/afdal.pdf', '%PDF-1.4 sample');
        ProfileSetting::query()->create(['cv_path' => 'cv/afdal.pdf', 'cv_original_name' => 'Afdal-CV.pdf']);

        $this->get('/cv/download')->assertDownload('Afdal-CV.pdf');
        $this->assertDatabaseHas('profile_settings', ['cv_downloads_count' => 1]);
    }

    public function test_admin_projects_require_authentication(): void
    {
        $this->get('/admin/projects')->assertRedirect(route('login'));
        $this->actingAs(User::factory()->create())->get('/admin/projects')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('admin/projects/index'));
    }

    public function test_project_upload_rejects_more_than_four_screenshots(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create());

        $this->post('/admin/projects', [
            'title' => 'Portal Desa',
            'slug' => 'portal-desa',
            'summary' => 'Portal informasi desa.',
            'description' => 'Sistem informasi desa yang responsif.',
            'database_engine' => 'MySQL',
            'tech_stack' => ['Laravel'],
            'github_url' => 'https://github.com/daldall',
            'status_label' => 'Repo Only',
            'sort_order' => 0,
            'images' => array_map(fn (int $index) => UploadedFile::fake()->image("screen-$index.png"), range(1, 5)),
        ])->assertSessionHasErrors('images');

        $this->assertDatabaseCount('projects', 0);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_project_update_quota_counts_retained_images_and_honors_deletions(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create());
        $project = Project::query()->create([
            'title' => 'Portal Desa', 'slug' => 'portal-desa', 'summary' => 'Portal informasi desa.',
            'description' => 'Sistem informasi desa yang responsif.', 'database_engine' => 'MySQL',
            'tech_stack' => ['Laravel'], 'github_url' => 'https://github.com/daldall',
            'status_label' => 'Repo Only', 'sort_order' => 0,
        ]);
        $images = collect(range(1, 4))->map(fn (int $index) => $project->images()->create([
            'image_path' => "projects/screen-$index.png", 'caption' => null, 'sort_order' => $index,
        ]));
        $imageIds = $images->pluck('id')->all();

        $this->post("/admin/projects/{$project->id}", [
            '_method' => 'put',
            'title' => 'Portal Desa',
            'slug' => 'portal-desa',
            'summary' => 'Portal informasi desa.',
            'description' => 'Sistem informasi desa yang responsif.',
            'database_engine' => 'MySQL',
            'tech_stack' => ['Laravel'],
            'github_url' => 'https://github.com/daldall',
            'status_label' => 'Repo Only',
            'sort_order' => 0,
            'keep_images' => $imageIds,
            'delete_images' => [$images[0]->id],
            'image_order' => $imageIds,
            'images' => [UploadedFile::fake()->image('fifth.png'), UploadedFile::fake()->image('sixth.png')],
        ])->assertSessionHasErrors('images');

        $this->assertCount(4, $project->fresh()->images);
        $this->assertDatabaseCount('projects', 1);
    }

    public function test_admin_can_create_a_project_with_a_selected_cover(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create());

        $this->post('/admin/projects', [
            'title' => 'Portal Desa',
            'slug' => 'portal-desa',
            'summary' => 'Portal informasi desa.',
            'description' => 'Sistem informasi desa yang responsif.',
            'database_engine' => 'MySQL',
            'tech_stack' => ['Laravel'],
            'github_url' => 'https://github.com/daldall',
            'status_label' => 'Repo Only',
            'sort_order' => 0,
            'images' => [UploadedFile::fake()->image('screen.png')],
            'captions' => ['new' => ['Halaman utama']],
            'cover_image' => 'new-0',
        ])->assertRedirect('/admin/projects');

        $this->assertDatabaseHas('projects', ['slug' => 'portal-desa']);
        $this->assertDatabaseHas('project_images', ['caption' => 'Halaman utama', 'is_cover' => true]);
        $this->assertCount(1, Storage::disk('public')->allFiles('projects'));
    }

    public function test_admin_can_update_a_project_with_multipart_method_spoofing(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create());
        Storage::disk('public')->put('projects/first.png', 'old screenshot');
        $project = Project::query()->create([
            'title' => 'Portal Desa', 'slug' => 'portal-desa', 'summary' => 'Portal informasi desa.',
            'description' => 'Sistem informasi desa yang responsif.', 'database_engine' => 'MySQL',
            'tech_stack' => ['Laravel'], 'github_url' => 'https://github.com/daldall',
            'status_label' => 'Repo Only', 'sort_order' => 0,
        ]);
        $image = $project->images()->create(['image_path' => 'projects/first.png', 'caption' => 'Lama', 'is_cover' => true, 'sort_order' => 1]);

        $this->post("/admin/projects/{$project->id}", [
            '_method' => 'put',
            'title' => 'Portal Desa Diperbarui',
            'slug' => 'portal-desa',
            'summary' => 'Portal informasi desa yang diperbarui.',
            'description' => 'Sistem informasi desa yang responsif dan teruji.',
            'database_engine' => 'MySQL',
            'tech_stack' => ['Laravel', 'MySQL'],
            'github_url' => 'https://github.com/daldall',
            'status_label' => 'Repo Only',
            'sort_order' => 0,
            'keep_images' => [$image->id],
            'image_order' => [$image->id],
            'captions' => ['existing' => [$image->id => 'Caption diperbarui'], 'new' => [0 => 'Screenshot tambahan']],
            'cover_image' => "existing-{$image->id}",
            'images' => [UploadedFile::fake()->image('second.png')],
        ])->assertRedirect('/admin/projects');

        $this->assertDatabaseHas('projects', ['id' => $project->id, 'title' => 'Portal Desa Diperbarui']);
        $this->assertDatabaseHas('project_images', ['id' => $image->id, 'caption' => 'Caption diperbarui', 'is_cover' => true]);
        $this->assertCount(2, $project->fresh()->images);
        $this->assertCount(2, Storage::disk('public')->allFiles('projects'));
    }

    public function test_profile_photo_can_be_replaced_with_multipart_method_spoofing(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create());
        Storage::disk('public')->put('profile/old.jpg', 'old avatar');
        $profile = ProfileSetting::query()->create(['avatar_path' => 'profile/old.jpg']);

        $this->post('/admin/profile', [
            '_method' => 'put',
            'avatar' => UploadedFile::fake()->image('new-avatar.jpg'),
        ])->assertRedirect();

        $newPath = $profile->fresh()->avatar_path;
        $this->assertNotNull($newPath);
        $this->assertTrue(Storage::disk('public')->exists($newPath));
        $this->assertFalse(Storage::disk('public')->exists('profile/old.jpg'));
    }

    public function test_admin_can_upload_and_download_a_pdf_cv(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create());

        $this->post('/admin/profile', [
            '_method' => 'put',
            'cv' => UploadedFile::fake()->createWithContent('Afdal-CV.pdf', "%PDF-1.4\nAfdal"),
        ])->assertRedirect();

        $profile = ProfileSetting::query()->firstOrFail();
        $this->assertSame('Afdal-CV.pdf', $profile->cv_original_name);
        $this->assertTrue(Storage::disk('public')->exists((string) $profile->cv_path));
        $this->get('/cv/download')->assertDownload('Afdal-CV.pdf');
        $this->assertSame(1, $profile->fresh()->cv_downloads_count);
    }

    public function test_seeding_never_resets_an_existing_admin_password(): void
    {
        Storage::fake('public');
        config()->set('portfolio.admin_password', null);
        $admin = User::factory()->create([
            'name' => 'Afdal Habibur Rahman',
            'email' => 'afdalrahman459@gmail.com',
            'password' => Hash::make('a-private-admin-password'),
        ]);
        $existingHash = $admin->password;

        $this->seed(DatabaseSeeder::class);

        $this->assertSame($existingHash, $admin->fresh()->password);
    }

    public function test_missing_pages_use_the_portfolio_not_found_page(): void
    {
        $this->get('/this-page-does-not-exist')->assertNotFound()
            ->assertInertia(fn (Assert $page) => $page->component('Errors/NotFound'));
    }
}
