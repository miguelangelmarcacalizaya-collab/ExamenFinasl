import { useState, useEffect, useCallback, useRef } from 'react';
import client from '../api/client';

export function CaptchaChallenge({ onChallenge }: { onChallenge: (id: string) => void }) {
  const [challenge, setChallenge] = useState<{ challengeId: string; question: string } | null>(null);
  const [error, setError] = useState('');
  const onChallengeRef = useRef(onChallenge);
  onChallengeRef.current = onChallenge;

  const loadChallenge = useCallback(() => {
    setError('');
    setChallenge(null);
    client.get('/captcha/challenge')
      .then(r => {
        setChallenge(r.data);
        onChallengeRef.current(r.data.challengeId);
      })
      .catch(() => setError('Could not load captcha. Is the backend running?'));
  }, []);

  useEffect(() => { loadChallenge(); }, [loadChallenge]);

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
    </div>
  );
}
