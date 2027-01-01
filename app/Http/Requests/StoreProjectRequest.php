<?php

namespace App\Http\Requests;

use App\Models\Project;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $stack = $this->input('tech_stack', []);
        if (is_string($stack)) {
            $this->merge(['tech_stack' => array_values(array_filter(array_map('trim', explode(',', $stack))))]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $slugRule = Rule::unique('projects', 'slug');
        $project = $this->route('project');
        if ($project instanceof Project) {
            $slugRule->ignore($project->getKey());
        }

        return [
            'title' => ['required', 'string', 'max:160'],
            'slug' => ['required', 'string', 'max:180', 'alpha_dash', $slugRule],
            'summary' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:10000'],
            'database_engine' => ['required', 'string', 'max:80'],
            'tech_stack' => ['required', 'array', 'min:1', 'max:20'],
            'tech_stack.*' => ['required', 'string', 'max:40'],
            'github_url' => ['required', 'url', 'max:255'],
            'demo_url' => ['nullable', 'url', 'max:255'],
            'status_label' => ['required', 'string', 'max:60'],
            'is_featured' => ['sometimes', 'boolean'],
            'is_published' => ['sometimes', 'boolean'],
            'sort_order' => ['required', 'integer', 'min:0'],
            'images' => ['sometimes', 'array', 'max:4'],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:3072'],
            'keep_images' => ['sometimes', 'array', 'max:4'],
            'keep_images.*' => ['integer', 'distinct'],
            'image_order' => ['sometimes', 'array', 'max:4'],
            'image_order.*' => ['integer', 'distinct'],
            'captions' => ['sometimes', 'array'],
            'captions.existing' => ['sometimes', 'array'],
            'captions.existing.*' => ['nullable', 'string', 'max:2000'],
            'captions.new' => ['sometimes', 'array'],
            'captions.new.*' => ['nullable', 'string', 'max:2000'],
            'cover_image' => ['nullable', 'string', 'max:40'],
            'delete_images' => ['sometimes', 'array'],
            'delete_images.*' => ['integer', 'distinct'],
        ];
    }

    /** @return array<int, callable(Validator): void> */
    public function after(): array
    {
        return [function (Validator $validator): void {
            $project = $this->route('project');
            if (! $project instanceof Project) {
                return;
            }
            $keepInput = $this->input('keep_images', []);
            $deleteInput = $this->input('delete_images', []);
            $deletedIds = is_array($deleteInput) ? array_map('intval', $deleteInput) : [];
            $keptIds = is_array($keepInput) ? array_map('intval', $keepInput) : [];
            $keptIds = array_values(array_diff($keptIds, $deletedIds));
            $keptCount = $project->images()->whereIn('id', $keptIds)->whereNotIn('id', $deletedIds)->count();
            $files = $this->allFiles()['images'] ?? [];
            $newCount = is_array($files) ? count($files) : 0;
            if ($keptCount + $newCount > 4) {
                $validator->errors()->add('images', 'Maksimal 4 gambar. Hapus gambar lama sebelum menambahkan gambar baru.');
            }
        }];
    }

    public function messages(): array
    {
        return ['images.*.max' => 'Setiap gambar maksimal berukuran 3 MB.', 'images.*.mimes' => 'Gunakan gambar JPG, PNG, atau WebP.'];
    }
}
