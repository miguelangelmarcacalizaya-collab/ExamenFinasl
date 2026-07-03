import { useState, useEffect, useCallback } from 'react';
import client from '../api/client';

export function CaptchaChallenge({ onVerify }: { onVerify: (id: string, answer: string) => void }) {
  const [challenge, setChallenge] = useState<{ challengeId: string; question: string } | null>(null);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  const loadChallenge = useCallback(() => {
    setError('');
    setChallenge(null);
    client.get('/captcha/challenge')
      .then(r => setChallenge(r.data))
      .catch(() => setError('Could not load captcha. Is the backend running?'));
  }, []);

  useEffect(() => { loadChallenge(); }, [loadChallenge]);

  const handleSubmit = () => {
    if (challenge) onVerify(challenge.challengeId, answer);
  };

  if (error) return (
    <div style={{ margin: '8px 0' }}>
      <p style={{ color: 'red' }}>{error}</p>
      <button type="button" onClick={loadChallenge}>Retry</button>
    </div>
  );

  if (!challenge) return <div>Cargando captcha...</div>;

  return (
    <div style={{ margin: '8px 0' }}>
      <p><strong>Captcha:</strong> {challenge.question}</p>
      <input value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Respuesta" style={{ marginRight: 8 }} />
      <button type="button" onClick={handleSubmit}>Verificar</button>
    </div>
  );
}
