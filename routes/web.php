<?php

use App\Http\Controllers\PortfolioController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']))->name('health');
Route::get('/', [PortfolioController::class, 'home'])->name('home');
Route::get('/projects/{slug}', [PortfolioController::class, 'showProject'])->name('projects.show');
Route::get('/cv/download', [PortfolioController::class, 'downloadCv'])->name('cv.download');
Route::post('/messages', [PortfolioController::class, 'sendMessage'])->middleware('throttle:3,10')->name('messages.store');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [PortfolioController::class, 'adminProjects'])->name('dashboard');
});

Route::middleware('auth')->prefix('admin')->name('admin.')->group(function (): void {
    Route::get('/projects', [PortfolioController::class, 'adminProjects'])->name('projects.index');
    Route::get('/projects/create', [PortfolioController::class, 'createProject'])->name('projects.create');
    Route::post('/projects', [PortfolioController::class, 'storeProject'])->name('projects.store');
    Route::get('/projects/{project}/edit', [PortfolioController::class, 'editProject'])->name('projects.edit');
    Route::put('/projects/{project}', [PortfolioController::class, 'updateProject'])->name('projects.update');
    Route::patch('/projects/{project}/toggle', [PortfolioController::class, 'toggleProject'])->name('projects.toggle');
    Route::delete('/projects/{project}', [PortfolioController::class, 'deleteProject'])->name('projects.delete');
    Route::get('/profile', [PortfolioController::class, 'adminProfile'])->name('profile');
    Route::put('/profile', [PortfolioController::class, 'updateProfile'])->name('profile.update');
    Route::get('/messages', [PortfolioController::class, 'adminMessages'])->name('messages.index');
    Route::patch('/messages/{message}/read', [PortfolioController::class, 'readMessage'])->name('messages.read');
    Route::delete('/messages/{message}', [PortfolioController::class, 'deleteMessage'])->name('messages.delete');
});

require __DIR__.'/settings.php';
