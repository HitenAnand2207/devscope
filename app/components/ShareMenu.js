'use client';
import { useState } from 'react';
import {
  download, generateBadge, generateHTMLReport, generateLinkedInShareUrl, generateMarkdownSummary, generateShareableLink,
  generateTwitterShareUrl, reposToCSV,
} from '../utils/exportUtils';
import Popover from './Popover';

function Item(props) {
  return <button type="button" className="menu-item" {...props} />;
}

export default function ShareMenu({ data, canSnapshot }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = data.profile;
  const file = `devscope-${login}`;

  async function copy(text, done) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(done);
    } catch {
      setStatus(`Copying is blocked in this browser. ${text}`);
    }
  }

  async function snapshot() {
    setBusy(true);
    setStatus('');
    try {
      const res = await fetch('/api/permalink', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: login }),
      });
      const json = await res.json();
      if (res.ok) await copy(window.location.origin + json.path, 'Snapshot link copied');
      else setStatus(json.error);
    } catch {
      setStatus('The snapshot could not be created. Check your connection.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Popover label="Share and export" align="left" className="btn btn-primary">
      <Item onClick={() => copy(generateShareableLink(login), 'Link copied')}>Copy link</Item>
      {canSnapshot && <Item onClick={snapshot} disabled={busy}>{busy ? 'Creating snapshot' : 'Copy snapshot of today'}</Item>}
      <Item onClick={() => copy(generateMarkdownSummary(data), 'Markdown copied')}>Copy as Markdown</Item>
      <Item onClick={() => copy(generateBadge(login, data.stats.score), 'Badge copied')}>Copy README badge</Item>
      <a className="menu-item" href={generateTwitterShareUrl(login, data.stats)} target="_blank" rel="noopener noreferrer">Post on X</a>
      <a className="menu-item" href={generateLinkedInShareUrl(login)} target="_blank" rel="noopener noreferrer">Post on LinkedIn</a>
      <hr className="my-2 border-line" />
      <Item onClick={() => download(generateHTMLReport(data), `${file}.html`, 'text/html')}>Download HTML report</Item>
      <Item onClick={() => download(reposToCSV(data.repositories), `${file}-repos.csv`, 'text/csv')}>Download repositories (CSV)</Item>
      <Item onClick={() => download(JSON.stringify(data, null, 2), `${file}.json`, 'application/json')}>Download data (JSON)</Item>
      <p role="status" className={status ? 'break-words px-3 py-2 text-sm font-medium text-accent' : 'sr-only'}>{status}</p>
    </Popover>
  );
}
