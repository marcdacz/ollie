import { FormEvent, useId, useState } from 'react';

interface TestMessagePanelProps {
  onSend: (message: string) => Promise<void> | void;
}

export function TestMessagePanel({ onSend }: TestMessagePanelProps) {
  const inputId = useId();
  const errorId = useId();
  const [message, setMessage] = useState('Take a breath. You are doing well.');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<'ready' | 'sending' | 'success'>('ready');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
      setError('Write a message for Ollie first.');
      return;
    }

    setError('');
    setStatus('sending');

    try {
      await onSend(trimmedMessage);
      setStatus('success');
      window.setTimeout(() => setStatus('ready'), 1800);
    } catch {
      setError('Ollie could not send that message. Please try again.');
      setStatus('ready');
    }
  }

  return (
    <form className="test-message" onSubmit={handleSubmit}>
      <div className="section-heading">
        <div>
          <p className="eyebrow">A little hello</p>
          <h2>Test message</h2>
        </div>
      </div>

      <label htmlFor={inputId}>What should Ollie say?</label>
      <textarea
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        id={inputId}
        maxLength={140}
        onChange={(event) => setMessage(event.target.value)}
        rows={4}
        value={message}
      />
      {error ? (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
      <div className="form-footer">
        <span aria-live="polite" className="form-status">
          {status === 'sending' ? 'Sending...' : status === 'success' ? 'Message queued' : ''}
        </span>
        <button className="send-button" disabled={status === 'sending'} type="submit">
          {status === 'sending' ? 'Sending' : 'Send'}
        </button>
      </div>
    </form>
  );
}
