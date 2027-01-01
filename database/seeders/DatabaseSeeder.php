<?php

namespace Database\Seeders;

use App\Models\ProfileSetting;
use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::query()->firstOrNew(['email' => 'afdalrahman459@gmail.com']);
        if (! $admin->exists) {
            $password = config('portfolio.admin_password');
            if (! is_string($password) || $password === '') {
                throw new RuntimeException('Set ADMIN_PASSWORD in the environment before creating the portfolio admin account.');
            }

            $admin->fill([
                'name' => 'Afdal Habibur Rahman',
                'password' => Hash::make($password),
                'email_verified_at' => now(),
            ])->save();
        }
        ProfileSetting::current();

        $project = Project::query()->updateOrCreate(['slug' => 'website-resmi-desa-singgasari'], [
            'title' => 'Website Resmi Desa Singgasari',
            'summary' => 'Portal informasi dan administrasi desa yang responsif dengan struktur layanan yang lebih mudah ditelusuri.',
            'description' => 'Website resmi Desa Singgasari dikembangkan untuk menyajikan informasi dan layanan administrasi desa dalam satu portal. Pekerjaan mencakup perancangan UI/UX responsif, pengujian kode, perbaikan bug, peningkatan performa dan keamanan, serta integrasi struktur data layanan desa.',
            'database_engine' => 'MySQL',
            'tech_stack' => ['Laravel', 'PHP', 'MySQL', 'Tailwind CSS'],
            'github_url' => 'https://github.com/daldall',
            'demo_url' => null,
            'status_label' => 'Repo Only',
            'is_featured' => true,
            'is_published' => true,
            'sort_order' => 1,
        ]);

        foreach ([
            ['singgasari-home.svg', 'Portal Desa', 'Informasi dalam satu tempat'],
            ['singgasari-services.svg', 'Layanan Desa', 'Layanan yang mudah ditelusuri'],
        ] as $index => [$name, $title, $subtitle]) {
            $path = 'projects/'.$name;
            if (! Storage::disk('public')->exists($path)) {
                $accent = $index === 0 ? '#00C67D' : '#0E6EBE';
                $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000"><rect width="1600" height="1000" fill="#F3F8FC"/><rect width="1600" height="100" fill="#0E6EBE"/><circle cx="75" cy="50" r="24" fill="#00FFA1"/><text x="125" y="64" fill="white" font-family="Arial,sans-serif" font-size="30">DESA SINGGASARI</text><rect x="110" y="190" width="1380" height="680" rx="28" fill="white" stroke="#D5E6F5" stroke-width="4"/><rect x="170" y="260" width="550" height="440" rx="20" fill="'.$accent.'" opacity=".92"/><path d="M240 590h410M240 650h320" stroke="white" stroke-width="18" stroke-linecap="round" opacity=".7"/><text x="790" y="410" fill="#06283D" font-family="Arial,sans-serif" font-size="58" font-weight="700">'.$title.'</text><text x="790" y="485" fill="#425B73" font-family="Arial,sans-serif" font-size="30">'.$subtitle.'</text><rect x="790" y="550" width="250" height="70" rx="14" fill="#00C67D"/><text x="830" y="597" fill="#06283D" font-family="Arial,sans-serif" font-size="24">Lihat informasi</text></svg>';
                Storage::disk('public')->put($path, $svg);
            }
            $project->images()->updateOrCreate(['image_path' => $path], ['caption' => $index === 0 ? 'Halaman utama portal informasi Desa Singgasari.' : 'Tampilan ringkas informasi dan layanan administrasi desa.', 'is_cover' => $index === 0, 'sort_order' => $index + 1]);
        }
    }
}
