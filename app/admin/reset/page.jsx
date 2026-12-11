'use client';

import { useEffect, useRef, useState } from 'react';
import { getBackend, readResult } from '../backend';
import styles from '../admin.module.css';

export default function ResetPassword() {
  const [token, setToken] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const running = useRef(false);

  useEffect(() => {
    const url = new URL(location.href);
    if (url.search) {
      setToken(url.searchParams.get('token') ?? '');
      history.replaceState(history.state, '', url.pathname);
    } else {
      setToken(value => value ?? '');
    }
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (running.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const newPassword = fields.get('password');
    if (newPassword !== fields.get('confirmation')) {
      form.elements.confirmation.setCustomValidity('Las contraseñas no coinciden.');
      form.elements.confirmation.reportValidity();
      return;
    }
    running.current = true;
    setBusy(true);
    setError('');
    try {
      const backend = getBackend();
      if (!backend) throw new Error('Missing backend');
      await readResult(backend.auth.resetPassword({ token, newPassword }));
      setToken('');
      setDone(true);
    } catch (failure) {
      setError(failure.code === 'PASSWORD_TOO_SHORT' ? 'La contraseña es demasiado corta. Usa una más larga.'
        : failure.code === 'INVALID_TOKEN' ? 'El enlace ya no sirve. Pide uno nuevo en el panel.'
          : 'No se pudo cambiar la contraseña. Vuelve a intentar o pide un enlace nuevo en el panel.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <section className={styles.access}>
      <h1 id="reset-heading">Crear una contraseña</h1>
      {done ? <p role="status">La contraseña se cambió. Ya puedes iniciar sesión con la nueva.</p>
        : token === null ? <p role="status">Comprobando el enlace…</p>
          : !token ? <p>Falta un enlace de recuperación válido. Puedes pedir uno desde el panel.</p>
            : <form className={styles.stack} method="post" aria-labelledby="reset-heading" onSubmit={submit}>
              <div className={styles.field}><label htmlFor="reset-password">Contraseña nueva</label><input id="reset-password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} aria-describedby="reset-length" required onChange={event => event.target.form.elements.confirmation.setCustomValidity('')} /><small id="reset-length" className={styles.hint}>Usa al menos 12 caracteres.</small></div>
              <div className={styles.field}><label htmlFor="reset-confirmation">Repite la contraseña</label><input id="reset-confirmation" name="confirmation" type="password" autoComplete="new-password" maxLength={128} required onChange={event => event.target.setCustomValidity('')} /></div>
              {error && <p role="alert" className={styles.error}>{error}</p>}
              <div className={styles.actions}><button className={styles.primary} disabled={busy}>{busy ? 'Cambiando…' : 'Cambiar contraseña'}</button></div>
            </form>}
      <p><a href="/admin">Volver al acceso</a></p>
    </section>
  );
}
