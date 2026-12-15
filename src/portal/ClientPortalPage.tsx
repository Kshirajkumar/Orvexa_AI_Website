import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured, loadSupabase } from '../lib/supabase';
import { apiFetch } from '../lib/apiFetch';
import { MotionToggle } from '../motion';
import './client-portal.css';

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ACCEPTED_FILES = '.pdf,.png,.jpg,.jpeg,.webp,.csv,.xlsx';
const ACCEPTED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.csv', '.xlsx']);
const MIME_TO_EXTENSION: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'text/csv': '.csv',
  'text/plain': '.csv',
  'application/vnd.ms-excel': '.csv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
};

const DEFAULT_UPLOAD_PURPOSES: { code: string; label: string }[] = [
  { code: 'FORM16', label: 'Form 16' },
  { code: 'SALARY_SLIPS', label: 'Salary slips' },
  { code: 'AIS', label: 'AIS' },
  { code: 'TIS', label: 'TIS' },
  { code: 'FORM_26AS', label: 'Form 26AS' },
  { code: 'BANK_STATEMENT', label: 'Bank statement' },
  { code: 'BANK_INTEREST', label: 'Bank interest certificate' },
  { code: 'CAPITAL_GAINS', label: 'Capital-gains statement' },
  { code: 'DEDUCTION_PROOF', label: 'Investment or deduction proof' },
  { code: 'HOME_LOAN', label: 'Home-loan certificate' },
  { code: 'ITR1', label: 'Existing ITR-1 or ITR-V' },
  { code: 'ITR2', label: 'Existing ITR-2 or ITR-V' },
  { code: 'NOTICE', label: 'Tax notice' },
  { code: 'OTHER_TAX_DOCUMENT', label: 'Other tax document' },
  { code: 'CUSTOM', label: 'Custom document type' },
];

const MAX_CUSTOM_PURPOSE_LENGTH = 160;

type PortalDocument = {
  id: string;
  file_name: string;
  file_type: string;
  file_size_kb: number;
  status: string;
  created_at: string;
};

type PortalData = {
  client: { id: string; name: string };
  email: string;
  documents: PortalDocument[];
};

type ApiResponse<T> = { success?: boolean; code?: string; message?: string; data?: T };
const PORTAL_REGISTRATION_HANDOFF_KEY = 'taxflow-portal-registration-handoff';

class PortalRequestError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
    this.name = 'PortalRequestError';
  }
}

