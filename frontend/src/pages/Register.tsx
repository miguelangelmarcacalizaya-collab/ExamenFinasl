import { useState, FormEvent, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CaptchaChallenge } from '../components/CaptchaChallenge';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', ci: '', email: '', phone: '', password: '' });
  const [captchaId, setCaptchaId] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const answerRef = useRef<HTMLInputElement>(null);

  const handleChallenge = (id: string) => {
    setCaptchaId(id);
    setCaptchaAnswer('');
    if (answerRef.current) answerRef.current.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const answer = answerRef.current?.value?.trim() || captchaAnswer;
    if (!captchaId || !answer) { setError('Complete the captcha'); return; }
    try {
      await register({ ...form, captchaId, captchaAnswer: answer });
      setSuccess('Account created! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Registration failed');
      setCaptchaKey(k => k + 1);
      setCaptchaId('');
      setCaptchaAnswer('');
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '60px auto' }}>
      <h1>Register</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {success && <p style={{ color: 'green' }}>{success}</p>}
      <form onSubmit={handleSubmit}>
        {['fullName', 'ci', 'email', 'phone', 'password'].map(f => (
          <div key={f}>
            <input value={(form as any)[f]} onChange={e => setForm({ ...form, [f]: e.target.value })}
              placeholder={f === 'fullName' ? 'Full Name' : f.charAt(0).toUpperCase() + f.slice(1)}
              type={f === 'password' ? 'password' : 'text'} required style={{ width: '100%', padding: 8, margin: '4px 0' }} />
          </div>
        ))}
        <CaptchaChallenge key={captchaKey} onChallenge={handleChallenge} />
        <input ref={answerRef} placeholder="Captcha answer" required style={{ width: '100%', padding: 8, margin: '4px 0', boxSizing: 'border-box' }} />
        <button type="submit" style={{ width: '100%', padding: 10, background: '#1a1a2e', color: '#fff', margin: '8px 0' }}>Register</button>
      </form>
      <p><Link to="/login">Already have an account?</Link></p>
    </div>
  );
}
