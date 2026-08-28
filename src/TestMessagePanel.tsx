import { useState } from 'react';
import { Button } from './design-system/components';

interface TestMessagePanelProps {
  onSend: (message: string, requiresAcknowledgement: boolean) => void;
}

export function TestMessagePanel({ onSend }: TestMessagePanelProps) {
  const [message, setMessage] = useState('');
  const [requiresAcknowledgement, setRequiresAcknowledgement] = useState(false);
  const value = message.trim();

  return (
    <form className="test-message" onSubmit={(event) => { event.preventDefault(); if (value) onSend(value, requiresAcknowledgement); }}>
      <div className="section-heading"><h2>Test a message</h2></div>
      <label htmlFor="test-message">What should Ollie say?</label>
      <textarea id="test-message" maxLength={140} onChange={(event) => setMessage(event.target.value)} placeholder="Try **bold**, *italic*, code, new lines, or ✨" value={message} />
      <label className="acknowledgement-option">
        <input checked={requiresAcknowledgement} onChange={(event) => setRequiresAcknowledgement(event.target.checked)} type="checkbox" />
        <span>Require acknowledgement</span>
      </label>
      <div className="form-footer">
        <span className="form-status">{message.length}/140</span>
        <Button disabled={!value} type="submit">Show</Button>
      </div>
    </form>
  );
}
