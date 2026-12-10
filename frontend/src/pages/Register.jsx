import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Loader2, Phone, Eye, EyeOff, ArrowRight, ShieldCheck, Users } from 'lucide-react';
import api from '../api';
import bpsPhoto from '../assets/bps-depan.png';
import bpsLogo from '../assets/bps-logo-new.png';

function Register() {
  const [useEmail, setUseEmail] = useState(true);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('customer');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const identifier = useEmail ? cleanEmail : cleanPhone;

    if (!identifier || !password || !confirmPassword) {
      setError('Harap isi semua kolom');
      return;
    }

    if (useEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Format email belum valid');
      return;
    }

    if (!useEmail && cleanPhone.replace(/\D/g, '').length < 10) {
      setError('Nomor telepon minimal 10 digit');
      return;
    }

    if (password.length < 8) {
      setError('Password minimal 8 karakter');
      return;
    }

    if (!/^(?=.*[A-Za-z])(?=.*\d).+$/.test(password)) {
      setError('Password harus mengandung huruf dan angka');
      return;
    }

    if (password !== confirmPassword) {
      setError('Password dan konfirmasi password tidak cocok');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const payload = useEmail
        ? { email: cleanEmail, password, role }
        : { phone: cleanPhone, password, role };
      const response = await api.post('/auth/register', payload);
      
      setSuccess(response.data.message || 'Registrasi berhasil. Akun Anda sedang menunggu persetujuan Administrator.');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        (err.request ? 'Tidak bisa terhubung ke server backend. Pastikan backend berjalan di port 5000.' : 'Terjadi kesalahan saat registrasi')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-container">
      <style>{`
        .register-container {
          min-height: 100vh;
          width: 100vw;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #020617; 
          background-image: radial-gradient(circle at top right, rgba(79, 70, 229, 0.15), transparent 600px), 
                            radial-gradient(circle at bottom left, rgba(168, 85, 247, 0.1), transparent 600px);
          background-attachment: fixed;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          color: #f8fafc;
        }

        .register-card {
          background: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(32px);
          -webkit-backdrop-filter: blur(32px);
          border: 1px solid rgba(51, 65, 85, 0.5);
          border-radius: 28px;
          padding: 48px;
          width: 100%;
          max-width: 440px;
          box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255,255,255,0.1);
          animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .register-header {
          text-align: center;
          margin-bottom: 32px;
        }

        .register-logo {
          width: 80px;
          height: 80px;
          background: transparent;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 16px;
          box-shadow: none;
        }

        .register-header h2 {
          margin: 0 0 8px 0;
          font-size: 1.75rem;
          font-weight: 800;
          letter-spacing: -0.02em;
          background: linear-gradient(to right, #f8fafc, #94a3b8);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .register-header p {
          margin: 0;
          color: #94a3b8;
          font-size: 0.95rem;
        }

        .register-form-group {
          margin-bottom: 20px;
          position: relative;
        }

        .register-form-label {
          display: block;
          margin-bottom: 8px;
          font-size: 0.85rem;
          font-weight: 600;
          color: #cbd5e1;
        }

        .register-input-wrapper {
          position: relative;
        }

        .register-input-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #64748b;
          pointer-events: none;
          transition: color 0.3s;
        }

        .register-form-control {
          width: 100%;
          padding: 14px 14px 14px 44px;
          background: rgba(2, 6, 23, 0.5);
          border: 1px solid rgba(51, 65, 85, 0.8);
          border-radius: 12px;
          color: #f8fafc;
          font-family: inherit;
          font-size: 0.95rem;
          transition: all 0.3s;
          box-sizing: border-box;
          box-shadow: inset 0 1px 2px rgba(0,0,0,0.2);
        }

        .register-form-control:focus {
          outline: none;
          border-color: #10b981;
          box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.2), inset 0 1px 2px rgba(0,0,0,0.2);
          background: rgba(15, 23, 42, 0.8);
        }

        .register-form-control:focus + .register-input-icon,
        .register-form-control:not(:placeholder-shown) + .register-input-icon {
          color: #10b981;
        }

        .register-alert {
          padding: 12px;
          border-radius: 12px;
          font-size: 0.85rem;
          margin-bottom: 20px;
          text-align: center;
          font-weight: 500;
        }

        .register-error {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          color: #f87171;
        }

        .register-success {
          background: rgba(16, 185, 129, 0.1);
          border: 1px solid rgba(16, 185, 129, 0.3);
          color: #34d399;
        }

        .register-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          border: none;
          border-radius: 12px;
          font-weight: 700;
          font-size: 1rem;
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255,255,255,0.2);
        }

        .register-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(16, 185, 129, 0.5), inset 0 1px 0 rgba(255,255,255,0.2);
          filter: brightness(1.1);
        }

        .register-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .register-footer {
          margin-top: 32px;
          text-align: center;
          font-size: 0.85rem;
          color: #64748b;
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .spin-icon {
          animation: spin 1s linear infinite;
        }

        .register-toggle {
          display: flex;
          background: rgba(2, 6, 23, 0.45);
          border-radius: 14px;
          padding: 4px;
          margin-bottom: 24px;
          border: 1px solid rgba(51, 65, 85, 0.8);
        }

        .register-toggle button {
          flex: 1;
          border: none;
          background: transparent;
          color: #94a3b8;
          min-height: 42px;
          border-radius: 10px;
          font-family: inherit;
          font-size: 0.86rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.25s ease;
        }

        .register-toggle button.active {
          background: #ffffff;
          color: #0052cc;
          box-shadow: 0 8px 18px rgba(0, 0, 0, 0.18);
        }

        .register-password-toggle {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          width: 34px;
          height: 34px;
          border: none;
          border-radius: 10px;
          background: transparent;
          color: #64748b;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .register-password-toggle:hover {
          background: rgba(16, 185, 129, 0.1);
          color: #10b981;
        }

        .register-visual,
        .register-form-panel {
          min-height: 100vh;
        }

        .register-container {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(420px, 0.95fr);
          align-items: stretch;
          justify-content: stretch;
          background: #f6f8fb;
          color: #172033;
          overflow-x: hidden;
        }

        .register-visual {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          background: #0b1f2a;
        }

        .register-visual img {
          width: 100%;
          height: 100%;
          min-height: 100vh;
          object-fit: cover;
          object-position: 46% center;
          display: block;
        }

        .register-visual::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, rgba(4, 25, 32, 0.76), rgba(4, 25, 32, 0.34), rgba(4, 25, 32, 0.12)),
                      linear-gradient(0deg, rgba(4, 25, 32, 0.84), transparent 56%);
          z-index: 1;
        }

        .register-visual-content {
          position: absolute;
          inset: auto 56px 56px 56px;
          z-index: 2;
          color: #ffffff;
          max-width: 560px;
        }

        .register-visual-content h1 {
          margin: 18px 0 12px;
          color: #ffffff;
          font-size: clamp(2.6rem, 4.5vw, 5rem);
          line-height: 0.98;
          font-weight: 850;
          letter-spacing: 0;
        }

        .register-visual-content p {
          margin: 0;
          color: rgba(255, 255, 255, 0.8);
          font-size: 1rem;
          line-height: 1.7;
        }

        .register-kicker {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-height: 36px;
          padding: 0 14px;
          border: 1px solid rgba(255, 255, 255, 0.24);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
          font-size: 0.76rem;
          font-weight: 800;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }

        .register-form-panel {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 48px clamp(28px, 5vw, 64px);
          background: linear-gradient(180deg, #ffffff 0%, #f8fbfd 50%, #eef6f8 100%);
        }

        .register-card {
          max-width: 470px;
          background: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(203, 213, 225, 0.9);
          color: #0f172a;
          box-shadow: 0 28px 90px rgba(15, 23, 42, 0.13), 0 8px 24px rgba(15, 23, 42, 0.07);
        }

        .register-header {
          text-align: left;
        }

        .register-logo-row {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 20px;
        }

        .register-logo {
          width: 62px;
          height: 62px;
          margin: 0;
          border-radius: 18px;
          background: linear-gradient(180deg, #f7fbff 0%, #edf7ff 100%);
          border: 1px solid #d9e8ff;
          box-shadow: 0 16px 34px rgba(0, 82, 204, 0.13);
          flex-shrink: 0;
        }

        .register-logo img {
          width: 38px;
          height: 48px;
        }

        .register-card-kicker {
          margin: 0 0 5px;
          color: #008c7a;
          font-size: 0.78rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .register-header h2 {
          color: #0f172a;
          background: none;
          -webkit-text-fill-color: initial;
          letter-spacing: 0;
        }

        .register-header p,
        .register-footer {
          color: #64748b;
        }

        .register-toggle {
          background: #edf4f6;
          border-color: #dce8ec;
        }

        .register-form-label {
          color: #263445;
        }

        .register-form-control {
          min-height: 50px;
          padding: 14px 44px 14px 44px;
          background: #ffffff;
          border-color: #d7e0e7;
          color: #0f172a;
          box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05);
        }

        .register-form-control::placeholder {
          color: #98a2b3;
        }

        .register-form-control:focus {
          border-color: #008c7a;
          box-shadow: 0 0 0 4px rgba(0, 140, 122, 0.14), 0 1px 2px rgba(16, 24, 40, 0.05);
          background: #ffffff;
        }

        .register-btn {
          min-height: 50px;
          background: linear-gradient(135deg, #0052cc 0%, #047e8a 54%, #008c7a 100%);
          border-radius: 14px;
          box-shadow: 0 18px 32px rgba(0, 82, 204, 0.22), inset 0 1px 0 rgba(255,255,255,0.22);
        }

        .register-footer {
          padding-top: 20px;
          border-top: 1px solid #e8eef3;
        }

        @media (max-width: 960px) {
          .register-container {
            grid-template-columns: 1fr;
          }

          .register-visual,
          .register-visual img {
            min-height: 34vh;
          }

          .register-visual-content {
            inset: auto 28px 28px 28px;
          }

          .register-form-panel {
            min-height: auto;
            padding: 32px 20px 42px;
          }
        }

        /* Login-synced register refresh */
        .register-container {
          --register-primary: #4f46e5;
          --register-primary-hover: #6366f1;
          --register-success: #10b981;
          --register-strong: #0f172a;
          --register-main: #334155;
          --register-muted: #64748b;
          --register-line: rgba(203, 213, 225, 0.72);
          grid-template-columns: minmax(0, 1.08fr) minmax(430px, 0.92fr);
          background: #0f172a;
          color: var(--register-main);
          letter-spacing: 0;
        }

        .register-visual {
          background: #0f172a;
        }

        .register-visual img {
          object-position: 47% center;
          filter: saturate(1.02) contrast(1.03);
        }

        .register-visual::after {
          background: linear-gradient(90deg, rgba(15, 23, 42, 0.82) 0%, rgba(30, 41, 59, 0.56) 48%, rgba(79, 70, 229, 0.12) 100%),
                      linear-gradient(0deg, rgba(15, 23, 42, 0.82) 0%, rgba(15, 23, 42, 0.18) 58%, rgba(15, 23, 42, 0.36) 100%);
        }

        .register-kicker {
          min-height: 36px;
          color: #e0e7ff;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: rgba(15, 23, 42, 0.54);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow: 0 18px 40px rgba(2, 6, 23, 0.24);
        }

        .register-visual-content {
          inset: auto 56px 54px 56px;
        }

        .register-visual-content h1 {
          margin: 20px 0 14px;
          color: #ffffff;
          font-size: clamp(3rem, 5vw, 5.4rem);
          line-height: 0.96;
          font-weight: 900;
          letter-spacing: 0;
          text-shadow: 0 20px 50px rgba(2, 6, 23, 0.42);
        }

        .register-visual-content p {
          max-width: 570px;
          color: rgba(226, 232, 240, 0.86);
          font-size: 1.04rem;
          line-height: 1.7;
        }

        .register-form-panel {
          position: relative;
          min-height: 100vh;
          padding: 48px clamp(34px, 5vw, 68px);
          background: #0f172a;
          overflow: hidden;
          isolation: isolate;
        }

        .register-form-panel::before {
          content: '';
          position: absolute;
          inset: -34px;
          background-image: var(--register-bg-image);
          background-size: cover;
          background-position: 58% center;
          filter: blur(24px) saturate(1.12) contrast(1.08);
          transform: scale(1.08);
          pointer-events: none;
          z-index: 0;
        }

        .register-form-panel::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.82) 0%, rgba(30, 41, 59, 0.72) 46%, rgba(79, 70, 229, 0.44) 100%),
                      linear-gradient(180deg, rgba(15, 23, 42, 0.36) 0%, rgba(2, 6, 23, 0.52) 100%);
          pointer-events: none;
          z-index: 0;
        }

        .register-card {
          position: relative;
          z-index: 1;
          width: min(100%, 472px);
          max-width: 472px;
          padding: 42px;
          border-radius: 24px;
          border: 1px solid rgba(255, 255, 255, 0.26);
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.86) 0%, rgba(248, 250, 252, 0.72) 100%);
          backdrop-filter: blur(30px) saturate(1.18);
          -webkit-backdrop-filter: blur(30px) saturate(1.18);
          color: var(--register-strong);
          box-shadow: 0 30px 90px rgba(2, 6, 23, 0.34), 0 10px 28px rgba(79, 70, 229, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.9);
        }

        .register-card::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background: linear-gradient(180deg, rgba(255,255,255,0.42), rgba(255,255,255,0));
          pointer-events: none;
        }

        .register-card > * {
          position: relative;
          z-index: 1;
        }

        .register-header {
          margin-bottom: 28px;
          text-align: left;
        }

        .register-logo-row {
          gap: 14px;
          margin-bottom: 22px;
        }

        .register-logo {
          width: 72px;
          height: 72px;
          border-radius: 20px;
          background: #ffffff;
          border: 1px solid rgba(226, 232, 240, 0.95);
          box-shadow: 0 16px 34px rgba(79, 70, 229, 0.16), inset 0 1px 0 rgba(255,255,255,0.92);
          overflow: hidden;
        }

        .register-logo img {
          width: auto;
          height: 68px;
          object-fit: contain;
        }

        .register-card-kicker {
          color: var(--register-primary);
          font-size: 0.76rem;
          letter-spacing: 0.08em;
          font-weight: 850;
        }

        .register-header h2 {
          color: var(--register-strong);
          font-size: 2rem;
          line-height: 1.12;
          font-weight: 900;
          background: none;
          -webkit-text-fill-color: initial;
        }

        .register-header p,
        .register-footer {
          color: var(--register-muted);
        }

        .register-toggle {
          margin-bottom: 24px;
          padding: 5px;
          border-radius: 16px;
          background: rgba(241, 245, 249, 0.86);
          border: 1px solid rgba(226, 232, 240, 0.92);
        }

        .register-toggle button {
          min-height: 42px;
          border-radius: 12px;
          color: var(--register-muted);
          font-weight: 800;
        }

        .register-toggle button.active {
          color: var(--register-primary);
          background: #ffffff;
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.1);
        }

        .register-form-label {
          margin-bottom: 9px;
          color: var(--register-strong);
          font-size: 0.84rem;
          font-weight: 750;
          letter-spacing: 0;
        }

        .register-form-control {
          min-height: 50px;
          padding: 14px 46px;
          border-radius: 14px;
          color: var(--register-strong);
          background: rgba(255, 255, 255, 0.82);
          border: 1px solid var(--register-line);
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
        }

        .register-form-control:focus {
          background: #ffffff;
          border-color: var(--register-primary);
          box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.14), 0 8px 22px rgba(15, 23, 42, 0.08);
        }

        .register-form-control:focus + .register-input-icon,
        .register-form-control:not(:placeholder-shown) + .register-input-icon {
          color: var(--register-primary);
        }

        .register-password-toggle:hover {
          background: rgba(99, 102, 241, 0.1);
          color: var(--register-primary);
        }

        .register-error {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #b91c1c;
        }

        .register-success {
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #047857;
        }

        .register-btn {
          min-height: 50px;
          border-radius: 14px;
          font-weight: 800;
          background: linear-gradient(135deg, var(--register-primary), var(--register-primary-hover));
          box-shadow: 0 16px 30px rgba(79, 70, 229, 0.28), inset 0 1px 0 rgba(255,255,255,0.22);
        }

        .register-btn:hover:not(:disabled) {
          box-shadow: 0 22px 40px rgba(79, 70, 229, 0.34), inset 0 1px 0 rgba(255,255,255,0.22);
        }

        .register-footer {
          margin-top: 24px;
          padding-top: 22px;
          border-top: 1px solid rgba(226, 232, 240, 0.86);
        }

        .register-footer a {
          color: var(--register-primary) !important;
          text-decoration: none;
          font-weight: 800;
          position: relative;
          transition: color 0.2s ease;
        }

        .register-footer a:hover {
          color: var(--register-primary-hover) !important;
        }

        .register-login-link::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          bottom: -3px;
          height: 2px;
          border-radius: 999px;
          background: linear-gradient(135deg, var(--register-primary), var(--register-primary-hover));
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.2s ease;
        }

        .register-login-link:hover::after {
          transform: scaleX(1);
        }

        @media (max-width: 960px) {
          .register-container {
            grid-template-columns: 1fr;
          }

          .register-visual,
          .register-visual img {
            min-height: 34vh;
          }

          .register-visual-content {
            inset: auto 28px 28px 28px;
          }

          .register-form-panel {
            min-height: auto;
            padding: 32px 20px 42px;
          }
        }

        @media (max-width: 640px) {
          .register-visual-content h1 {
            font-size: clamp(2.15rem, 12vw, 3.1rem);
          }

          .register-visual-content p {
            font-size: 0.9rem;
            line-height: 1.55;
          }

          .register-card {
            padding: 28px 20px;
            border-radius: 22px;
          }
        }
      `}</style>

      <section className="register-visual" aria-label="Pendaftaran akun BPS System">
        <img src={bpsPhoto} alt="Area operasional PT. Bintang Plastik Sempurna" />
        <div className="register-visual-content">
          <span className="register-kicker"><ShieldCheck size={15} /> Secure Registration</span>
          <h1>Buat akun BPS System</h1>
          <p>Daftarkan akses baru untuk masuk ke sistem produksi, distribusi, dan administrasi PT. Bintang Plastik Sempurna.</p>
        </div>
      </section>

      <main className="register-form-panel" style={{ '--register-bg-image': `url(${bpsPhoto})` }}>
      <div className="register-card">
        <div className="register-header">
          <div className="register-logo-row">
            <div className="register-logo">
              <img src={bpsLogo} alt="BPS Logo" style={{ objectFit: 'contain' }} />
            </div>
            <div>
              <p className="register-card-kicker">Create Account</p>
              <h2>Daftar Akun Baru</h2>
            </div>
          </div>
          <p>Bergabung dengan BPS SYSTEM</p>
        </div>

        {error && <div className="register-alert register-error">{error}</div>}
        {success && <div className="register-alert register-success">{success}</div>}

        <form onSubmit={handleRegister}>
          <div className="register-toggle">
            <button 
              type="button" 
              className={useEmail ? 'active' : ''}
              onClick={() => { setUseEmail(true); setPhone(''); setError(''); }}
            >
              Email
            </button>
            <button 
              type="button" 
              className={!useEmail ? 'active' : ''}
              onClick={() => { setUseEmail(false); setEmail(''); setError(''); }}
            >
              No. Telepon
            </button>
          </div>

          <div className="register-form-group">
            <label className="register-form-label">Daftar Sebagai</label>
            <div className="register-input-wrapper">
              <select className="register-form-control" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="customer">Customer</option>
                <option value="supplier">Supplier</option>
              </select>
              <div className="register-input-icon">
                <Users size={18} />
              </div>
            </div>
          </div>

          <div className="register-form-group">
            <label className="register-form-label">{useEmail ? 'Email' : 'Nomor Telepon'}</label>
            <div className="register-input-wrapper">
              <input 
                type={useEmail ? 'email' : 'text'} 
                inputMode={useEmail ? undefined : 'numeric'}
                className="register-form-control" 
                placeholder={useEmail ? 'admin@example.com' : '081234567890'} 
                value={useEmail ? email : phone}
                onChange={(e) => useEmail ? setEmail(e.target.value) : setPhone(e.target.value)}
              />
              <div className="register-input-icon">
                {useEmail ? <Mail size={18} /> : <Phone size={18} />}
              </div>
            </div>
          </div>

          <div className="register-form-group">
            <label className="register-form-label">Password</label>
            <div className="register-input-wrapper">
              <input 
                type={showPassword ? 'text' : 'password'} 
                className="register-form-control" 
                placeholder="********" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <div className="register-input-icon">
                <Lock size={18} />
              </div>
              <button
                type="button"
                className="register-password-toggle"
                onClick={() => setShowPassword(prev => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div className="register-form-group">
            <label className="register-form-label">Konfirmasi Password</label>
            <div className="register-input-wrapper">
              <input 
                type={showConfirmPassword ? 'text' : 'password'} 
                className="register-form-control" 
                placeholder="********" 
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <div className="register-input-icon">
                <Lock size={18} />
              </div>
              <button
                type="button"
                className="register-password-toggle"
                onClick={() => setShowConfirmPassword(prev => !prev)}
                aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}
              >
                {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button type="submit" className="register-btn" disabled={loading}>
            {loading ? <><Loader2 size={18} className="spin-icon"/> Memproses...</> : <>Daftar Sekarang <ArrowRight size={18} /></>}
          </button>
        </form>

        <div className="register-footer">
          <p style={{ marginBottom: '10px' }}>
            Sudah punya akun? <Link to="/login" className="register-login-link">Login di sini</Link>
          </p>
          &copy; {new Date().getFullYear()} PT. Bintang Plastik Sempurna
        </div>
      </div>
      </main>
    </div>
  );
}

export default Register;