function consumeRegistrationHandoff() {
  try {
    const value = window.sessionStorage.getItem(PORTAL_REGISTRATION_HANDOFF_KEY);
    window.sessionStorage.removeItem(PORTAL_REGISTRATION_HANDOFF_KEY);
    if (!value) return null;
    const parsed = JSON.parse(value) as { email?: unknown };
    return typeof parsed.email === 'string' ? parsed.email.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

function removeInviteFromUrl() {
  if (window.location.hash.includes('invite=')) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }
}

type PortalIconName = 'arrow' | 'check' | 'file' | 'lock' | 'logout' | 'upload' | 'shield' | 'document' | 'table' | 'bank' | 'trend' | 'receipt' | 'home' | 'form' | 'alert' | 'folder' | 'edit';

function PortalIcon({ name, size = 20 }: { name: PortalIconName; size?: number }) {
  const paths = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h6" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3" /></>,
    logout: <><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    upload: <><path d="M12 16V4m0 0L7 9m5-5 5 5" /><path d="M4 16v4h16v-4" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    document: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 12h6M9 16h6" /></>,
    table: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 4v16M15 4v16" /></>,
    bank: <><path d="m3 9 9-6 9 6M4 21h16M6 10v7M10 10v7M14 10v7M18 10v7" /></>,
    trend: <><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
    receipt: <><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z" /><path d="M9 7h6M9 11h6M9 15h4" /></>,
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    form: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2.8h6V4M9 10h6M9 14h6M9 18h3" /></>,
    alert: <><path d="M12 3 2 20h20z" /><path d="M12 10v5M12 18h.01" /></>,
    folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
    edit: <><path d="M3 21l3.6-.8L18.5 8.3 15.7 5.5 3.8 17.4z" /><path d="M14 7l3 3" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

const PURPOSE_ICONS: Record<string, PortalIconName> = {
  FORM16: 'document',
  SALARY_SLIPS: 'document',
  AIS: 'table',
  TIS: 'table',
  FORM_26AS: 'table',
  BANK_STATEMENT: 'bank',
  BANK_INTEREST: 'bank',
  CAPITAL_GAINS: 'trend',
  DEDUCTION_PROOF: 'receipt',
  HOME_LOAN: 'home',
  ITR1: 'form',
  ITR2: 'form',
  NOTICE: 'alert',
  OTHER_TAX_DOCUMENT: 'folder',
  CUSTOM: 'edit',
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExtension(fileName: string) {
  const lastDot = fileName.lastIndexOf('.');
  return lastDot > 0 ? fileName.slice(lastDot).toLowerCase() : '';
}

function normalizeClipboardFile(file: File): File {
  const trimmedName = (file.name || '').trim();
  const currentExt = getFileExtension(trimmedName);
  const mappedExt = MIME_TO_EXTENSION[(file.type || '').toLowerCase()] || '';
  const isGenericImageName = !trimmedName || trimmedName === 'blob' || trimmedName === 'image.png' || trimmedName === 'image';

  if (isGenericImageName && mappedExt) {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const prefix = file.type.startsWith('image/') ? 'pasted-image' : 'pasted-document';
    return new File([file], `${prefix}-${stamp}${mappedExt}`, {
      type: file.type,
      lastModified: file.lastModified || Date.now(),
    });
  }

  if (!currentExt && mappedExt) {
    return new File([file], `${trimmedName}${mappedExt}`, {
      type: file.type,
      lastModified: file.lastModified || Date.now(),
    });
  }

  return file;
}

function validatePortalFile(file: File): string | null {
  if (file.size <= 0) {
    return `“${file.name || 'This file'}” is empty (0 bytes) and cannot be uploaded.`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'This file is larger than 20 MB. Choose a smaller file or contact the practice.';
  }
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();
  const hasSupportedExt = ACCEPTED_EXTENSIONS.has(ext);
  const hasSupportedMime = !mime || mime === 'application/octet-stream' || Boolean(MIME_TO_EXTENSION[mime]);
  if (!hasSupportedExt || !hasSupportedMime) {
    return `Unsupported file type (${file.name || mime || 'unknown'}). Supported formats: PDF, PNG, JPG, WEBP, CSV, XLSX.`;
  }
  return null;
}

function extractClipboardFiles(clipboardData: DataTransfer | null): File[] {
  if (!clipboardData) return [];
  const collected: File[] = [];
  if (clipboardData.files && clipboardData.files.length > 0) {
    for (let i = 0; i < clipboardData.files.length; i += 1) {
      const file = clipboardData.files.item(i);
      if (file) collected.push(file);
    }
    return collected;
  }
  if (clipboardData.items && clipboardData.items.length > 0) {
    for (let i = 0; i < clipboardData.items.length; i += 1) {
      const item = clipboardData.items[i];
      if (item && item.kind === 'file') {
        const file = item.getAsFile();
        if (file) collected.push(file);
      }
    }
  }
  return collected;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName;
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT' || target.isContentEditable;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

async function readResponse<T>(response: Response): Promise<T> {
  let payload: ApiResponse<T>;
  try {
    payload = await response.json() as ApiResponse<T>;
  } catch {
    throw new PortalRequestError(`The portal service returned an invalid response (HTTP ${response.status}).`, response.status);
  }
  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new PortalRequestError(
      payload.message || `The request could not be completed (HTTP ${response.status}).`,
      response.status,
      payload.code,
    );
  }
  return payload.data;
}

function getPortalAuthErrorMessage(requestError: unknown, mode: 'register' | 'signin') {
  if (requestError instanceof PortalRequestError) {
    switch (requestError.code) {
      case 'password_policy':
        return 'Choose a stronger password that meets the portal password requirements, then try again.';
      case 'invalid_email':
        return 'Check the email address and make sure it exactly matches the address your practice has on file.';
      case 'email_in_use_by_non_portal_account':
        return 'This email is already used for an Orvexa practice account. Ask your CA for a different client email address.';
      case 'portal_auth_rate_limited':
        return 'Too many attempts were made. Please wait a few minutes before trying again.';
      case 'portal_auth_configuration':
        return 'Client portal enrollment is not configured correctly on the practice server. Please contact your practice administrator.';
      case 'portal_auth_schema':
        return 'Client portal enrollment needs a database update on the practice server. Please contact your practice administrator.';
      case 'portal_auth_unavailable':
      case 'portal_account_creation_failed':
        return 'The portal account service is temporarily unavailable. Please try again shortly. If the problem continues, contact your practice.';
      case 'invitation_already_claimed':
        return 'This invitation has already been used. Sign in with the portal email and password you created.';
      default:
        return requestError.status >= 500
          ? 'The portal service is temporarily unavailable. Please try again shortly.'
          : requestError.message;
    }
  }
  if (requestError instanceof TypeError) {
    return 'We could not reach the portal service. Check your internet connection and try again.';
  }
  if (requestError instanceof Error && mode === 'signin' && /invalid login credentials/i.test(requestError.message)) {
    return 'The email or password is incorrect. Check your details and try again.';
  }
  return requestError instanceof Error
    ? requestError.message
    : 'We could not verify your account. Check your details and try again.';
}

async function getPortalData(token: string): Promise<PortalData> {
  const [meResponse, documentsResponse] = await Promise.all([
    apiFetch('/api/v1/client-portal/me', { headers: { Authorization: `Bearer ${token}` } }),
    apiFetch('/api/v1/client-portal/documents', { headers: { Authorization: `Bearer ${token}` } }),
  ]);
  const [me, documents] = await Promise.all([
    readResponse<{ client: PortalData['client']; email: string }>(meResponse),
    readResponse<PortalDocument[]>(documentsResponse),
  ]);
  return { ...me, documents };
}

export function ClientPortalPage() {
  const [registrationHandoffEmail, setRegistrationHandoffEmail] = useState(consumeRegistrationHandoff);
  const [inviteToken, setInviteToken] = useState<string | null>(() => {
    const match = window.location.hash.match(/(?:^#|&)invite=([A-Za-z0-9_-]{40,64})(?:&|$)/);
    return match?.[1] || null;
  });
  const [checkingInviteStatus, setCheckingInviteStatus] = useState(Boolean(inviteToken));
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('taxflow-portal-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Use the browser preference when storage is unavailable.
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [session, setSession] = useState<Session | null>(null);
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingPortal, setLoadingPortal] = useState(false);
  const [email, setEmail] = useState(registrationHandoffEmail || '');
  const [password, setPassword] = useState('');
  // A normal /portal visit is sign-in only. Registration is available only
  // while the one-time invitation token is present in the URL fragment.
  const [mode, setMode] = useState<'register' | 'signin'>(registrationHandoffEmail || !inviteToken ? 'signin' : 'register');
  const [registrationSuccessEmail, setRegistrationSuccessEmail] = useState<string | null>(null);
  const [registrationRedirectSeconds, setRegistrationRedirectSeconds] = useState(8);
  const [inviteAlreadyClaimed, setInviteAlreadyClaimed] = useState(false);
  const [inviteStatusNotice, setInviteStatusNotice] = useState('');
  const [authenticating, setAuthenticating] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedFile, setPastedFile] = useState<File | null>(null);
  const [pastedPreviewUrl, setPastedPreviewUrl] = useState<string | null>(null);
  const [pasteCardNote, setPasteCardNote] = useState('');
  const [pasteError, setPasteError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingUpload, setPendingUpload] = useState<{ file: File; source: 'selected' | 'pasted' } | null>(null);
  const [purposeCode, setPurposeCode] = useState('');
  const [customPurpose, setCustomPurpose] = useState('');
  const [purposeError, setPurposeError] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const pasteConfirmButton = useRef<HTMLButtonElement>(null);
  const typeCardConfirmButton = useRef<HTMLButtonElement>(null);
  const authFlowInProgress = useRef(false);
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);

  const handlePortalAccessRevoked = useCallback(async (message?: string, code?: string) => {
    const client = await loadSupabase();
    if (client) {
      try {
        const { error: signOutError } = await client.auth.signOut();
        if (signOutError) console.error('[Client Portal] Revocation sign-out failed:', signOutError.message);
      } catch (signOutError) {
        console.error('[Client Portal] Revocation sign-out failed:', signOutError);
      }
    }
    setSession(null);
    setPortal(null);
    setPassword('');
    setInviteToken(null);
    setRegistrationHandoffEmail(null);
    setInviteAlreadyClaimed(false);
    setMode('signin');
    removeInviteFromUrl();
    setError(message || (code === 'portal_access_paused'
      ? 'Your portal access is temporarily paused by your practice. You have been signed out. Contact your CA when access should be restored.'
      : 'Your portal access was revoked by your practice. You have been signed out. Contact your CA if you need access again.'));
  }, []);

  const continueRegistrationToSignIn = useCallback(() => {
    if (!registrationSuccessEmail) return;
    try {
      window.sessionStorage.setItem(
        PORTAL_REGISTRATION_HANDOFF_KEY,
        JSON.stringify({ email: registrationSuccessEmail }),
      );
      window.location.replace(`${window.location.pathname}${window.location.search}`);
    } catch {
      try {
        window.sessionStorage.removeItem(PORTAL_REGISTRATION_HANDOFF_KEY);
      } catch {
        // The current page can still transition to sign-in if storage is unavailable.
      }
      setEmail(registrationSuccessEmail);
      setMode('signin');
      setInviteToken(null);
      setRegistrationHandoffEmail(registrationSuccessEmail);
      setRegistrationSuccessEmail(null);
    }
  }, [registrationSuccessEmail]);

  useEffect(() => {
    if (!registrationSuccessEmail) return undefined;
    setRegistrationRedirectSeconds(8);
    const countdown = window.setInterval(() => {
      setRegistrationRedirectSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    const redirect = window.setTimeout(continueRegistrationToSignIn, 8000);
    return () => {
      window.clearInterval(countdown);
      window.clearTimeout(redirect);
    };
  }, [continueRegistrationToSignIn, registrationSuccessEmail]);

  useEffect(() => {
    removeInviteFromUrl();
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem('taxflow-portal-theme', theme);
    } catch {
      // Theme selection remains active for this page even if storage is unavailable.
    }
  }, [theme]);

  useEffect(() => {
    if (!inviteToken || registrationHandoffEmail) {
      setCheckingInviteStatus(false);
      return undefined;
    }
    let disposed = false;
    setCheckingInviteStatus(true);
    void (async () => {
      try {
        const { alreadyClaimed, clientEmailChanged } = await readResponse<{
          alreadyClaimed: boolean;
          clientEmailChanged: boolean;
        }>(await apiFetch(
          '/api/v1/client-portal/invitations/status',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: inviteToken }),
          },
        ));
        if (disposed) return;
        if (alreadyClaimed) {
          setMode('signin');
          setInviteToken(null);
          setInviteAlreadyClaimed(true);
          removeInviteFromUrl();
          return;
        }
        if (!clientEmailChanged) return;
        setInviteToken(null);
        setInviteStatusNotice('Your CA changed the email address on this client record, so this invitation is no longer valid. Ask your CA to create and send a fresh invitation to the updated email address.');
        removeInviteFromUrl();
      } catch (requestError: unknown) {
        if (disposed) return;
        setInviteStatusNotice(requestError instanceof PortalRequestError && requestError.status === 404
          ? 'We couldn’t automatically check whether this invitation has already been used. You can still continue; if you already created your account, choose “Already enrolled? Sign in.”'
          : 'We couldn’t verify the invitation status right now. You can still try creating your account, or sign in if you have already registered.');
      } finally {
        if (!disposed) setCheckingInviteStatus(false);
      }
    })();
    return () => { disposed = true; };
  }, [inviteToken, registrationHandoffEmail]);

  useEffect(() => {
    document.title = 'Secure client portal — Orvexa';
    if (!isSupabaseConfigured) {
      setError('The client portal sign-in service is not configured. Please contact your practice.');
      setAuthReady(true);
      return undefined;
    }

    let disposed = false;
    let unsubscribe = () => {};
    loadSupabase()
      .then((client) => {
        if (disposed) return;
        if (!client) {
          setError('The client portal sign-in service is not configured. Please contact your practice.');
          setAuthReady(true);
          return;
        }
        setSupabase(client);
        const { data: authListener } = client.auth.onAuthStateChange((_event, nextSession) => {
          if (!disposed) setSession(nextSession);
        });
        unsubscribe = () => authListener.subscription.unsubscribe();
        return client.auth.getSession()
          .then(({ data, error: sessionError }) => {
            if (disposed) return;
            if (sessionError) setError('Could not verify your sign-in. Please try again.');
            setSession(data.session);
            setAuthReady(true);
          });
      })
      .catch(() => {
        if (!disposed) {
          setError('Could not connect to the sign-in service. Check your connection and try again.');
          setAuthReady(true);
        }
      });
    return () => {
      disposed = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.access_token) {
      setPortal(null);
      setLoadingPortal(false);
      return undefined;
    }
    if (authFlowInProgress.current) return undefined;
    let disposed = false;
    setLoadingPortal(true);
    setError('');
    getPortalData(session.access_token)
      .then((data) => {
        if (!disposed) setPortal(data);
      })
      .catch((requestError: unknown) => {
        if (!disposed) {
          setPortal(null);
          if (requestError instanceof PortalRequestError && ['client_deleted', 'portal_access_revoked', 'portal_access_paused'].includes(requestError.code || '')) {
            void handlePortalAccessRevoked(requestError.message, requestError.code);
          } else {
            setError(requestError instanceof Error ? requestError.message : 'Could not verify your portal access.');
          }
        }
      })
      .finally(() => {
        if (!disposed) setLoadingPortal(false);
      });
    return () => { disposed = true; };
  }, [handlePortalAccessRevoked, session?.access_token]);

  const hasPortal = Boolean(portal);
  useEffect(() => {
    if (!session?.access_token || !hasPortal || authFlowInProgress.current) return undefined;
    let disposed = false;
    let inFlight = false;
    let activeController: AbortController | null = null;
    const verifyLiveAccess = async () => {
      if (disposed || inFlight || authFlowInProgress.current) return;
      inFlight = true;
      const controller = new AbortController();
      activeController = controller;
      try {
        await readResponse<{ client: PortalData['client']; email: string }>(await apiFetch(
          '/api/v1/client-portal/me',
          {
            headers: { Authorization: `Bearer ${session.access_token}` },
            signal: controller.signal,
          },
        ));
      } catch (requestError) {
        if (disposed || controller.signal.aborted) return;
        if (requestError instanceof PortalRequestError && ['client_deleted', 'portal_access_revoked', 'portal_access_paused'].includes(requestError.code || '')) {
          await handlePortalAccessRevoked(requestError.message, requestError.code);
        }
        // Temporary network/5xx failures do not sign the client out. The next
        // interval retries the authoritative backend check.
      } finally {
        if (activeController === controller) activeController = null;
        inFlight = false;
      }
    };
    const intervalMs = 60_000 + Math.floor(Math.random() * 15_000);
    const timer = window.setInterval(() => void verifyLiveAccess(), intervalMs);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void verifyLiveAccess();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      disposed = true;
      activeController?.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [handlePortalAccessRevoked, hasPortal, session?.access_token]);

  const clearPastedFile = useCallback(() => {
    setPastedFile(null);
    setPasteCardNote('');
    setPasteError('');
  }, []);

  const chooseFile = useCallback((file?: File) => {
    setError('');
    setNotice('');
    if (!file) return;
    const validationError = validatePortalFile(file);
    if (validationError) {
      setSelectedFile(null);
      setError(validationError);
      return;
    }
    setSelectedFile(file);
  }, []);

  useEffect(() => {
    if (!pastedFile || !pastedFile.type.startsWith('image/')) {
      setPastedPreviewUrl(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(pastedFile);
    setPastedPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [pastedFile]);

  useEffect(() => {
    if (!pastedFile) return undefined;
    pasteConfirmButton.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !uploading) {
        event.preventDefault();
        clearPastedFile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [clearPastedFile, pastedFile, uploading]);

  useEffect(() => {
    if (!pendingUpload) return undefined;
    typeCardConfirmButton.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !uploading) {
        event.preventDefault();
        setPendingUpload(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingUpload, uploading]);

  useEffect(() => {
    const isDashboardActive = Boolean(portal && session && authReady && !loadingPortal);
    if (!isDashboardActive) return undefined;

    const handlePaste = (event: ClipboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const files = extractClipboardFiles(event.clipboardData);
      if (!files.length) return;

      event.preventDefault();
      if (uploading) {
        setError('Please wait for the current upload to finish before pasting another file.');
        return;
      }

      const normalized = normalizeClipboardFile(files[0]);
      const validationError = validatePortalFile(normalized);
      if (validationError) {
        clearPastedFile();
        setNotice('');
        setError(validationError);
        return;
      }

      setError('');
      setNotice('');
      setPasteError('');
      setPasteCardNote(
        files.length > 1
          ? `1 of ${files.length} clipboard files selected (only one file can be uploaded at a time).`
          : '',
      );
      setPastedFile(normalized);
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [authReady, clearPastedFile, loadingPortal, portal, session, uploading]);

  async function authenticatePortal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = supabase ?? await loadSupabase();
    if (client && !supabase) setSupabase(client);
    if (!client || authenticating) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError('Enter the email address your practice has on file.');
      return;
    }
    setAuthenticating(true);
    setError('');
    setInviteStatusNotice('');
    setNotice('');
    authFlowInProgress.current = true;
    let sessionEstablished = false;
    try {
      if (mode === 'register') {
        if (!inviteToken) throw new Error('A current invitation from your CA is required to create a portal account.');
        if (password.length < 12 || password.length > 128) {
          throw new Error('Choose a password between 12 and 128 characters.');
        }
        await readResponse<{ email: string }>(await apiFetch('/api/v1/client-portal/invitations/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: inviteToken, email: normalizedEmail }),
        }));
        await readResponse<{ email: string }>(await apiFetch('/api/v1/client-portal/invitations/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: inviteToken, email: normalizedEmail, password }),
        }));
        setPassword('');
        setInviteToken(null);
        removeInviteFromUrl();
        setRegistrationSuccessEmail(normalizedEmail);
        setError('');
        return;
      }

      const { data, error: signInError } = await client.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (signInError || !data.session) {
        throw signInError || new Error('Sign-in did not create a valid session. Please try again.');
      }
      sessionEstablished = true;

      if (inviteToken) {
        await readResponse<{ client_id: string; invited_email: string }>(await apiFetch('/api/v1/client-portal/invitations/claim', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${data.session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token: inviteToken }),
        }));
      }

      const portalData = await getPortalData(data.session.access_token);
      setSession(data.session);
      setPortal(portalData);
      setInviteToken(null);
      setPassword('');
      setRegistrationHandoffEmail(null);
      setInviteAlreadyClaimed(false);
      setNotice('');
      setError('');
    } catch (requestError) {
      if (client && sessionEstablished) {
        try {
          const { error: signOutError } = await client.auth.signOut();
          if (signOutError) console.error('[Client Portal] Could not clear an unverified sign-in session:', signOutError.message);
        } catch (signOutError) {
          console.error('[Client Portal] Could not clear an unverified sign-in session:', signOutError);
        }
        setSession(null);
      }
      setPortal(null);
      if (requestError instanceof PortalRequestError && requestError.code === 'invitation_already_claimed') {
        setMode('signin');
        setInviteToken(null);
        setEmail(normalizedEmail);
        setInviteAlreadyClaimed(true);
        setRegistrationHandoffEmail(null);
        setPassword('');
        removeInviteFromUrl();
        setError('');
      } else {
        const invalidInvitation = mode === 'register'
          && requestError instanceof PortalRequestError
          && requestError.status === 400
          && /invitation is invalid or expired/i.test(requestError.message);
        const friendlyError = getPortalAuthErrorMessage(requestError, mode);
          setError(invalidInvitation
            ? 'This invitation link is no longer the active link for this client. Ask your CA to send the latest invitation link, then open that new link before creating the account. If you already registered, choose “Already enrolled? Sign in.”'
          : requestError instanceof TypeError
            ? 'We couldn’t reach the portal service. Check your internet connection and try again. If the problem continues, contact your tax practice.'
            : friendlyError);
      }
    } finally {
      authFlowInProgress.current = false;
      setAuthenticating(false);
    }
  }

  async function performUpload(file: File, source: 'selected' | 'pasted', code: string, purposeText: string) {
    if (!session?.access_token || uploading) return;
    setUploading(true);
    setPurposeError('');
    setError('');
    setNotice('');
    if (source === 'pasted') setPasteError('');
    let uploadSaved = false;
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
        'X-File-Mime-Type': file.type || 'application/octet-stream',
        'X-Upload-Purpose': code,
      };
      if (purposeText) headers['X-Upload-Purpose-Text'] = purposeText;
      const response = await apiFetch('/api/v1/client-portal/documents', {
        method: 'POST',
        headers,
        body: file,
      });
      await readResponse<PortalDocument>(response);
      uploadSaved = true;
      if (source === 'pasted') {
        clearPastedFile();
      } else {
        setSelectedFile(null);
        if (fileInput.current) fileInput.current.value = '';
      }
      setPendingUpload(null);
      setNotice('Your file was received securely and is now available to your practice.');
      try {
        const data = await getPortalData(session.access_token);
        setPortal(data);
      } catch {
        setError('Your file was received, but the upload history could not refresh. Reload this page to check its status.');
      }
    } catch (requestError) {
      if (requestError instanceof PortalRequestError && ['client_deleted', 'portal_access_revoked', 'portal_access_paused'].includes(requestError.code || '')) {
        clearPastedFile();
        setPendingUpload(null);
        await handlePortalAccessRevoked(requestError.message, requestError.code);
      } else {
        const message = requestError instanceof Error
          ? requestError.message
          : uploadSaved
            ? 'Your file was received, but the portal could not refresh.'
            : 'The file could not be uploaded. Your original file has not been changed.';
        setPurposeError(message);
      }
    } finally {
      setUploading(false);
    }
  }

  function openUploadTypeCard(file: File, source: 'selected' | 'pasted') {
    if (uploading) return;
    setError('');
    setNotice('');
    setPasteError('');
    setPurposeCode('');
    setCustomPurpose('');
    setPurposeError('');
    setPendingUpload({ file, source });
  }

  async function confirmUploadWithType() {
    if (!pendingUpload || uploading) return;
    if (!purposeCode) {
      setPurposeError('Select the document type you are uploading.');
      return;
    }
    const purposeText = purposeCode === 'CUSTOM' ? customPurpose.trim() : '';
    if (purposeCode === 'CUSTOM' && (purposeText.length < 3 || purposeText.length > MAX_CUSTOM_PURPOSE_LENGTH)) {
      setPurposeError(`Describe the custom document in 3 to ${MAX_CUSTOM_PURPOSE_LENGTH} characters.`);
      return;
    }
    setPurposeError('');
    await performUpload(pendingUpload.file, pendingUpload.source, purposeCode, purposeText);
  }

  async function uploadSelectedFile() {
    if (!selectedFile) return;
    openUploadTypeCard(selectedFile, 'selected');
  }

  async function uploadPastedFile() {
    if (!pastedFile) return;
    const file = pastedFile;
    openUploadTypeCard(file, 'pasted');
    clearPastedFile();
  }

  async function signOut() {
    const client = supabase ?? await loadSupabase();
    if (!client) return;
    const { error: signOutError } = await client.auth.signOut();
    if (signOutError) {
      setError('You could not be signed out. Close this browser if you are using a shared device.');
      return;
    }
    setPortal(null);
    setError('');
    setNotice('');
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files?.[0]);
  }

  return (
    <main className="client-portal" data-theme={theme}>
      <div className="portal-background-glow portal-background-glow-one" />
      <div className="portal-background-glow portal-background-glow-two" />
      <header className="portal-header">
        <a href="/" className="portal-wordmark" aria-label="Orvexa home">
          <img className="portal-logo portal-logo-light" src="/orvexa-logo.svg" alt="Orvexa" />
          <img className="portal-logo portal-logo-dark" src="/orvexa-logo-dark.svg" alt="Orvexa" />
        </a>
        <div className="portal-header-right">
          <span className="portal-secure-label"><PortalIcon name="lock" size={14} /> PRIVATE CLIENT PORTAL</span>
          <MotionToggle className="portal-motion-toggle" />
          <button
            type="button"
            className="portal-theme-toggle"
            onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-pressed={theme === 'dark'}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          {portal && <button type="button" className="portal-signout" onClick={() => void signOut()}><PortalIcon name="logout" size={15} /> Sign out</button>}
        </div>
      </header>

      <section className="portal-main">
        {!isSupabaseConfigured ? (
          <div className="portal-state-card">
            <span className="portal-state-icon"><PortalIcon name="shield" size={24} /></span>
            <span className="portal-eyebrow">PORTAL SETUP</span>
            <h1>Secure sign-in is not available</h1>
            <p>{error || 'This portal is temporarily unavailable. Please contact your tax practice for help.'}</p>
            <p className="portal-setup-help">Site administrator: configure the public Supabase project URL and publishable key, plus the backend API URL, in the website hosting environment and redeploy. Never add a service-role key to the website.</p>
          </div>
        ) : registrationSuccessEmail ? (
          <div className="portal-registration-success" role="status" aria-live="polite">
            <div className="portal-success-art" aria-hidden="true">
              <span className="portal-success-halo" />
              <span className="portal-success-check"><PortalIcon name="check" size={34} /></span>
              <i className="portal-success-spark portal-success-spark-one" />
              <i className="portal-success-spark portal-success-spark-two" />
              <i className="portal-success-spark portal-success-spark-three" />
              <i className="portal-success-spark portal-success-spark-four" />
            </div>
            <span className="portal-eyebrow"><i /> SECURE ACCOUNT CREATED</span>
            <h1>Your portal is ready.</h1>
            <p>Your account for <strong>{registrationSuccessEmail}</strong> has been created. Sign in with your new password to securely upload documents.</p>
            <button type="button" className="portal-upload-button" onClick={continueRegistrationToSignIn}>
              Continue to sign in <PortalIcon name="arrow" size={16} />
            </button>
            <span className="portal-success-redirect">Redirecting to secure sign-in in {registrationRedirectSeconds}s</span>
          </div>
        ) : !authReady || loadingPortal || checkingInviteStatus ? (
          <div className="portal-state-card portal-loading-card" role="status">
            <span className="portal-loader" />
            <span className="portal-eyebrow">VERIFYING ACCESS</span>
            <h1>One moment, please</h1>
            <p>We’re securely checking your portal access.</p>
          </div>
        ) : portal && session ? (
          <div className="portal-dashboard">
            <section className="portal-welcome">
              <div>
                <span className="portal-eyebrow"><i /> YOUR SECURE WORKSPACE</span>
                <h1>Welcome, <em>{portal.client.name}</em></h1>
                <p>Upload documents directly to your practice. Your files are only available to the authorized Orvexa team.</p>
              </div>
              <div className="portal-welcome-art" aria-hidden="true">
                <span className="portal-art-orbit orbit-a" />
                <span className="portal-art-orbit orbit-b" />
                <span className="portal-art-card"><PortalIcon name="shield" size={29} /><i><PortalIcon name="check" size={13} /></i></span>
                <span className="portal-art-spark spark-a" />
                <span className="portal-art-spark spark-b" />
              </div>
            </section>

            <div className="portal-content-grid">
              <section className="portal-panel portal-upload-panel">
                <div className="portal-panel-heading">
                  <span className="portal-heading-icon"><PortalIcon name="upload" size={17} /></span>
                  <div><h2>Send a document</h2><p>Private, direct, and ready for your practice.</p></div>
                </div>
                <button
                  type="button"
                  className={`portal-dropzone${dragging ? ' is-dragging' : ''}${selectedFile ? ' has-file' : ''}`}
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  disabled={uploading}
                >
                  <input
                    ref={fileInput}
                    className="portal-file-input"
                    type="file"
                    accept={ACCEPTED_FILES}
                    onChange={(event) => {
                      chooseFile(event.currentTarget.files?.[0]);
                      event.currentTarget.value = '';
                    }}
                    aria-label="Choose a document to upload"
                  />
                  <span className="portal-drop-icon"><PortalIcon name={selectedFile ? 'file' : 'upload'} size={22} /></span>
                  {selectedFile ? (
                    <><strong>{selectedFile.name}</strong><span>{formatBytes(selectedFile.size)} · Click to choose another</span></>
                  ) : (
                    <><strong>Drop or paste your file here</strong><span>or <u>browse your device</u> · Ctrl+V</span></>
                  )}
                </button>
                <div className="portal-upload-meta"><span>PDF, PNG, JPG, WEBP, CSV, XLSX</span><span>Up to 20 MB</span></div>
                {selectedFile && <button type="button" className="portal-upload-button" disabled={uploading} onClick={() => void uploadSelectedFile()}>
                  {uploading ? <><span className="portal-button-spinner" /> Uploading securely…</> : <>Upload document <PortalIcon name="arrow" size={16} /></>}
                </button>}
                {notice && <div className="portal-feedback portal-feedback-success" role="status"><PortalIcon name="check" size={16} />{notice}</div>}
                {error && <div className="portal-feedback portal-feedback-error" role="alert">{error}</div>}
                <div className="portal-privacy-note"><PortalIcon name="lock" size={14} /><span>Files are uploaded over HTTPS to private storage. They are not sent through Telegram.</span></div>
              </section>

              <section className="portal-panel portal-history-panel">
                <div className="portal-panel-heading">
                  <span className="portal-heading-icon portal-heading-icon-history"><PortalIcon name="file" size={17} /></span>
                  <div><h2>Your uploads</h2><p>Documents submitted through this portal.</p></div>
                  <span className="portal-count">{portal.documents.length}</span>
                </div>
                {portal.documents.length ? (
                  <ul className="portal-document-list">
                    {portal.documents.map((document) => (
                      <li key={document.id}>
                        <span className="portal-document-icon"><PortalIcon name="file" size={17} /></span>
                        <span className="portal-document-copy"><b title={document.file_name}>{document.file_name}</b><small>{formatBytes(Number(document.file_size_kb || 0) * 1024)} · {formatDate(document.created_at)}</small></span>
                        <span className="portal-document-state"><i /> Received</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="portal-history-empty"><span className="portal-empty-file"><PortalIcon name="file" size={22} /></span><b>No uploads yet</b><span>Documents you send will appear here.</span></div>
                )}
              </section>
            </div>
            <div className="portal-help-line">Signed in as <b>{portal.email}</b> <span>·</span> Need help? Contact your tax practice directly.</div>
          </div>
        ) : (
          <div className="portal-login-layout">
            <section className="portal-login-copy">
              <span className="portal-eyebrow"><i /> A BETTER WAY TO SHARE DOCUMENTS</span>
              <h1>Your documents,<br /><em>delivered privately.</em></h1>
              <p>Open the private invitation link from your CA, then sign in here to access your authorized document upload and file-transfer service. Keep sensitive files out of Telegram and chat messages.</p>
              <div className="portal-trust-list">
                <div><span><PortalIcon name="shield" size={16} /></span><div><b>Private by design</b><small>Your files are available only to your authorized practice.</small></div></div>
                <div><span><PortalIcon name="upload" size={16} /></span><div><b>Simple, secure uploads</b><small>Send supported tax documents from your phone or computer.</small></div></div>
                <div><span><PortalIcon name="lock" size={16} /></span><div><b>Access is invitation-only</b><small>Your CA gives you a private link and your portal account is matched to their client record.</small></div></div>
              </div>
              <p className="portal-chat-note">Telegram remains available for ordinary messages. Please use this portal for files.</p>
            </section>

            <section className="portal-login-card">
              <span className="portal-login-card-mark"><PortalIcon name="lock" size={19} /></span>
              <span className="portal-eyebrow">{inviteToken ? 'PRIVATE CLIENT INVITATION' : 'CLIENT ACCESS'}</span>
              <h2>{mode === 'register' ? 'Create your portal account' : 'Sign in to your portal'}</h2>
              <p>{mode === 'register'
                ? 'Use the exact email address your tax practice has on file. Choose a strong password for future visits.'
                : 'Use the email address and password you set up for your client portal.'}</p>
              {registrationHandoffEmail && mode === 'signin' && (
                <div className="portal-feedback portal-feedback-success portal-account-created-notice" role="status">
                  <PortalIcon name="check" size={16} />
                  <span>Your portal account was created successfully. Sign in below with the password you just chose.</span>
                </div>
              )}
              {inviteAlreadyClaimed && mode === 'signin' && (
                <div className="portal-feedback portal-feedback-success portal-account-created-notice" role="status">
                  <PortalIcon name="check" size={16} />
                  <span>This invitation has already been used to create your portal account. Sign in below to access your documents.</span>
                </div>
              )}
              {inviteStatusNotice && mode === 'register' && (
                <div className="portal-feedback portal-feedback-warning" role="status">
                  <PortalIcon name="shield" size={16} />
                  <span>{inviteStatusNotice}</span>
                </div>
              )}
              {error && <div className="portal-feedback portal-feedback-error" role="alert">{error}</div>}
              {!inviteToken && mode === 'register' ? (
                <div className="portal-invitation-required" role="status">
                  <span><PortalIcon name="shield" size={19} /></span>
                  <b>A private link from your CA is required</b>
                  <p>Open the private, one-time link your CA shared to create your account. Use the same email address your CA has on file; the invitation is matched to that client record. Already enrolled? Sign in instead.</p>
                  <button type="button" onClick={() => { setMode('signin'); setError(''); }}>Already have an account? Sign in</button>
                </div>
              ) : (
                <form onSubmit={(event) => void authenticatePortal(event)}>
                  <label htmlFor="portal-email">Email address</label>
                  <input id="portal-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.currentTarget.value)} placeholder="you@example.com" />
                  <label htmlFor="portal-password">Password</label>
                  <input
                    id="portal-password"
                    type="password"
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    required
                    minLength={mode === 'register' ? 12 : 1}
                    maxLength={128}
                    value={password}
                    onChange={(event) => setPassword(event.currentTarget.value)}
                    placeholder={mode === 'register' ? 'At least 12 characters' : 'Your portal password'}
                  />
                  <button type="submit" className="portal-upload-button" disabled={authenticating || (mode === 'register' && !inviteToken)}>
                    {authenticating
                      ? <><span className="portal-button-spinner" /> {mode === 'register' ? 'Creating secure account…' : 'Signing in securely…'}</>
                      : <>{mode === 'register' ? 'Create secure account' : 'Sign in securely'} <PortalIcon name="arrow" size={16} /></>}
                  </button>
                </form>
              )}
              {inviteToken && <button type="button" className="portal-mode-switch" onClick={() => { setMode((current) => current === 'register' ? 'signin' : 'register'); setError(''); }}>
                {mode === 'register' ? 'Already enrolled? Sign in' : 'First time here? Create your account'}
              </button>}
              <div className="portal-login-foot"><PortalIcon name="shield" size={14} /><span>Access is limited to invited client accounts.</span></div>
            </section>
          </div>
        )}
      </section>

      <footer className="portal-footer">
        <span>© {new Date().getFullYear()} Orvexa</span>
        <span><PortalIcon name="lock" size={12} /> Secure client document portal</span>
        <a href="/privacy">Privacy notice</a>
      </footer>

      {portal && session && pastedFile && (
        <div
          className="portal-paste-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !uploading) {
              clearPastedFile();
            }
          }}
        >
          <div
            className="portal-paste-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="portal-paste-title"
            aria-describedby="portal-paste-question"
          >
            <div className="portal-paste-card-head">
              <span className="portal-heading-icon"><PortalIcon name="upload" size={17} /></span>
              <div>
                <span className="portal-eyebrow">CLIPBOARD FILE DETECTED</span>
                <h2 id="portal-paste-title">Do you want to upload this file?</h2>
              </div>
            </div>

            <div className="portal-paste-file-box">
              {pastedPreviewUrl ? (
                <div className="portal-paste-preview">
                  <img src={pastedPreviewUrl} alt={`Preview of ${pastedFile.name}`} />
                </div>
              ) : (
                <div className="portal-paste-file-badge" aria-hidden="true">
                  <PortalIcon name="file" size={24} />
                  <span>{getFileExtension(pastedFile.name).replace('.', '').toUpperCase() || 'FILE'}</span>
                </div>
              )}
              <div className="portal-paste-file-meta">
                <strong title={pastedFile.name}>{pastedFile.name}</strong>
                <span>{formatBytes(pastedFile.size)} · {getFileExtension(pastedFile.name).replace('.', '').toUpperCase() || 'Document'}</span>
              </div>
            </div>

            <p id="portal-paste-question" className="portal-paste-question">
              Clicking <strong>Yes</strong> will upload this file securely to your practice.
            </p>

            {pasteCardNote && (
              <div className="portal-feedback portal-feedback-warning" role="status">
                <PortalIcon name="shield" size={16} />
                <span>{pasteCardNote}</span>
              </div>
            )}

            {pasteError && (
              <div className="portal-feedback portal-feedback-error" role="alert">
                {pasteError}
              </div>
            )}

            <div className="portal-paste-actions">
              <button
                type="button"
                className="portal-paste-cancel"
                disabled={uploading}
                onClick={clearPastedFile}
              >
                No, cancel
              </button>
              <button
                ref={pasteConfirmButton}
                type="button"
                className="portal-upload-button"
                disabled={uploading}
                onClick={() => void uploadPastedFile()}
              >
                {uploading
                  ? <><span className="portal-button-spinner" /> Uploading securely…</>
                  : <>Yes, upload file <PortalIcon name="arrow" size={16} /></>}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingUpload && (
        <div
          className="portal-paste-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !uploading) {
              setPendingUpload(null);
            }
          }}
        >
          <div
            className="portal-paste-card portal-type-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="portal-type-title"
            aria-describedby="portal-type-intro"
          >
            <div className="portal-paste-card-head">
              <span className="portal-heading-icon"><PortalIcon name="file" size={17} /></span>
              <div>
                <span className="portal-eyebrow">DOCUMENT TYPE</span>
                <h2 id="portal-type-title">What are you uploading?</h2>
              </div>
            </div>

            <p id="portal-type-intro" className="portal-type-intro">
              Choose the type so your practice can route this document correctly. Pick a common type or describe your own.
            </p>

            <div className="portal-type-file">
              <span className="portal-type-file-badge" aria-hidden="true">
                <PortalIcon name="file" size={20} />
                <span>{getFileExtension(pendingUpload.file.name).replace('.', '').toUpperCase() || 'FILE'}</span>
              </span>
              <div className="portal-paste-file-meta">
                <strong title={pendingUpload.file.name}>{pendingUpload.file.name}</strong>
                <span>{formatBytes(pendingUpload.file.size)} · {getFileExtension(pendingUpload.file.name).replace('.', '').toUpperCase() || 'Document'}</span>
              </div>
            </div>

            <div className="portal-type-label-row">
              <span className="portal-type-label">Document type</span>
              <span className="portal-type-required">Required</span>
            </div>
            <div className="portal-type-grid" role="group" aria-label="Document type">
              {DEFAULT_UPLOAD_PURPOSES.map((purpose) => {
                const selected = purposeCode === purpose.code;
                return (
                  <button
                    key={purpose.code}
                    type="button"
                    aria-pressed={selected}
                    className={'portal-type-option' + (selected ? ' is-selected' : '')}
                    disabled={uploading}
                    onClick={() => { setPurposeCode(purpose.code); setPurposeError(''); }}
                  >
                    <span className="portal-type-option-icon"><PortalIcon name={PURPOSE_ICONS[purpose.code] || 'file'} size={18} /></span>
                    <span className="portal-type-option-label">{purpose.label}</span>
                    <span className="portal-type-option-check" aria-hidden="true"><PortalIcon name="check" size={12} /></span>
                  </button>
                );
              })}
            </div>

            {purposeCode === 'CUSTOM' && (
              <div className="portal-type-custom">
                <label htmlFor="portal-custom-type">Describe the document</label>
                <input
                  id="portal-custom-type"
                  type="text"
                  maxLength={MAX_CUSTOM_PURPOSE_LENGTH}
                  value={customPurpose}
                  disabled={uploading}
                  onChange={(event) => { setCustomPurpose(event.currentTarget.value); setPurposeError(''); }}
                  placeholder="e.g. Rent agreement, tuition fee receipt"
                />
                <small>{customPurpose.trim().length}/{MAX_CUSTOM_PURPOSE_LENGTH} · 3–{MAX_CUSTOM_PURPOSE_LENGTH} characters</small>
              </div>
            )}

            {purposeError && (
              <div className="portal-feedback portal-feedback-error" role="alert">
                {purposeError}
              </div>
            )}

            <div className="portal-paste-actions">
              <button
                type="button"
                className="portal-paste-cancel"
                disabled={uploading}
                onClick={() => setPendingUpload(null)}
              >
                Cancel
              </button>
              <button
                ref={typeCardConfirmButton}
                type="button"
                className="portal-upload-button"
                disabled={uploading}
                onClick={() => void confirmUploadWithType()}
              >
                {uploading
                  ? <><span className="portal-button-spinner" /> Uploading securely…</>
                  : <>Upload file <PortalIcon name="arrow" size={16} /></>}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
