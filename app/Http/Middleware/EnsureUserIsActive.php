<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user && ! $user->is_active) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            Inertia::clearHistory();

            return redirect()->route('login')
                ->with('error', 'Akun Anda tidak aktif. Hubungi Administrator.')
                ->withErrors([
                    'username' => 'Akun Anda tidak aktif. Hubungi Administrator.',
                ]);
        }

        return $next($request);
    }
}
