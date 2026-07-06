import { useState, FormEvent, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CaptchaChallenge } from '../components/CaptchaChallenge';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', ci: '', email: '', phone: '', password: '' });
  const [captchaId, setCaptchaId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const answerRef = useRef<HTMLInputElement>(null);

  const handleChallenge = (id: string) => {
    setCaptchaId(id);
    if (answerRef.current) answerRef.current.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const answer = answerRef.current?.value?.trim() || '';
    if (!captchaId || !answer) { setError('Complete the captcha'); return; }
    try {
      await register({ ...form, captchaId, captchaAnswer: answer });
      setSuccess('Account created! Redirecting...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Registration failed');
      setCaptchaKey(k => k + 1);
      setCaptchaId('');
    }
  };

  const fields = [
    { key: 'fullName', label: 'Full Name', type: 'text' },
    { key: 'ci', label: 'CI', type: 'text' },
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'phone', label: 'Phone', type: 'text' },
    { key: 'password', label: 'Password', type: 'password' },
  ];

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1><span className="logo-text">Create Account</span></h1>
        <p className="subtitle">Register for SecureWallet</p>
        {error && <p className="msg-error">{error}</p>}
        {success && <p className="msg-success">{success}</p>}
        <form onSubmit={handleSubmit}>
          {fields.map(f => (
            <div className="form-group" key={f.key}>
              <label>{f.label}</label>
              <input type={f.type} value={(form as any)[f.key]}
                onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                placeholder={f.label} required />
            </div>
          ))}
          <CaptchaChallenge key={captchaKey} onChallenge={handleChallenge} />
          <div className="form-group">
            <input ref={answerRef} placeholder="Captcha answer" required />
          </div>
          <button type="submit" className="btn-primary w-full" style={{ marginTop: 4 }}>Register</button>
        </form>
        <p className="text-center text-secondary" style={{ marginTop: 20, fontSize: 14 }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
