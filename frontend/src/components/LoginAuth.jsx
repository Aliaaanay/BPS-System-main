import React, { useState } from 'react';
import { Mail, Lock, Loader2, Phone } from 'lucide-react';
import api from '../api';

/**
 * LoginAuth Component - White Box Testing Version
 * Komponen ini dirancang untuk white box testing dengan:
 * - Fungsi-fungsi terpisah yang dapat ditest
 * - State yang jelas dan terukur
 * - Validasi input yang dapat dimonitor
 * - Error handling yang transparan
 */

class LoginAuth extends React.Component {
  constructor(props) {
    super(props);
    
    this.state = {
      useEmail: true,
      identifier: '',
      password: '',
      loading: false,
      error: '',
      success: false,
      token: null,
      validationErrors: {}
    };
  }

  /**
   * Validasi input - fungsi terpisah untuk testing
   * @returns {Object} - object dengan status valid dan errors
   */
  validateInput = () => {
    const { identifier, password } = this.state;
    const validationErrors = {};
    let isValid = true;

    // Validasi identifier
    if (!identifier || identifier.trim().length === 0) {
      validationErrors.identifier = 'Email atau nomor telepon wajib diisi';
      isValid = false;
    } else if (identifier.trim().length < 3) {
      validationErrors.identifier = 'Minimal 3 karakter';
      isValid = false;
    }

    // Validasi password
    if (!password || password.length === 0) {
      validationErrors.password = 'Password wajib diisi';
      isValid = false;
    } else if (password.length < 6) {
      validationErrors.password = 'Password minimal 6 karakter';
      isValid = false;
    }

    this.setState({ validationErrors });
    return { isValid, errors: validationErrors };
  };

  /**
   * Format identifier berdasarkan tipe (email atau phone)
   * @returns {String} - identifier yang sudah diformat
   */
  formatIdentifier = () => {
    const { identifier, useEmail } = this.state;
    let formatted = identifier.trim().toLowerCase();
    
    if (!useEmail) {
      // Hapus karakter non-digit untuk phone
      formatted = formatted.replace(/\D/g, '');
      if (!formatted.startsWith('62')) {
        formatted = '62' + formatted;
      }
    }
    
    return formatted;
  };

  /**
   * Buat payload untuk API login
   * @returns {Object} - payload login
   */
  createLoginPayload = () => {
    const { useEmail, password } = this.state;
    const formattedIdentifier = this.formatIdentifier();
    
    const payload = { password };
    if (useEmail) {
      payload.email = formattedIdentifier;
    } else {
      payload.phone = formattedIdentifier;
    }
    
    return payload;
  };

  /**
   * Handle login API call
   * @returns {Promise} - result dari login
   */
  handleLoginAPI = async () => {
    try {
      const payload = this.createLoginPayload();
      const response = await api.post('/auth/login', payload);
      
      return {
        success: true,
        data: response.data,
        token: response.data.token
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Terjadi kesalahan saat login',
        status: error.response?.status
      };
    }
  };

  /**
   * Simpan token ke localStorage
   * @param {String} token - JWT token
   */
  saveTokenToStorage = (token) => {
    if (token) {
      localStorage.setItem('token', token);
      return true;
    }
    return false;
  };

  /**
   * Handle submit form
   */
  handleSubmit = async (e) => {
    e.preventDefault();
    
    // Reset state
    this.setState({
      error: '',
      success: false,
      validationErrors: {}
    });

    // Validasi input
    const validation = this.validateInput();
    if (!validation.isValid) {
      this.setState({ 
        error: 'Validasi gagal. Periksa kembali input Anda.' 
      });
      return;
    }

    // Set loading
    this.setState({ loading: true });

    try {
      // Call API
      const loginResult = await this.handleLoginAPI();

      if (loginResult.success) {
        // Simpan token
        this.saveTokenToStorage(loginResult.token);
        
        // Set success state
        this.setState({
          success: true,
          token: loginResult.token,
          error: ''
        });

        // Redirect atau callback
        if (this.props.onLoginSuccess) {
          this.props.onLoginSuccess(loginResult.data);
        }
      } else {
        this.setState({
          error: loginResult.error,
          success: false
        });
      }
    } catch (err) {
      this.setState({
        error: 'Terjadi kesalahan tidak terduga',
        success: false
      });
    } finally {
      this.setState({ loading: false });
    }
  };

