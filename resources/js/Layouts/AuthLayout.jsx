import { useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import { showFlashToast } from '@/utils/toast';

export default function AuthLayout({ children, title }) {
    const { flash } = usePage().props;

    useEffect(() => {
        showFlashToast(flash);
    }, [flash]);

    return (
        <>
            <Head title={title}>
                <link rel="stylesheet" href="/dist/assets/compiled/css/auth.css" />
            </Head>
            <div id="auth" style={{ minHeight: '100dvh', height: 'auto' }}>
                <div className="row g-0" style={{ minHeight: '100dvh' }}>
                    <div
                        className="col-lg-5 col-12 d-flex flex-column justify-content-center"
                        style={{ minHeight: '100dvh', overflowY: 'auto' }}
                    >
                        <div
                            id="auth-left"
                            className="w-100 mx-auto my-auto"
                            style={{ maxWidth: '440px', padding: '2rem 1.75rem' }}
                        >
                            {children}
                        </div>
                    </div>
                    <div className="col-lg-7 d-none d-lg-block p-0">
                        <div id="auth-right" className="position-relative overflow-hidden h-100">
                            <video
                                autoPlay
                                loop
                                muted
                                playsInline
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    zIndex: 1
                                }}
                            >
                                <source src="/mazer/video/video_hotel_asri.mp4" type="video/mp4" />
                                Browser Anda tidak mendukung video.
                            </video>
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                height: '100%',
                                backgroundColor: 'rgba(0,0,0,0.2)', // Slight dark overlay
                                zIndex: 2
                            }}></div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
