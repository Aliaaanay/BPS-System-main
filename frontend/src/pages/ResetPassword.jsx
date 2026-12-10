import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import api from '../api';
import bpsLogo from '../assets/bps-logo-new.png';

function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (password !== confirmPassword) {
      setError('Password baru dan konfirmasi harus sama.');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post(`/auth/reset-password/${token}`, { password, confirmPassword });
      setMessage(response.data?.message || 'Password berhasil direset.');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="reset-page">
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        .reset-page { min-height: 100vh; display: grid; place-items: center; padding: 24px; background: linear-gradient(180deg, #1d7cff 0%, #2875f0 44%, #eef5ff 44%, #ffffff 100%); font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; }
        .reset-card { width: min(100%, 430px); padding: 34px; border-radius: 30px; background: #fff; box-shadow: 0 34px 80px rgba(29, 78, 216, 0.22); }
        .reset-logo { width: 72px; height: 72px; object-fit: contain; display: block; margin: 0 auto 22px; }
        h1 { margin: 0; font-size: 1.8rem; font-weight: 900; text-align: center; }
        p { margin: 8px 0 26px; color: #667085; text-align: center; line-height: 1.5; }
        .form-group { margin-bottom: 18px; }
        .form-label { display: block; margin: 0 0 8px 4px; color: #9aa2af; font-size: 0.78rem; font-weight: 900; text-transform: uppercase; }
        .input-wrap { position: relative; }
        .input-wrap > svg { position: absolute; left: 18px; top: 50%; transform: translateY(-50%); color: #9aa2af; }
        .reset-input { width: 100%; min-height: 62px; padding: 0 54px; border: 1px solid #e5e7eb; border-radius: 22px; background: #fbfdff; color: #111827; font-size: 1rem; outline: none; }
        .reset-input:focus { border-color: #2c7cff; box-shadow: 0 0 0 4px rgba(44, 124, 255, 0.12); }
        .toggle { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); width: 40px; height: 40px; border: none; border-radius: 50%; background: transparent; color: #9aa2af; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
        .alert { border-radius: 16px; padding: 12px 14px; margin-bottom: 16px; font-weight: 700; line-height: 1.5; }
        .alert.error { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
        .alert.ok { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
        .submit { width: 100%; min-height: 62px; border: none; border-radius: 22px; background: linear-gradient(135deg, #1768ff, #2e8bff); color: #fff; font-size: 1rem; font-weight: 900; cursor: pointer; box-shadow: 0 18px 34px rgba(23, 104, 255, 0.24); display: inline-flex; align-items: center; justify-content: center; gap: 10px; }
      `}</style>

      <form className="reset-card" onSubmit={handleSubmit}>
        <img className="reset-logo" src={bpsLogo} alt="BPS Logo" />
        <h1>Reset Password</h1>
        <p>Buat password baru untuk akun BPS System Anda.</p>
        {error && <div className="alert error">{error}</div>}
        {message && <div className="alert ok">{message}</div>}

        <div className="form-group">
          <label className="form-label">Password Baru</label>
          <div className="input-wrap">
            <Lock size={19} />
            <input className="reset-input" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="************" />
            <button type="button" className="toggle" onClick={() => setShowPassword(prev => !prev)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Konfirmasi Password</label>
          <div className="input-wrap">
            <Lock size={19} />
            <input className="reset-input" type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="************" />
          </div>
        </div>

        <button className="submit" disabled={loading} type="submit">
          {loading ? <><Loader2 size={19} /> Memproses...</> : 'Simpan Password Baru'}
        </button>
      </form>
    </main>
  );
}

export default ResetPassword;
