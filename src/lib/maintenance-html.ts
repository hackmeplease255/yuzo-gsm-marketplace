import {
  escapeHtml,
  MAINTENANCE_HEADING,
  MAINTENANCE_HOME_LABEL,
  MAINTENANCE_TEXT,
  type MaintenanceState,
} from "./maintenance";

/**
 * Server-rendered maintenance screen returned by request middleware while
 * the global maintenance switch is ON. Mirrors the React MaintenanceScreen
 * so visitors get the same professional page even without JavaScript.
 */
export function renderMaintenanceHtml(state: MaintenanceState): string {
  const message = state.message.trim();
  const messageBlock = message
    ? `<div class="team-message" role="note">
        <span class="team-message-label">Message from our team</span>
        <p>${escapeHtml(message)}</p>
      </div>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#081120">
<title>System under maintenance | TECHFIX UNLOCKER HUB</title>
<style>
  *,*::before,*::after{box-sizing:border-box}
  html,body{height:100%}
  body{
    margin:0;
    min-height:100vh;
    display:flex;
    align-items:center;
    justify-content:center;
    padding:clamp(18px,4vw,48px);
    color:#f4f7ff;
    font-family:"Inter","Segoe UI",system-ui,-apple-system,BlinkMacSystemFont,Roboto,Arial,sans-serif;
    background:
      radial-gradient(900px 520px at 50% -8%,rgba(59,130,246,.34),transparent 62%),
      radial-gradient(700px 420px at 88% 108%,rgba(245,185,66,.12),transparent 60%),
      linear-gradient(180deg,#081120 0%,#0a1529 52%,#070d19 100%);
    background-attachment:fixed;
    -webkit-font-smoothing:antialiased;
  }
  body::before{
    content:"";
    position:fixed;
    inset:0;
    pointer-events:none;
    opacity:.5;
    background-image:
      linear-gradient(rgba(120,160,255,.055) 1px,transparent 1px),
      linear-gradient(90deg,rgba(120,160,255,.055) 1px,transparent 1px);
    background-size:44px 44px;
    mask-image:radial-gradient(ellipse 80% 65% at 50% 42%,#000 20%,transparent 78%);
    -webkit-mask-image:radial-gradient(ellipse 80% 65% at 50% 42%,#000 20%,transparent 78%);
  }
  .shell{position:relative;z-index:1;width:100%;max-width:700px}
  .brand{
    display:flex;align-items:center;justify-content:center;gap:10px;
    margin:0 0 22px;font-weight:800;letter-spacing:.12em;font-size:13px;color:#dbe7ff;
  }
  .brand svg{width:26px;height:26px;color:#f5b942;flex:none}
  .brand b{color:#f5b942;font-weight:800}
  .card{
    position:relative;
    border-radius:26px;
    border:1px solid rgba(148,178,255,.2);
    background:linear-gradient(180deg,rgba(19,34,62,.94),rgba(11,23,44,.96));
    box-shadow:0 30px 80px rgba(2,8,20,.65),inset 0 1px 0 rgba(255,255,255,.06);
    padding:clamp(28px,5vw,52px);
    text-align:center;
    overflow:hidden;
  }
  .card::before{
    content:"";position:absolute;inset:0 0 auto 0;height:3px;
    background:linear-gradient(90deg,transparent,#3b82f6 30%,#f5b942 70%,transparent);
    opacity:.9;
  }
  .badge{
    display:inline-flex;align-items:center;gap:8px;
    padding:7px 14px;border-radius:999px;
    border:1px solid rgba(245,185,66,.38);
    background:rgba(245,185,66,.1);
    color:#ffd98a;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;
  }
  .badge i{
    width:8px;height:8px;border-radius:50%;background:#f5b942;
    box-shadow:0 0 0 0 rgba(245,185,66,.6);animation:pulse 1.9s ease-out infinite;
  }
  .art{
    position:relative;width:132px;height:132px;margin:26px auto 20px;
    display:flex;align-items:center;justify-content:center;
  }
  .art .ring{
    position:absolute;inset:0;border-radius:50%;
    border:2px dashed rgba(96,165,250,.55);
    animation:spin 22s linear infinite;
  }
  .art .ring.two{
    inset:13px;border:1px solid rgba(245,185,66,.35);
    animation:spin-reverse 16s linear infinite;
  }
  .art .halo{
    position:absolute;inset:24px;border-radius:50%;
    background:radial-gradient(circle at 35% 30%,rgba(96,165,250,.5),rgba(37,99,235,.16) 58%,transparent 72%);
    box-shadow:0 0 46px rgba(59,130,246,.35);
  }
  .art .core{
    position:relative;z-index:1;width:68px;height:68px;border-radius:20px;
    display:flex;align-items:center;justify-content:center;
    background:linear-gradient(145deg,#2563eb,#1d4ed8 60%,#172554);
    border:1px solid rgba(191,219,254,.4);
    box-shadow:0 12px 30px rgba(29,78,216,.45),inset 0 1px 0 rgba(255,255,255,.22);
    color:#fff;
  }
  .art .core svg{width:34px;height:34px}
  .art .dot{
    position:absolute;width:10px;height:10px;border-radius:50%;background:#f5b942;
    box-shadow:0 0 14px rgba(245,185,66,.85);
  }
  .art .dot.one{top:5px;right:24px;animation:float 3.4s ease-in-out infinite}
  .art .dot.two{bottom:12px;left:18px;width:7px;height:7px;background:#60a5fa;animation:float 3.4s ease-in-out -1.4s infinite}
  h1{
    margin:0 0 14px;
    font-size:clamp(21px,3.8vw,31px);
    line-height:1.25;
    letter-spacing:.02em;
    font-weight:800;
    color:#fff;
    text-wrap:balance;
  }
  .lead{
    margin:0 auto;
    max-width:540px;
    color:#b9c8e8;
    font-size:clamp(14px,1.8vw,16px);
    line-height:1.7;
  }
  .team-message{
    margin:24px auto 0;max-width:560px;text-align:left;
    padding:16px 18px;border-radius:14px;
    border:1px solid rgba(245,185,66,.25);
    border-left:3px solid #f5b942;
    background:rgba(245,185,66,.07);
  }
  .team-message-label{
    display:block;margin-bottom:6px;
    font-size:10.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#ffd98a;
  }
  .team-message p{margin:0;color:#f2f6ff;font-size:14.5px;line-height:1.65;white-space:pre-line;overflow-wrap:anywhere}
  .actions{margin-top:30px;display:flex;justify-content:center}
  .home-btn{
    display:inline-flex;align-items:center;justify-content:center;gap:10px;
    min-height:50px;padding:14px 28px;border-radius:13px;
    background:linear-gradient(135deg,#3b82f6,#2563eb 55%,#1d4ed8);
    color:#fff;text-decoration:none;
    font-size:13.5px;font-weight:800;letter-spacing:.09em;
    box-shadow:0 14px 34px rgba(37,99,235,.4),inset 0 1px 0 rgba(255,255,255,.24);
    transition:transform .18s ease,box-shadow .18s ease,filter .18s ease;
  }
  .home-btn:hover{transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 18px 40px rgba(37,99,235,.5),inset 0 1px 0 rgba(255,255,255,.26)}
  .home-btn:active{transform:translateY(0)}
  .home-btn:focus-visible{outline:3px solid #f5b942;outline-offset:3px}
  .home-btn svg{width:17px;height:17px}
  .foot{
    margin-top:22px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px 18px;
    color:#8194bd;font-size:12px;line-height:1.6;
  }
  .foot a{color:#9db6ea;text-decoration:none;border-bottom:1px solid rgba(157,182,234,.3)}
  .foot a:hover{color:#fff}
  .foot a:focus-visible{outline:2px solid #f5b942;outline-offset:3px;border-radius:4px}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes spin-reverse{to{transform:rotate(-360deg)}}
  @keyframes pulse{0%{box-shadow:0 0 0 0 rgba(245,185,66,.55)}70%{box-shadow:0 0 0 9px rgba(245,185,66,0)}100%{box-shadow:0 0 0 0 rgba(245,185,66,0)}}
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
  @media (max-width:520px){
    .card{border-radius:20px;padding:26px 20px 24px}
    .art{width:112px;height:112px;margin:20px auto 16px}
    .art .core{width:58px;height:58px;border-radius:17px}
    .art .core svg{width:29px;height:29px}
    .home-btn{width:100%;padding:15px 18px}
  }
  @media (prefers-reduced-motion:reduce){
    .art .ring,.art .ring.two,.art .dot,.badge i{animation:none}
    .home-btn{transition:none}
  }
</style>
</head>
<body>
<main class="shell">
  <p class="brand">
    <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 20v-7a10 10 0 0 1 19-4" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M6 20h33l-5 23H11z" fill="currentColor"/><path d="m27 23-9 11h7l-4 8 14-14h-8z" fill="#0b1730"/></svg>
    TECHFIX UNLOCKER <b>HUB</b>
  </p>
  <section class="card" role="main" aria-labelledby="maintenance-title">
    <span class="badge"><i aria-hidden="true"></i> Maintenance in progress</span>
    <div class="art" aria-hidden="true">
      <span class="ring"></span>
      <span class="ring two"></span>
      <span class="halo"></span>
      <span class="core">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.7-.7-.7-2.7z"/><path d="M17 3.5 20.5 7"/></svg>
      </span>
      <span class="dot one"></span>
      <span class="dot two"></span>
    </div>
    <h1 id="maintenance-title">${escapeHtml(MAINTENANCE_HEADING)}</h1>
    <p class="lead">${escapeHtml(MAINTENANCE_TEXT)}</p>
    ${messageBlock}
    <div class="actions">
      <a class="home-btn" href="/">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>
        ${escapeHtml(MAINTENANCE_HOME_LABEL)}
      </a>
    </div>
    <div class="foot">
      <span>TECHFIX UNLOCKER HUB</span>
      <a href="/admin/login">Administrator sign in</a>
    </div>
  </section>
</main>
</body>
</html>`;
}
