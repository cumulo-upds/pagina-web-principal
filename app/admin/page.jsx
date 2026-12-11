'use client';

import { useEffect, useRef, useState } from 'react';
import { getBackend, readResult } from './backend';
import Editor from './editor';
import styles from './admin.module.css';

const titles = {
  login: 'Acceso de organizadores', forgot: 'Recuperar contraseña',
  check: 'Comprobar acceso', denied: 'Sin acceso editorial',
};

function authMessage(error, step) {
  if (error.status === 0 || error.status >= 500 || error.name === 'TypeError') return 'El servicio no responde. Intenta de nuevo en unos minutos.';
  if (error.status === 429) return 'Hay demasiados intentos. Espera unos minutos antes de volver a intentar.';
  if (step === 'login') return 'No se pudo iniciar sesión. Revisa el correo y la contraseña.';
  if (error.code === '42501') return 'Tu cuenta no tiene acceso editorial. Contacta al equipo organizador.';
  return 'No se pudo completar la solicitud. Intenta de nuevo o contacta al equipo organizador.';
}

export default function AdminPage() {
  const [backend, setBackend] = useState(null);
  const [configured, setConfigured] = useState(true);
  const [step, setStep] = useState('loading');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const running = useRef(false);
  const heading = useRef(null);

  useEffect(() => {
    try {
      const client = getBackend();
      setBackend(client);
      setConfigured(Boolean(client));
    } catch {
      setConfigured(false);
    }
    setStep('login');
  }, []);

  useEffect(() => { if (step !== 'login') heading.current?.focus(); }, [step]);

  async function run(task, context = step) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await task();
    } catch (failure) {
      if (failure.code === 'invalid_credential' && context !== 'login') {
        setStep('login');
        setError('La sesión terminó. Vuelve a iniciar sesión.');
      } else {
        setError(authMessage(failure, context));
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  async function checkAccess() {
    setStep('check');
    const { session } = await readResult(backend.auth.getSession()) ?? {};
    if (!session?.user?.id) {
      setStep('login');
      setError('No hay una sesión activa. Vuelve a iniciar sesión.');
      return;
    }
    const admins = await readResult(backend.from('admins').select('user_id').eq('user_id', session.user.id).limit(1));
    setStep(admins?.some(row => row.user_id === session.user.id) ? 'editor' : 'denied');
  }

  function go(next) {
    setStep(next);
    setError('');
    setMessage('');
  }

  function signOut() {
    run(async () => {
      go('login');
      setEmail('');
      const result = await backend.auth.signOut();
      if (result.error) setError('Se cerró la sesión en este navegador, pero el servicio no pudo confirmarlo.');
    });
  }

  if (step === 'loading') return <p role="status">Cargando el panel editorial…</p>;
  if (!configured) return <section className={styles.access}><h1>Panel no disponible</h1><p>Falta configurar el servicio editorial en este entorno.</p></section>;
  if (step === 'editor') return <Editor backend={backend} signOut={signOut} accessLost={async (expired) => {
    if (!expired) {
      go('denied');
      setError('Tu permiso editorial ya no está activo.');
    } else {
      go('login');
      setError('La sesión terminó. Vuelve a iniciar sesión.');
      try { await backend.auth.signOut(); } catch { /* The expired session cannot be reused. */ }
    }
  }} />;

  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    run(async () => {
      if (step === 'login') {
        await readResult(backend.auth.signIn.email({ email: email.trim(), password: fields.get('password') }));
        await checkAccess();
      } else if (step === 'forgot') {
        await readResult(backend.auth.requestPasswordReset({ email: email.trim(), redirectTo: new URL('/admin/reset', location.origin).href }));
        setMessage('Si el correo corresponde a una cuenta, recibirá un enlace para crear una contraseña.');
      }
    });
  }

  return (
    <section className={styles.access}>
      <h1 id="access-heading" ref={heading} tabIndex={-1}>{titles[step]}</h1>
      {step === 'login' && <p>Entra con la cuenta que habilitó el equipo de Cúmulo.</p>}
      {step === 'denied' && <p>Tu cuenta está activa, pero solo el equipo organizador puede conceder acceso a los borradores.</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {message && <p role="status" className={styles.notice}>{message}</p>}
      {(step === 'login' || step === 'forgot') && (
        <form key={step} method="post" aria-labelledby="access-heading" onSubmit={submit} className={styles.stack}>
          <div className={styles.field}><label htmlFor="admin-email">Correo electrónico</label><input id="admin-email" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={email} onChange={event => setEmail(event.target.value)} /></div>
          {step === 'login' && <div className={styles.field}><label htmlFor="admin-password">Contraseña</label><input id="admin-password" name="password" type="password" autoComplete="current-password" required maxLength={128} /></div>}
          <div className={styles.actions}>
            <button type="submit" className={styles.primary} disabled={busy}>{busy ? 'Procesando…' : step === 'login' ? 'Iniciar sesión' : 'Enviar enlace'}</button>
            {step === 'login' && <button type="button" disabled={busy} onClick={() => go('forgot')}>Olvidé mi contraseña</button>}
            {step === 'forgot' && <button type="button" disabled={busy} onClick={() => go('login')}>Volver al acceso</button>}
          </div>
        </form>
      )}
      {step === 'check' && (busy ? <p role="status">Comprobando permisos…</p> : <button type="button" onClick={() => run(checkAccess)}>Volver a comprobar</button>)}
      {(step === 'check' || step === 'denied') && <div className={styles.actions}>
        <button type="button" disabled={busy} onClick={signOut}>Cerrar sesión</button>
      </div>}
    </section>
  );
}
