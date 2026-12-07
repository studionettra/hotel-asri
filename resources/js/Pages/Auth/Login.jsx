import { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import AuthLayout from '@/Layouts/AuthLayout';

export default function Login({ demoAccounts = [], demoMode = true }) {
    const { data, setData, post, processing, errors } = useForm({
        username: '',
        password: '',
        remember: true,
    });

    const [loadingUser, setLoadingUser] = useState(null);
    const isSubmitting = processing || loadingUser !== null;

    function submit(e) {
        e.preventDefault();
        post(route('login.store'));
    }

    const handleQuickLogin = (account) => {
        setLoadingUser(account.username);
        router.post(route('login.store'), {
            username: account.username,
            password: account.password,
            remember: true,
        }, {
            onFinish: () => setLoadingUser(null),
        });
    };

    return (
        <AuthLayout title="Login">
            <div className="mb-3">
                <a href="/" className="d-inline-block">
                    <img
                        src="/mazer/images/logo/logo-hotel-asri.png"
                        alt="Hotel Asri"
                        style={{ height: '64px', width: 'auto' }}
                    />
                </a>
            </div>

            <h1 className="h4 fw-bold mb-1 text-body">Masuk Sistem Hotel</h1>
            <p className="text-body-secondary small mb-4">
                Masuk dengan akun staf atau pilih akses cepat di bawah.
            </p>

            <form onSubmit={submit}>
                <div className="mb-3">
                    <label htmlFor="username" className="form-label small fw-semibold text-body mb-1">
                        Username
                    </label>
                    <div className="position-relative">
                        <span className="login-input-icon" aria-hidden="true">
                            <i className="bi bi-person"></i>
                        </span>
                        <input
                            id="username"
                            type="text"
                            className={`form-control login-input${errors.username ? ' is-invalid' : ''}`}
                            placeholder="Masukkan username"
                            value={data.username}
                            onChange={e => setData('username', e.target.value)}
                            autoComplete="username"
                            disabled={isSubmitting}
                        />
                    </div>
                    {errors.username && (
                        <div className="invalid-feedback d-block">{errors.username}</div>
                    )}
                </div>

                <div className="mb-3">
                    <label htmlFor="password" className="form-label small fw-semibold text-body mb-1">
                        Password
                    </label>
                    <div className="position-relative">
                        <span className="login-input-icon" aria-hidden="true">
                            <i className="bi bi-shield-lock"></i>
                        </span>
                        <input
                            id="password"
                            type="password"
                            className={`form-control login-input${errors.password ? ' is-invalid' : ''}`}
                            placeholder="Masukkan password"
                            value={data.password}
                            onChange={e => setData('password', e.target.value)}
                            autoComplete="current-password"
                            disabled={isSubmitting}
                        />
                    </div>
                    {errors.password && (
                        <div className="invalid-feedback d-block">{errors.password}</div>
                    )}
                </div>

                <div className="form-check mb-3">
                    <input
                        className="form-check-input"
                        type="checkbox"
                        id="remember"
                        checked={data.remember}
                        onChange={e => setData('remember', e.target.checked)}
                        disabled={isSubmitting}
                    />
                    <label className="form-check-label text-body-secondary small" htmlFor="remember">
                        Ingat sesi saya
                    </label>
                </div>

                <button
                    type="submit"
                    className="btn btn-primary w-100 fw-semibold login-submit-btn"
                    disabled={isSubmitting}
                >
                    {processing ? (
                        <span className="d-inline-flex align-items-center justify-content-center gap-2">
                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                            <span>Memproses...</span>
                        </span>
                    ) : (
                        <span>Masuk</span>
                    )}
                </button>
            </form>

            {demoMode && demoAccounts.length > 0 && (
                <div className="mt-4">
                    <div className="d-flex align-items-center gap-2 mb-2">
                        <hr className="flex-grow-1 my-0 opacity-25" />
                        <span className="text-body-secondary" style={{ fontSize: '0.75rem' }}>
                            Atau masuk cepat
                        </span>
                        <hr className="flex-grow-1 my-0 opacity-25" />
                    </div>

                    <div className="quick-login-grid">
                        {demoAccounts.map(account => {
                            const isCurrentLoading = loadingUser === account.username;
                            return (
                                <button
                                    key={account.username}
                                    type="button"
                                    onClick={() => !isSubmitting && handleQuickLogin(account)}
                                    disabled={isSubmitting}
                                    className={`quick-login-btn${isCurrentLoading ? ' is-loading' : ''}`}
                                    title={`${account.role} - ${account.desc} (${account.username})`}
                                    aria-label={`Masuk cepat sebagai ${account.role}`}
                                >
                                    <span className="quick-login-icon" aria-hidden="true">
                                        <i className={`bi ${account.icon}`}></i>
                                    </span>
                                    <span className="quick-login-meta">
                                        <span className="quick-login-role">{account.role}</span>
                                        <span className="quick-login-user">{account.username}</span>
                                    </span>
                                    <span className="quick-login-trail" aria-hidden="true">
                                        {isCurrentLoading ? (
                                            <span className="spinner-border spinner-border-sm text-primary" role="status"></span>
                                        ) : (
                                            <i className="bi bi-arrow-right-short"></i>
                                        )}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            <style>{`
                .login-input {
                    padding-left: 2.35rem;
                    padding-top: 0.55rem;
                    padding-bottom: 0.55rem;
                    border-radius: 0.5rem;
                    font-size: 0.925rem;
                }
                .login-input-icon {
                    position: absolute;
                    left: 0.85rem;
                    top: 50%;
                    transform: translateY(-50%);
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    color: var(--bs-secondary-color);
                    pointer-events: none;
                    font-size: 0.95rem;
                    line-height: 1;
                    z-index: 4;
                }
                .login-submit-btn {
                    border-radius: 0.5rem;
                    padding: 0.6rem 1rem;
                    font-size: 0.95rem;
                    transition: transform 0.14s ease, box-shadow 0.14s ease;
                }
                .login-submit-btn:active:not(:disabled) {
                    transform: scale(0.98);
                }
                .quick-login-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 0.5rem;
                }
                @media (max-width: 420px) {
                    .quick-login-grid {
                        grid-template-columns: 1fr;
                    }
                }
                .quick-login-btn {
                    display: flex;
                    align-items: center;
                    gap: 0.55rem;
                    width: 100%;
                    padding: 0.48rem 0.65rem;
                    border-radius: 0.5rem;
                    border: 1px solid var(--bs-border-color);
                    background-color: var(--bs-tertiary-bg);
                    color: var(--bs-body-color);
                    text-align: left;
                    cursor: pointer;
                    transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.12s ease;
                }
                .quick-login-btn:hover:not(:disabled) {
                    border-color: var(--bs-primary);
                    background-color: var(--bs-body-bg);
                }
                .quick-login-btn:active:not(:disabled) {
                    transform: scale(0.98);
                }
                .quick-login-btn:focus-visible {
                    outline: 2px solid var(--bs-primary);
                    outline-offset: 2px;
                }
                .quick-login-btn:disabled {
                    opacity: 0.65;
                    cursor: not-allowed;
                }
                .quick-login-btn.is-loading {
                    border-color: var(--bs-primary);
                }
                .quick-login-icon {
                    width: 28px;
                    height: 28px;
                    flex-shrink: 0;
                    border-radius: 0.375rem;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    background-color: rgba(var(--bs-primary-rgb), 0.12);
                    border: 1px solid rgba(var(--bs-primary-rgb), 0.18);
                    color: var(--bs-primary);
                    font-size: 0.85rem;
                    line-height: 1;
                }
                .quick-login-meta {
                    display: flex;
                    flex-direction: column;
                    min-width: 0;
                    flex: 1;
                    line-height: 1.2;
                }
                .quick-login-role {
                    font-size: 0.8rem;
                    font-weight: 600;
                    color: var(--bs-body-color);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .quick-login-user {
                    font-size: 0.7rem;
                    color: var(--bs-secondary-color);
                    font-family: var(--bs-font-monospace);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .quick-login-trail {
                    flex-shrink: 0;
                    color: var(--bs-secondary-color);
                    font-size: 1rem;
                    line-height: 1;
                    opacity: 0.55;
                    transition: opacity 0.15s ease, transform 0.15s ease, color 0.15s ease;
                }
                .quick-login-btn:hover:not(:disabled) .quick-login-trail {
                    opacity: 1;
                    color: var(--bs-primary);
                    transform: translateX(2px);
                }
            `}</style>
        </AuthLayout>
    );
}
