import { useState } from 'react';
import { api } from '../api/index.js';

export default function CopyContextButton({ incidentId }) {
  const [label, setLabel] = useState('Copy as Markdown');

  async function copy() {
    try {
      const { markdown } = await api.context(incidentId, 'markdown');
      await navigator.clipboard.writeText(markdown);
      setLabel('Copied');
    } catch {
      setLabel('Copy failed');
    }
  }

  return (
    <button type="button" onClick={copy}>
      {label}
    </button>
  );
}
