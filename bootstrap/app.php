<?php

use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpKernel\Exception\HttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trustProxies(at: '*');

        $middleware->web(append: [
            \App\Http\Middleware\HandleInertiaRequests::class,
        ]);

        $middleware->alias([
            'permission'         => \Spatie\Permission\Middleware\PermissionMiddleware::class,
            'role'               => \Spatie\Permission\Middleware\RoleMiddleware::class,
            'role_or_permission' => \Spatie\Permission\Middleware\RoleOrPermissionMiddleware::class,
            'active'             => \App\Http\Middleware\EnsureUserIsActive::class,
            'nocache'            => \App\Http\Middleware\NoCache::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*'),
        );

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if (! $request->expectsJson() && ! $request->is('api/*')) {
                if ($request->hasSession()) {
                    $request->session()->flash('warning', 'Sesi Anda telah berakhir, silakan login kembali.');
                }

                return redirect()->route('login');
            }
        });

        $exceptions->render(function (HttpException $e, Request $request) {
            if (($e->getStatusCode() === 419 || $e->getPrevious() instanceof TokenMismatchException)
                && ! $request->expectsJson()
                && ! $request->is('api/*')) {
                if ($request->hasSession()) {
                    $message = Auth::check()
                        ? 'Halaman kedaluwarsa (419), silakan ulangi kembali.'
                        : 'Halaman kedaluwarsa (419), silakan login kembali.';
                    $request->session()->flash('warning', $message);
                }

                return Auth::check()
                    ? redirect()->back()
                    : redirect()->route('login');
            }
        });
    })->create();
