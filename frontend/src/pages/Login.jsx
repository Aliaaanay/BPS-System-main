import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, MessageCircle, Phone, ShieldCheck, X } from 'lucide-react';
import api from '../api';
import bpsPhoto from '../assets/bps-depan.png';
import bpsLogo from '../assets/bps-logo-new.png';
import { buildAdminWhatsappUrl } from '../utils/contactAdmin';
import { recordLoginHistory } from '../utils/loginHistory';

const googleCallbackParams = new URLSearchParams(window.location.search);
const googleCallbackToken = googleCallbackParams.get('googleToken') || '';
const googleCallbackError = googleCallbackParams.get('googleError') || '';
const googleCallbackNotice = googleCallbackParams.get('googleNotice') || '';

function Login() {
  const [useEmail, setUseEmail] = useState(true);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState(googleCallbackError);
  const [notice, setNotice] = useState(googleCallbackNotice);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const navigate = useNavigate();

  const adminWhatsappUrl = buildAdminWhatsappUrl({ email: identifier });

  const saveSession = (token, fallbackEmail = '') => {
    localStorage.setItem('token', token);
    try {
      const base64Url = token.split('.')[1];
      const decoded = JSON.parse(atob(base64Url.replace(/-/g, '+').replace(/_/g, '/')));
      localStorage.setItem('role', decoded.role || '');
      localStorage.setItem('userEmail', decoded.email || fallbackEmail);
      localStorage.setItem('profilePhoto', decoded.profilePhoto || '');
      recordLoginHistory({ email: decoded.email || fallbackEmail, role: decoded.role || '' });
    } catch {
      localStorage.setItem('userEmail', fallbackEmail);
      recordLoginHistory({ email: fallbackEmail, role: '' });
    }
    navigate('/');
  };

  useEffect(() => {
    if (googleCallbackToken) {
      window.history.replaceState({}, document.title, '/login');
      saveSession(googleCallbackToken, '');
      return;
    }

    if (googleCallbackError || googleCallbackNotice) {
      window.history.replaceState({}, document.title, '/login');
    }
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();
    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier || !password) {
      setError('Harap isi semua kolom.');
      return;
    }

    setLoading(true);
    setError('');
    setNotice('');
    try {
      const payload = { password };
      if (useEmail) payload.email = cleanIdentifier.toLowerCase();
      else payload.phone = cleanIdentifier;

      const response = await api.post('/auth/login', payload);
      if (response.data.token) saveSession(response.data.token, cleanIdentifier);
    } catch (err) {
      const status = err.response?.data?.status;
      if (status === 'pending') {
        setNotice('Akun Anda sedang menunggu persetujuan Administrator.');
      } else if (status === 'blocked') {
        setError('Akun Anda telah dinonaktifkan Administrator.');
      } else {
        setError(err.response?.data?.message || 'Terjadi kesalahan saat login.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (event) => {
    event.preventDefault();
    const email = forgotEmail.trim().toLowerCase();
    if (!email) {
      setError('Masukkan email untuk reset password.');
      return;
    }

    setForgotLoading(true);
    setError('');
    setNotice('');
    try {
      const response = await api.post('/auth/forgot-password', { email });
      setNotice(response.data?.message || 'Jika email terdaftar, link reset password akan dikirim.');
      setForgotOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mengirim link reset password.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setError('');
    setNotice('');
    const backendUrl = api.defaults.baseURL ? api.defaults.baseURL.replace(/\/api$/, '') : 'http://localhost:5000';
    window.location.href = `${backendUrl}/api/auth/google/start`;
  };

  return (
    <main className="login-container">
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        .login-container {
          --login-primary: #4f46e5;
          --login-primary-hover: #6366f1;
          --login-success: #10b981;
          --login-strong: #0f172a;
          --login-main: #334155;
          --login-muted: #64748b;
          --login-line: rgba(203, 213, 225, 0.72);
          min-height: 100vh;
          width: 100vw;
          display: grid;
          grid-template-columns: minmax(0, 1.08fr) minmax(430px, 0.92fr);
          background: #0f172a;
          color: var(--login-main);
          font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
          overflow-x: hidden;
        }
        .login-visual { position: relative; min-height: 100vh; overflow: hidden; isolation: isolate; background: #0f172a; }
        .login-visual img { width: 100%; height: 100%; min-height: 100vh; object-fit: cover; object-position: 47% center; filter: saturate(1.02) contrast(1.03); display: block; }
        .login-visual::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, rgba(15, 23, 42, 0.82) 0%, rgba(30, 41, 59, 0.56) 48%, rgba(79, 70, 229, 0.12) 100%),
                      linear-gradient(0deg, rgba(15, 23, 42, 0.82) 0%, rgba(15, 23, 42, 0.18) 58%, rgba(15, 23, 42, 0.36) 100%);
          pointer-events: none;
          z-index: 1;
        }
        .login-brandbar {
          position: absolute;
          top: 30px;
          left: 36px;
          right: 36px;
          z-index: 3;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          color: #ffffff;
        }
        .login-brandmark { display: inline-flex; align-items: center; gap: 12px; min-width: 0; }
        .login-brand-icon {
          width: 50px;
          height: 50px;
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(255, 255, 255, 0.48);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 18px 40px rgba(2, 6, 23, 0.24);
          flex-shrink: 0;
        }
        .login-brand-icon img { width: 42px; height: 46px; object-fit: contain; min-height: auto; filter: none; }
        .login-brand-title { display: block; color: #ffffff; font-size: 0.98rem; font-weight: 850; }
        .login-brand-subtitle { display: block; color: rgba(226, 232, 240, 0.78); font-weight: 650; font-size: 0.82rem; margin-top: 3px; }
        .login-status-pill {
          min-height: 40px;
          padding: 0 18px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: rgba(15, 23, 42, 0.54);
          color: #e0e7ff;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-weight: 750;
          backdrop-filter: blur(18px);
        }
        .login-visual-content { position: absolute; inset: auto 56px 54px 56px; z-index: 2; color: #ffffff; max-width: 610px; }
        .login-kicker {
          display: inline-flex;
          align-items: center;
          min-height: 36px;
          padding: 0 14px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: rgba(15, 23, 42, 0.54);
          color: #e0e7ff;
          backdrop-filter: blur(18px);
          font-size: 0.78rem;
          font-weight: 850;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .login-visual-content h1 { margin: 20px 0 14px; color: #ffffff; font-size: clamp(3rem, 5vw, 5.4rem); line-height: 0.96; font-weight: 900; letter-spacing: 0; text-shadow: 0 20px 50px rgba(2, 6, 23, 0.42); }
        .login-visual-content p { margin: 0; max-width: 570px; color: rgba(226, 232, 240, 0.86); font-size: 1.04rem; line-height: 1.7; }
        .login-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-top: 30px; }
        .login-metric { min-height: 88px; padding: 18px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.2); background: rgba(15, 23, 42, 0.54); backdrop-filter: blur(18px); box-shadow: 0 18px 40px rgba(2,6,23,0.24); }
        .login-metric strong { display: block; color: #ffffff; font-size: 1.15rem; }
        .login-metric span { display: block; margin-top: 8px; color: rgba(226, 232, 240, 0.72); font-size: 0.82rem; font-weight: 700; }
        .login-form-panel {
          position: relative;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 48px clamp(34px, 5vw, 68px);
          background: #0f172a;
          overflow: hidden;
          isolation: isolate;
        }
        .login-form-panel::before {
          content: '';
          position: absolute;
          inset: -34px;
          background-image: var(--login-bg-image);
          background-size: cover;
          background-position: 58% center;
          filter: blur(24px) saturate(1.12) contrast(1.08);
          transform: scale(1.08);
          z-index: 0;
        }
        .login-form-panel::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.82) 0%, rgba(30, 41, 59, 0.72) 46%, rgba(79, 70, 229, 0.44) 100%),
                      linear-gradient(180deg, rgba(15, 23, 42, 0.36) 0%, rgba(2, 6, 23, 0.52) 100%);
          z-index: 0;
        }
        .login-card {
          position: relative;
          z-index: 1;
          width: min(100%, 472px);
          padding: 42px;
          border-radius: 24px;
          border: 1px solid rgba(255, 255, 255, 0.26);
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.86) 0%, rgba(248, 250, 252, 0.72) 100%);
          backdrop-filter: blur(30px) saturate(1.18);
          box-shadow: 0 30px 90px rgba(2, 6, 23, 0.34), 0 10px 28px rgba(79, 70, 229, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.9);
        }
        .login-logo-row { display: flex; align-items: center; gap: 14px; margin-bottom: 22px; }
        .login-logo { width: 72px; height: 72px; border-radius: 20px; background: #ffffff; border: 1px solid rgba(226, 232, 240, 0.95); box-shadow: 0 16px 34px rgba(79, 70, 229, 0.16); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .login-logo img { width: 54px; height: 68px; object-fit: contain; }
        .login-card-kicker { margin: 0 0 4px; color: var(--login-primary); font-size: 0.76rem; letter-spacing: 0.08em; font-weight: 850; text-transform: uppercase; }
        .login-header h2 { margin: 0; color: var(--login-strong); font-size: 2rem; line-height: 1.12; font-weight: 900; letter-spacing: 0; }
        .login-header > p { margin: 0 0 28px; color: var(--login-muted); font-size: 0.94rem; line-height: 1.6; }
        .login-toggle { display: flex; margin-bottom: 24px; padding: 5px; border-radius: 16px; background: rgba(241, 245, 249, 0.86); border: 1px solid rgba(226, 232, 240, 0.92); }
        .login-toggle button { flex: 1; min-height: 42px; border: none; border-radius: 12px; background: transparent; color: var(--login-muted); font-weight: 800; cursor: pointer; }
        .login-toggle button.active { color: var(--login-primary); background: #ffffff; box-shadow: 0 10px 24px rgba(15, 23, 42, 0.1); }
        .login-form-group { margin-bottom: 20px; }
        .login-form-label { display: block; margin-bottom: 9px; color: var(--login-strong); font-size: 0.84rem; font-weight: 750; }
        .login-input-wrapper { position: relative; }
        .login-input-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; display: flex; pointer-events: none; }
        .login-form-control { width: 100%; min-height: 50px; padding: 14px 46px; border-radius: 14px; color: var(--login-strong); background: rgba(255, 255, 255, 0.82); border: 1px solid var(--login-line); box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04); outline: none; font: inherit; }
        .login-form-control:focus { background: #ffffff; border-color: var(--login-primary); box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.14), 0 8px 22px rgba(15, 23, 42, 0.08); }
        .password-toggle { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); width: 38px; height: 38px; border: none; border-radius: 50%; background: transparent; color: #94a3b8; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
        .password-toggle:hover { background: rgba(99, 102, 241, 0.1); color: var(--login-primary); }
        .login-alert { min-height: 44px; padding: 12px 14px; margin-bottom: 16px; border-radius: 14px; font-size: 0.88rem; font-weight: 750; line-height: 1.5; }
        .login-alert.error { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }
        .login-alert.notice { background: #eff6ff; border: 1px solid #bfdbfe; color: #1d4ed8; }
        .login-btn, .contact-admin-btn, .google-fallback { width: 100%; min-height: 50px; border-radius: 14px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; gap: 10px; text-decoration: none; cursor: pointer; }
        .login-btn { margin-top: 4px; border: none; color: #fff; background: linear-gradient(135deg, var(--login-primary), var(--login-primary-hover)); box-shadow: 0 16px 30px rgba(79, 70, 229, 0.28), inset 0 1px 0 rgba(255,255,255,0.22); }
        .login-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 22px 40px rgba(79, 70, 229, 0.34); }
        .forgot-btn { display: block; margin: 16px auto 20px; border: none; background: transparent; color: var(--login-muted); font-weight: 800; cursor: pointer; }
        .login-divider { display: grid; grid-template-columns: 1fr auto 1fr; gap: 14px; align-items: center; margin: 0 0 16px; color: #94a3b8; font-size: 0.78rem; font-weight: 900; text-transform: uppercase; }
        .login-divider::before, .login-divider::after { content: ''; height: 1px; background: rgba(226, 232, 240, 0.86); }
        .google-fallback { border: 1px solid rgba(226, 232, 240, 0.9); background: rgba(255,255,255,0.76); color: #334155; }
        .google-g { color: #4285f4; font-size: 1.1rem; font-weight: 900; }
        .contact-admin-btn { margin-top: 16px; color: #047857; background: rgba(255, 255, 255, 0.76); border: 1px solid rgba(16, 185, 129, 0.28); box-shadow: 0 10px 22px rgba(16, 185, 129, 0.09); }
        .login-footer { margin-top: 24px; padding-top: 22px; border-top: 1px solid rgba(226, 232, 240, 0.86); color: var(--login-muted); text-align: center; font-size: 0.88rem; }
        .login-footer a { color: var(--login-primary); text-decoration: none; font-weight: 850; }
        .forgot-overlay { position: fixed; inset: 0; z-index: 20; display: grid; place-items: center; padding: 20px; background: rgba(15, 23, 42, 0.56); }
        .forgot-card { width: min(100%, 420px); padding: 28px; border-radius: 24px; background: #fff; box-shadow: 0 30px 90px rgba(15,23,42,0.34); }
        .forgot-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 18px; }
        .forgot-head h2 { margin: 0 0 6px; color: var(--login-strong); font-size: 1.35rem; }
        .forgot-head p { margin: 0; color: var(--login-muted); line-height: 1.5; }
        .icon-btn { width: 38px; height: 38px; border: none; border-radius: 50%; background: #f1f5f9; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .spin-icon { animation: spin 1s linear infinite; }
        @media (max-width: 1040px) {
          .login-container { grid-template-columns: 1fr; }
          .login-visual { min-height: 42vh; }
          .login-visual img { min-height: 42vh; }
          .login-brandbar { left: 24px; right: 24px; }
          .login-visual-content { inset: auto 28px 28px 28px; }
          .login-metrics { grid-template-columns: repeat(3, minmax(0, 1fr)); }
          .login-form-panel { min-height: auto; padding: 34px 20px 46px; }
        }
        @media (max-width: 640px) {
          .login-brandbar { top: 18px; left: 18px; right: 18px; }
          .login-status-pill, .login-brand-subtitle, .login-metrics { display: none; }
          .login-visual { min-height: 34vh; }
          .login-visual img { min-height: 34vh; }
          .login-visual-content h1 { font-size: clamp(2.15rem, 12vw, 3.1rem); }
          .login-visual-content p { font-size: 0.9rem; line-height: 1.55; }
          .login-card { padding: 28px 20px; border-radius: 22px; }
          .login-logo-row { align-items: flex-start; }
          .login-header h2 { font-size: 1.6rem; }
        }
      `}</style>

      <section className="login-visual" aria-label="PT. Bintang Plastik Sempurna">
        <div className="login-brandbar">
          <div className="login-brandmark">
            <div className="login-brand-icon"><img src={bpsLogo} alt="" aria-hidden="true" /></div>
            <div>
              <span className="login-brand-title">Bintang Plastik Sempurna</span>
              <span className="login-brand-subtitle">Production & Distribution System</span>
            </div>
          </div>
          <div className="login-status-pill"><ShieldCheck size={16} /> Secure Access</div>
        </div>
        <img src={bpsPhoto} alt="Area operasional PT. Bintang Plastik Sempurna" />
        <div className="login-visual-content">
          <span className="login-kicker">PT. Bintang Plastik Sempurna</span>
          <h1>BPS System</h1>
          <p>Satu akses terpadu untuk mengelola operasional produksi, distribusi, dan administrasi perusahaan.</p>
          <div className="login-metrics" aria-label="Ringkasan sistem BPS">
            <div className="login-metric"><strong>Admin</strong><span>Kontrol data internal</span></div>
            <div className="login-metric"><strong>Supplier</strong><span>Pengajuan bahan baku</span></div>
            <div className="login-metric"><strong>Customer</strong><span>Portal data pelanggan</span></div>
          </div>
        </div>
      </section>

      <section className="login-form-panel" style={{ '--login-bg-image': `url(${bpsPhoto})` }}>
        <div className="login-card">
          <div className="login-header">
            <div className="login-logo-row">
              <div className="login-logo"><img src={bpsLogo} alt="BPS Logo" /></div>
              <div>
                <p className="login-card-kicker">Enterprise Login</p>
                <h2>Selamat Datang</h2>
              </div>
            </div>
            <p>Masuk ke akun BPS System</p>
          </div>

          {error && <div className="login-alert error">{error}</div>}
          {notice && <div className="login-alert notice">{notice}</div>}

          <div className="login-toggle">
            <button type="button" className={useEmail ? 'active' : ''} onClick={() => { setUseEmail(true); setIdentifier(''); setError(''); }}>
              Email
            </button>
            <button type="button" className={!useEmail ? 'active' : ''} onClick={() => { setUseEmail(false); setIdentifier(''); setError(''); }}>
              No. Telepon
            </button>
          </div>

          <form onSubmit={handleLogin}>
            <div className="login-form-group">
              <label className="login-form-label">{useEmail ? 'Email' : 'Nomor Telepon'}</label>
              <div className="login-input-wrapper">
                <input className="login-form-control" type={useEmail ? 'email' : 'text'} placeholder={useEmail ? 'admin@example.com' : '081234567890'} value={identifier} onChange={(event) => setIdentifier(event.target.value)} />
                <div className="login-input-icon">{useEmail ? <Mail size={18} /> : <Phone size={18} />}</div>
              </div>
            </div>

            <div className="login-form-group">
              <label className="login-form-label">Password</label>
              <div className="login-input-wrapper">
                <input className="login-form-control" type={showPassword ? 'text' : 'password'} placeholder="********" value={password} onChange={(event) => setPassword(event.target.value)} />
                <div className="login-input-icon"><Lock size={18} /></div>
                <button type="button" className="password-toggle" onClick={() => setShowPassword(prev => !prev)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? <><Loader2 size={18} className="spin-icon" /> Memproses...</> : <>Masuk Sekarang <ArrowRight size={18} /></>}
            </button>
          </form>

          <button type="button" className="forgot-btn" onClick={() => { setForgotEmail(useEmail ? identifier : ''); setForgotOpen(true); }}>
            Forgot your password?
          </button>

          <div className="login-divider">Or sign in with</div>
          <button type="button" className="google-fallback" onClick={handleGoogleLogin} disabled={googleLoading}>
            {googleLoading ? <><Loader2 size={18} className="spin-icon" /> Membuka Google...</> : <><span className="google-g">G</span> Login dengan Google</>}
          </button>

          <a href={adminWhatsappUrl} target="_blank" rel="noopener noreferrer" className="contact-admin-btn">
            <MessageCircle size={18} /> Hubungi Admin via WhatsApp
          </a>

          <div className="login-footer">
            <p style={{ margin: '0 0 10px' }}>Belum punya akun? <Link to="/register">Daftar di sini</Link></p>
            <p style={{ margin: 0 }}>&copy; {new Date().getFullYear()} PT. Bintang Plastik Sempurna</p>
          </div>
        </div>
      </section>

      {forgotOpen && (
        <div className="forgot-overlay">
          <form className="forgot-card" onSubmit={handleForgotPassword}>
            <div className="forgot-head">
              <div>
                <h2>Reset Password</h2>
                <p>Masukkan email akun Anda. Link reset akan dikirim jika email terdaftar.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setForgotOpen(false)} aria-label="Tutup"><X size={18} /></button>
            </div>
            <div className="login-form-group">
              <label className="login-form-label">Email</label>
              <div className="login-input-wrapper">
                <input className="login-form-control" type="email" placeholder="nama@email.com" value={forgotEmail} onChange={(event) => setForgotEmail(event.target.value)} />
                <div className="login-input-icon"><Mail size={18} /></div>
              </div>
            </div>
            <button className="login-btn" type="submit" disabled={forgotLoading}>
              {forgotLoading ? <><Loader2 size={18} className="spin-icon" /> Mengirim...</> : 'Kirim Link Reset'}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}

export default Login;
