import { useState, useEffect } from 'react';
import client from '../api/client';

export function CaptchaChallenge({ onVerify }: { onVerify: (id: string, answer: string) => void }) {
  const [challenge, setChallenge] = useState<{ challengeId: string; question: string } | null>(null);
  const [answer, setAnswer] = useState('');

  useEffect(() => {
    client.get('/captcha/challenge').then(r => setChallenge(r.data));
  }, []);

  const handleSubmit = () => {
    if (challenge) onVerify(challenge.challengeId, answer);
  };

  if (!challenge) return <div>Loading captcha...</div>;

  return (
    <div style={{ margin: '8px 0' }}>
      <p><strong>Captcha:</strong> {challenge.question}</p>
      <input value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Your answer" style={{ marginRight: 8 }} />
      <button type="button" onClick={handleSubmit}>Verify</button>
    </div>
  );
}
