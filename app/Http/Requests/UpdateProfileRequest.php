<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'avatar' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:3072'],
            'cv' => ['nullable', 'file', 'mimes:pdf', 'max:5120'],
            'remove_avatar' => ['sometimes', 'boolean'],
            'remove_cv' => ['sometimes', 'boolean'],
        ];
    }
}