  /**
   * Handle input change
   */
  handleIdentifierChange = (e) => {
    this.setState({ identifier: e.target.value });
  };

  handlePasswordChange = (e) => {
    this.setState({ password: e.target.value });
  };

  /**
   * Toggle antara email dan phone
   */
  toggleInputType = () => {
    this.setState(prevState => ({
      useEmail: !prevState.useEmail,
      identifier: '',
      validationErrors: {}
    }));
  };

  /**
   * Clear error message
   */
  clearError = () => {
    this.setState({ error: '' });
  };

  /**
   * Reset form
   */
  resetForm = () => {
    this.setState({
      identifier: '',
      password: '',
      error: '',
      success: false,
      validationErrors: {},
      token: null
    });
  };

  render() {
    const {
      useEmail,
      identifier,
      password,
      loading,
      error,
      success,
      validationErrors
    } = this.state;

    return (
      <div className="login-auth-container">
        <style>{`
          .login-auth-container {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            padding: 20px;
          }

          .login-auth-card {
            background: rgba(15, 23, 42, 0.9);
            border: 1px solid rgba(51, 65, 85, 0.6);
            border-radius: 12px;
            padding: 40px;
            width: 100%;
            max-width: 420px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
          }

          .login-auth-header {
            text-align: center;
            margin-bottom: 30px;
          }

          .login-auth-title {
            font-size: 24px;
            font-weight: 700;
            color: #f8fafc;
            margin: 0;
          }

          .login-auth-subtitle {
            font-size: 14px;
            color: #94a3b8;
            margin-top: 8px;
          }

          .login-auth-form {
            display: flex;
            flex-direction: column;
            gap: 20px;
          }

          .form-group {
            display: flex;
            flex-direction: column;
            gap: 8px;
          }

          .form-label {
            font-size: 13px;
            font-weight: 600;
            color: #cbd5e1;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          .form-input {
            padding: 12px 16px;
            background: rgba(30, 41, 59, 0.8);
            border: 1px solid rgba(51, 65, 85, 0.5);
            border-radius: 8px;
            color: #f8fafc;
            font-size: 14px;
            transition: all 0.3s ease;
          }

          .form-input:focus {
            outline: none;
            border-color: #4f46e5;
            background: rgba(30, 41, 59, 1);
            box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
          }

          .form-input::placeholder {
            color: #64748b;
          }

          .input-error {
            font-size: 12px;
            color: #ef4444;
            margin-top: 4px;
          }

          .toggle-input-type {
            text-align: center;
            margin: 10px 0;
          }

          .toggle-btn {
            background: none;
            border: none;
            color: #4f46e5;
            cursor: pointer;
            font-size: 12px;
            text-decoration: underline;
            padding: 0;
          }

          .toggle-btn:hover {
            color: #6366f1;
          }

          .error-message {
            padding: 12px 16px;
            background: rgba(239, 68, 68, 0.1);
            border: 1px solid rgba(239, 68, 68, 0.3);
            border-radius: 8px;
            color: #fca5a5;
            font-size: 13px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }

          .close-error {
            background: none;
            border: none;
            color: #fca5a5;
            cursor: pointer;
            font-size: 18px;
            padding: 0;
          }

          .success-message {
            padding: 12px 16px;
            background: rgba(34, 197, 94, 0.1);
            border: 1px solid rgba(34, 197, 94, 0.3);
            border-radius: 8px;
            color: #86efac;
            font-size: 13px;
          }

          .submit-btn {
            padding: 12px 16px;
            background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
            border: none;
            border-radius: 8px;
            color: #ffffff;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
          }

          .submit-btn:hover:not(:disabled) {
            box-shadow: 0 8px 20px rgba(79, 70, 229, 0.3);
            transform: translateY(-2px);
          }

          .submit-btn:disabled {
            opacity: 0.7;
            cursor: not-allowed;
          }

          .reset-btn {
            padding: 8px 16px;
            background: rgba(51, 65, 85, 0.3);
            border: 1px solid rgba(51, 65, 85, 0.5);
            border-radius: 8px;
            color: #cbd5e1;
            font-size: 12px;
            cursor: pointer;
            transition: all 0.3s ease;
            margin-top: 10px;
          }

          .reset-btn:hover {
            background: rgba(51, 65, 85, 0.5);
          }

          .loader {
            width: 20px;
            height: 20px;
            animation: spin 1s linear infinite;
          }

          @keyframes spin {
            from {
              transform: rotate(0deg);
            }
            to {
              transform: rotate(360deg);
            }
          }

          .state-display {
            margin-top: 30px;
            padding: 15px;
            background: rgba(30, 41, 59, 0.5);
            border: 1px solid rgba(51, 65, 85, 0.3);
            border-radius: 8px;
            font-size: 11px;
            color: #94a3b8;
            font-family: 'Courier New', monospace;
            word-break: break-all;
            max-height: 200px;
            overflow-y: auto;
          }

          .state-label {
            color: #4f46e5;
            font-weight: 600;
            margin-bottom: 5px;
          }
        `}</style>

        <div className="login-auth-card">
          <div className="login-auth-header">
            <h1 className="login-auth-title">BPS Login</h1>
            <p className="login-auth-subtitle">White Box Testing Version</p>
          </div>

          {error && (
            <div className="error-message" data-testid="error-message">
              <span>{error}</span>
              <button 
                className="close-error" 
                onClick={this.clearError}
                data-testid="close-error"
              >
                ×
              </button>
            </div>
          )}

          {success && (
            <div className="success-message" data-testid="success-message">
              ✓ Login berhasil!
            </div>
          )}

          <form onSubmit={this.handleSubmit} className="login-auth-form">
            <div className="form-group">
              <label className="form-label" htmlFor="identifier">
                {useEmail ? 'Email' : 'Nomor Telepon'}
              </label>
              <input
                id="identifier"
                type={useEmail ? 'email' : 'tel'}
                className="form-input"
                placeholder={useEmail ? 'nama@example.com' : '08XXXXXXXXXX'}
                value={identifier}
                onChange={this.handleIdentifierChange}
                disabled={loading}
                data-testid="identifier-input"
              />
              {validationErrors.identifier && (
                <div className="input-error" data-testid="identifier-error">
                  {validationErrors.identifier}
                </div>
              )}
            </div>

            <div className="toggle-input-type">
              <button
                type="button"
                className="toggle-btn"
                onClick={this.toggleInputType}
                data-testid="toggle-input-type"
              >
                Gunakan {useEmail ? 'Nomor Telepon' : 'Email'}
              </button>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                className="form-input"
                placeholder="Masukkan password"
                value={password}
                onChange={this.handlePasswordChange}
                disabled={loading}
                data-testid="password-input"
              />
              {validationErrors.password && (
                <div className="input-error" data-testid="password-error">
                  {validationErrors.password}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="submit-btn"
              disabled={loading}
              data-testid="submit-button"
            >
              {loading && <Loader2 className="loader" />}
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <button
            className="reset-btn"
            onClick={this.resetForm}
            data-testid="reset-button"
          >
            Reset Form
          </button>

          {/* State Display untuk Testing */}
          <div className="state-display">
            <div className="state-label">Component State (Testing Only)</div>
            <pre>{JSON.stringify(this.state, null, 2)}</pre>
          </div>
        </div>
      </div>
    );
  }
}

export default LoginAuth;
