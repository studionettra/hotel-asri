import{a as e,n as t,t as n}from"./jsx-runtime-B-hcVAMW.js";import{a as r,i,r as a,t as o}from"./app-CYIZgS0d.js";import{t as s}from"./toast-B0xVjaV6.js";var c=e(t(),1),l=n();function u({children:e,title:t}){let{flash:n}=i().props;return(0,c.useEffect)(()=>{s(n)},[n]),(0,l.jsxs)(l.Fragment,{children:[(0,l.jsx)(o,{title:t,children:(0,l.jsx)(`link`,{rel:`stylesheet`,href:`/dist/assets/compiled/css/auth.css`})}),(0,l.jsx)(`div`,{id:`auth`,style:{minHeight:`100dvh`,height:`auto`},children:(0,l.jsxs)(`div`,{className:`row g-0`,style:{minHeight:`100dvh`},children:[(0,l.jsx)(`div`,{className:`col-lg-5 col-12 d-flex flex-column justify-content-center`,style:{minHeight:`100dvh`,overflowY:`auto`},children:(0,l.jsx)(`div`,{id:`auth-left`,className:`w-100 mx-auto my-auto`,style:{maxWidth:`440px`,padding:`2rem 1.75rem`},children:e})}),(0,l.jsx)(`div`,{className:`col-lg-7 d-none d-lg-block p-0`,children:(0,l.jsxs)(`div`,{id:`auth-right`,className:`position-relative overflow-hidden h-100`,children:[(0,l.jsxs)(`video`,{autoPlay:!0,loop:!0,muted:!0,playsInline:!0,style:{position:`absolute`,top:0,left:0,width:`100%`,height:`100%`,objectFit:`cover`,zIndex:1},children:[(0,l.jsx)(`source`,{src:`/mazer/video/video_hotel_asri.mp4`,type:`video/mp4`}),`Browser Anda tidak mendukung video.`]}),(0,l.jsx)(`div`,{style:{position:`absolute`,top:0,left:0,width:`100%`,height:`100%`,backgroundColor:`rgba(0,0,0,0.2)`,zIndex:2}})]})})]})})]})}function d({demoAccounts:e=[],demoMode:t=!0}){let{data:n,setData:i,post:o,processing:s,errors:d}=a({username:``,password:``,remember:!0}),[f,p]=(0,c.useState)(null),m=s||f!==null;function h(e){e.preventDefault(),o(route(`login.store`))}let g=e=>{p(e.username),r.post(route(`login.store`),{username:e.username,password:e.password,remember:!0},{onFinish:()=>p(null)})};return(0,l.jsxs)(u,{title:`Login`,children:[(0,l.jsx)(`div`,{className:`mb-3`,children:(0,l.jsx)(`a`,{href:`/`,className:`d-inline-block`,children:(0,l.jsx)(`img`,{src:`/mazer/images/logo/logo-hotel-asri.png`,alt:`Hotel Asri`,style:{height:`64px`,width:`auto`}})})}),(0,l.jsx)(`h1`,{className:`h4 fw-bold mb-1 text-body`,children:`Masuk Sistem Hotel`}),(0,l.jsx)(`p`,{className:`text-body-secondary small mb-4`,children:`Masuk dengan akun staf atau pilih akses cepat di bawah.`}),(0,l.jsxs)(`form`,{onSubmit:h,children:[(0,l.jsxs)(`div`,{className:`mb-3`,children:[(0,l.jsx)(`label`,{htmlFor:`username`,className:`form-label small fw-semibold text-body mb-1`,children:`Username`}),(0,l.jsxs)(`div`,{className:`position-relative`,children:[(0,l.jsx)(`span`,{className:`login-input-icon`,"aria-hidden":`true`,children:(0,l.jsx)(`i`,{className:`bi bi-person`})}),(0,l.jsx)(`input`,{id:`username`,type:`text`,className:`form-control login-input${d.username?` is-invalid`:``}`,placeholder:`Masukkan username`,value:n.username,onChange:e=>i(`username`,e.target.value),autoComplete:`username`,disabled:m})]}),d.username&&(0,l.jsx)(`div`,{className:`invalid-feedback d-block`,children:d.username})]}),(0,l.jsxs)(`div`,{className:`mb-3`,children:[(0,l.jsx)(`label`,{htmlFor:`password`,className:`form-label small fw-semibold text-body mb-1`,children:`Password`}),(0,l.jsxs)(`div`,{className:`position-relative`,children:[(0,l.jsx)(`span`,{className:`login-input-icon`,"aria-hidden":`true`,children:(0,l.jsx)(`i`,{className:`bi bi-shield-lock`})}),(0,l.jsx)(`input`,{id:`password`,type:`password`,className:`form-control login-input${d.password?` is-invalid`:``}`,placeholder:`Masukkan password`,value:n.password,onChange:e=>i(`password`,e.target.value),autoComplete:`current-password`,disabled:m})]}),d.password&&(0,l.jsx)(`div`,{className:`invalid-feedback d-block`,children:d.password})]}),(0,l.jsxs)(`div`,{className:`form-check mb-3`,children:[(0,l.jsx)(`input`,{className:`form-check-input`,type:`checkbox`,id:`remember`,checked:n.remember,onChange:e=>i(`remember`,e.target.checked),disabled:m}),(0,l.jsx)(`label`,{className:`form-check-label text-body-secondary small`,htmlFor:`remember`,children:`Ingat sesi saya`})]}),(0,l.jsx)(`button`,{type:`submit`,className:`btn btn-primary w-100 fw-semibold login-submit-btn`,disabled:m,children:s?(0,l.jsxs)(`span`,{className:`d-inline-flex align-items-center justify-content-center gap-2`,children:[(0,l.jsx)(`span`,{className:`spinner-border spinner-border-sm`,role:`status`,"aria-hidden":`true`}),(0,l.jsx)(`span`,{children:`Memproses...`})]}):(0,l.jsx)(`span`,{children:`Masuk`})})]}),t&&e.length>0&&(0,l.jsxs)(`div`,{className:`mt-4`,children:[(0,l.jsxs)(`div`,{className:`d-flex align-items-center gap-2 mb-2`,children:[(0,l.jsx)(`hr`,{className:`flex-grow-1 my-0 opacity-25`}),(0,l.jsx)(`span`,{className:`text-body-secondary`,style:{fontSize:`0.75rem`},children:`Atau masuk cepat`}),(0,l.jsx)(`hr`,{className:`flex-grow-1 my-0 opacity-25`})]}),(0,l.jsx)(`div`,{className:`quick-login-grid`,children:e.map(e=>{let t=f===e.username;return(0,l.jsxs)(`button`,{type:`button`,onClick:()=>!m&&g(e),disabled:m,className:`quick-login-btn${t?` is-loading`:``}`,title:`${e.role} - ${e.desc} (${e.username})`,"aria-label":`Masuk cepat sebagai ${e.role}`,children:[(0,l.jsx)(`span`,{className:`quick-login-icon`,"aria-hidden":`true`,children:(0,l.jsx)(`i`,{className:`bi ${e.icon}`})}),(0,l.jsxs)(`span`,{className:`quick-login-meta`,children:[(0,l.jsx)(`span`,{className:`quick-login-role`,children:e.role}),(0,l.jsx)(`span`,{className:`quick-login-user`,children:e.username})]}),(0,l.jsx)(`span`,{className:`quick-login-trail`,"aria-hidden":`true`,children:t?(0,l.jsx)(`span`,{className:`spinner-border spinner-border-sm text-primary`,role:`status`}):(0,l.jsx)(`i`,{className:`bi bi-arrow-right-short`})})]},e.username)})})]}),(0,l.jsx)(`style`,{children:`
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
            `})]})}export{d as default};