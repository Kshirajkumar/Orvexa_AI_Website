import { useRef, useState, type DragEvent } from 'react';
import './client-portal.css';
import './portal-mini-app.css';

type DemoDocument = {
  id: string;
  name: string;
  size: number;
  purpose: string;
  received: string;
};

const ACCEPTED_FILES = '.pdf,.png,.jpg,.jpeg,.webp,.csv,.xlsx';
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const INITIAL_DOCUMENTS: DemoDocument[] = [
  { id: 'sample-1', name: 'Form16_FY2025-26.pdf', size: 412 * 1024, purpose: 'Form 16', received: 'Recently received' },
  { id: 'sample-2', name: 'Bank_statement_Apr-Nov.pdf', size: 1126 * 1024, purpose: 'Bank statement', received: 'Received this week' },
];
const DOCUMENT_TYPES = ['Form 16', 'Bank statement', 'Salary slips', 'Tax notice', 'Other tax document'];

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function PortalIcon({ name, size = 18 }: { name: 'arrow' | 'check' | 'file' | 'lock' | 'logout' | 'upload'; size?: number }) {
  const paths = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h6" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3" /></>,
    logout: <><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    upload: <><path d="M12 16V4m0 0L7 9m5-5 5 5" /><path d="M4 16v4h16v-4" /></>,
  };

  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export function PortalMiniApp() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const [documents, setDocuments] = useState(INITIAL_DOCUMENTS);
  const [file, setFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState('');
  const [customType, setCustomType] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  function chooseFile(nextFile?: File) {
    setError('');
    setMessage('');
    if (!nextFile) return;

    const extension = nextFile.name.slice(nextFile.name.lastIndexOf('.')).toLowerCase();
    if (nextFile.size <= 0) {
      setFile(null);
      setError('That file is empty. Choose another file.');
    } else if (nextFile.size > MAX_FILE_BYTES) {
      setFile(null);
      setError('Files must be 20 MB or smaller.');
    } else if (!ACCEPTED_FILES.split(',').includes(extension)) {
      setFile(null);
      setError('Choose a PDF, image, CSV, or XLSX file.');
    } else {
      setFile(nextFile);
    }
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  }

  function addDocument() {
    const type = documentType === 'Other tax document' ? customType.trim() : documentType;
    if (!type) {
      setError('Choose a document type to continue.');
      return;
    }
    if (type.length > 160) {
      setError('Keep the document type under 160 characters.');
      return;
    }
    if (!file) return;

    setDocuments((current) => [{
      id: `${Date.now()}-${file.name}`,
      name: file.name,
      size: file.size,
      purpose: type,
      received: 'Just added · demo only',
    }, ...current]);
    setFile(null);
    setDocumentType('');
    setCustomType('');
    setDialogOpen(false);
    setError('');
    setMessage('Added to this demo only. No file was uploaded.');
  }

  function resetDemo() {
    setDocuments(INITIAL_DOCUMENTS);
    setFile(null);
    setDocumentType('');
    setCustomType('');
    setDialogOpen(false);
    setError('');
    setMessage('Demo workspace reset.');
    if (fileInput.current) fileInput.current.value = '';
  }

  return (
    <div className="portal-mini-app">
      <main className="client-portal" data-theme={theme}>
        <div className="portal-background-glow portal-background-glow-one" />
        <div className="portal-background-glow portal-background-glow-two" />
        <header className="portal-header">
          <span className="portal-wordmark"><span className="portal-brand-glyph">O<span>x</span></span>Orvexa <span className="portal-brand-ai">Portal</span></span>
          <div className="portal-header-right">
            <span className="portal-secure-label"><PortalIcon name="lock" size={14} /> PRIVATE DEMO</span>
            <button type="button" className="portal-theme-toggle" aria-pressed={theme === 'dark'} onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
            <button type="button" className="portal-signout" onClick={resetDemo}><PortalIcon name="logout" size={15} /> Reset</button>
          </div>
        </header>

        <section className="portal-main">
          <div className="portal-dashboard">
            <div className="portal-feedback portal-feedback-warning" role="status">
              <PortalIcon name="lock" size={16} />
              <span>Demo workspace · sample data only · files stay in this tab</span>
            </div>
            <section className="portal-welcome">
              <div>
                <span className="portal-eyebrow"><i /> YOUR CLIENT WORKSPACE</span>
                <h1>Welcome, <em>Rahul</em></h1>
                <p>A private place to share documents with your accounting practice.</p>
              </div>
              <div className="portal-welcome-art" aria-hidden="true">
                <span className="portal-art-orbit orbit-a" />
                <span className="portal-art-orbit orbit-b" />
                <span className="portal-art-card"><PortalIcon name="lock" size={27} /><i><PortalIcon name="check" size={13} /></i></span>
                <span className="portal-art-spark spark-a" />
                <span className="portal-art-spark spark-b" />
              </div>
            </section>

            <div className="portal-content-grid">
              <section className="portal-panel">
                <div className="portal-panel-heading">
                  <span className="portal-heading-icon"><PortalIcon name="upload" size={17} /></span>
                  <div><h2>Send a document</h2><p>Choose a file to try the upload flow.</p></div>
                </div>
                <input ref={fileInput} className="portal-file-input" type="file" accept={ACCEPTED_FILES} aria-label="Choose a document" onChange={(event) => { chooseFile(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }} />
                <button
                  type="button"
                  className={`portal-dropzone${dragging ? ' is-dragging' : ''}${file ? ' has-file' : ''}`}
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  aria-label={file ? `${file.name}, choose another file` : 'Drop a file here or browse'}
                >
                  <span className="portal-drop-icon"><PortalIcon name={file ? 'file' : 'upload'} size={22} /></span>
                  <strong>{file ? file.name : 'Drop a file here or browse'}</strong>
                  <span>{file ? `${formatBytes(file.size)} · click to change` : 'PDF, PNG, JPG, WEBP, CSV, XLSX · up to 20 MB'}</span>
                </button>
                {file && <button type="button" className="portal-upload-button portal-mini-upload" onClick={() => { setDocumentType(''); setError(''); setDialogOpen(true); }}>Choose document type <PortalIcon name="arrow" size={16} /></button>}
                {error && !dialogOpen && <div className="portal-feedback portal-feedback-error" role="alert">{error}</div>}
                {message && <div className="portal-feedback portal-feedback-success" role="status"><PortalIcon name="check" size={16} />{message}</div>}
                <div className="portal-privacy-note"><PortalIcon name="lock" size={14} /><span>Interactive preview only. Nothing is sent or stored.</span></div>
              </section>

              <section className="portal-panel">
                <div className="portal-panel-heading">
                  <span className="portal-heading-icon portal-heading-icon-history"><PortalIcon name="file" size={17} /></span>
                  <div><h2>Your uploads</h2><p>Recent documents in this demo.</p></div>
                  <span className="portal-count">{documents.length}</span>
                </div>
                {documents.length ? (
                  <ul className="portal-document-list">
                    {documents.map((document) => (
                      <li key={document.id}>
                        <span className="portal-document-icon"><PortalIcon name="file" size={17} /></span>
                        <span className="portal-document-copy"><b title={document.name}>{document.name}</b><small>{document.purpose} · {formatBytes(document.size)} · {document.received}</small></span>
                        <span className="portal-document-state"><i /> Received</span>
                      </li>
                    ))}
                  </ul>
                ) : <div className="portal-history-empty"><span className="portal-empty-file"><PortalIcon name="file" size={22} /></span><b>No uploads yet</b><span>Documents you add will appear here.</span></div>}
              </section>
            </div>
          </div>
        </section>
        <footer className="portal-footer"><span>© {new Date().getFullYear()} Orvexa</span><span><PortalIcon name="lock" size={12} /> Sample portal preview</span><span>Demo only</span></footer>
      </main>

      {dialogOpen && file && (
        <div className="portal-paste-backdrop" role="presentation" onKeyDown={(event) => { if (event.key === 'Escape') setDialogOpen(false); }} onClick={(event) => { if (event.target === event.currentTarget) setDialogOpen(false); }}>
          <section className="portal-paste-card portal-type-card" role="dialog" aria-modal="true" aria-labelledby="portal-mini-type-title">
            <div className="portal-paste-card-head">
              <span className="portal-heading-icon"><PortalIcon name="file" size={17} /></span>
              <div><span className="portal-eyebrow">DOCUMENT TYPE</span><h2 id="portal-mini-type-title">What are you uploading?</h2></div>
            </div>
            <p className="portal-type-intro">Choose a category for this sample file.</p>
            <div className="portal-type-file"><span className="portal-type-file-badge"><PortalIcon name="file" size={20} /></span><div className="portal-paste-file-meta"><strong>{file.name}</strong><span>{formatBytes(file.size)}</span></div></div>
            <div className="portal-type-grid" role="group" aria-label="Document type">
              {DOCUMENT_TYPES.map((type) => <button key={type} type="button" aria-pressed={documentType === type} className={`portal-type-option${documentType === type ? ' is-selected' : ''}`} onClick={() => { setDocumentType(type); setError(''); }}><span className="portal-type-option-icon"><PortalIcon name="file" size={17} /></span><span className="portal-type-option-label">{type}</span><span className="portal-type-option-check" aria-hidden="true"><PortalIcon name="check" size={12} /></span></button>)}
            </div>
            {documentType === 'Other tax document' && <div className="portal-type-custom"><label htmlFor="portal-mini-custom-type">Describe the document</label><input id="portal-mini-custom-type" type="text" maxLength={160} value={customType} onChange={(event) => setCustomType(event.currentTarget.value)} placeholder="e.g. Rent agreement" /></div>}
            {error && <div className="portal-feedback portal-feedback-error" role="alert">{error}</div>}
            <div className="portal-paste-actions">
              <button type="button" className="portal-paste-cancel" onClick={() => setDialogOpen(false)}>Cancel</button>
              <button type="button" className="portal-upload-button" onClick={addDocument}>Add to demo <PortalIcon name="arrow" size={16} /></button>
            </div>
            <p className="portal-mini-disclaimer">No file is uploaded. This is a local interactive preview.</p>
          </section>
        </div>
      )}
    </div>
  );
}
