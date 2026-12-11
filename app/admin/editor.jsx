'use client';

import { useEffect, useRef, useState } from 'react';
import { readResult } from './backend';
import { buildDraft, eventFields, formValues, parseLuma, previewReady, projectFields, toBoliviaInput } from './editorial.mjs';
import styles from './admin.module.css';

const label = { event: 'Evento', project: 'Proyecto' };
const when = value => toBoliviaInput(value).replace('T', ' ').slice(0, 16);
const title = row => row.kind === 'event' ? row.data.title : row.data.nombre;
const recordOk = row => row && row.id && ['event', 'project'].includes(row.kind) && Number.isInteger(row.version) && row.data && typeof row.published === 'boolean';

function Preview({ snapshot, close }) {
  const iframe = useRef(null);
  const [listening, setListening] = useState(false);
  const [ready, setReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const origin = location.origin;
    function receive(event) {
      const target = iframe.current?.contentWindow;
      if (previewReady(event, target, origin)) {
        clearTimeout(timer);
        setReady(true);
        setTimedOut(false);
        const { kind, data, now } = snapshot;
        target.postMessage({ type: 'cumulo:editorial-preview', kind, data, now }, origin);
      }
    }
    window.addEventListener('message', receive);
    setListening(true);
    const timer = setTimeout(() => setTimedOut(true), 10000);
    return () => { clearTimeout(timer); window.removeEventListener('message', receive); };
  }, [snapshot]);

  return <section className={styles.preview} aria-labelledby="preview-heading">
    <div className={styles.split}><div><h2 id="preview-heading">Vista previa privada</h2><p>No publica cambios. Las acciones y el contenido externo están desactivados.</p></div><button type="button" onClick={close}>Cerrar vista previa</button></div>
    {!ready && <p role="status">{timedOut ? 'No se pudo iniciar la vista previa. Ciérrala e inténtalo de nuevo.' : 'Cargando vista previa…'}</p>}
    {listening && <iframe ref={iframe} title="Vista previa de la portada de Cúmulo" src="/?editorial-preview=1" sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" />}
  </section>;
}

function download(name, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cumulo-${name}-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Editor({ backend, signOut, accessLost }) {
  const [rows, setRows] = useState(null);
  const [record, setRecord] = useState(null);
  const [kind, setKind] = useState(null);
  const [values, setValues] = useState({});
  const [initial, setInitial] = useState({});
  const [busy, setBusy] = useState('');
  const [fault, setFault] = useState('');
  const [notice, setNotice] = useState('');
  const [invalid, setInvalid] = useState('');
  const [review, setReview] = useState(false);
  const [action, setAction] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [clock, setClock] = useState('actual');
  const running = useRef(false);
  const dialog = useRef(null);
  const form = useRef(null);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  const latest = record && rows?.find(row => row.id === record.id);
  const stale = Boolean(record && !review && (!latest || latest.version !== record.version));

  useEffect(() => {
    if (!dirty) return;
    function guard(event) { event.preventDefault(); event.returnValue = ''; }
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [dirty]);

  async function list() {
    const data = await readResult(backend.rpc('editorial_list'));
    if (!Array.isArray(data) || !data.every(recordOk)) throw new Error('Invalid list');
    return data;
  }

  function reportAccess(failure) {
    if (failure.code === 'invalid_credential' || (failure.status === 401 && failure.code !== '42501')) {
      accessLost(true);
      return true;
    }
    if (failure.code === '42501') {
      // A local backend may have fallen back to anon after the session expired.
      void readResult(backend.auth.getSession()).then(data => accessLost(!data?.session), () => accessLost(false));
      return true;
    }
    return false;
  }

  async function refresh() {
    if (running.current) return;
    running.current = true;
    setBusy('list');
    setFault('');
    setNotice('');
    try {
      setRows(await list());
      if (review) setNotice('Lista actualizada. Comprueba si el cambio quedó registrado antes de volver a guardar.');
      setReview(false);
    } catch (failure) {
      if (!reportAccess(failure)) setFault('No se pudo cargar la lista. Tu edición sigue abierta; vuelve a intentar.');
    } finally {
      running.current = false;
      setBusy('');
    }
  }

  useEffect(() => { void refresh(); }, []);

  function select(nextKind, row = null, force = false) {
    if (!force && dirty && !window.confirm('Hay cambios sin guardar. ¿Quieres descartarlos?')) return;
    const fields = formValues(nextKind, row);
    setRecord(row);
    setKind(nextKind);
    setInitial(fields);
    setValues(fields);
    setInvalid('');
    setFault('');
    setNotice('');
    setSnapshot(null);
    setClock('actual');
  }

  function change(name, value) {
    form.current?.elements[name]?.setCustomValidity?.('');
    if (invalid === name) setInvalid('');
    setValues(previous => ({ ...previous, [name]: value }));
  }

  async function importLuma() {
    let source;
    try { source = parseLuma(values.luma ?? '', 'link'); } catch (failure) { setFault(failure.message); return; }
    if (running.current) return;
    running.current = true;
    setBusy('luma'); setFault(''); setNotice('');
    try {
      const credentials = await readResult(backend.auth.token());
      if (!credentials?.token) { accessLost(true); return; }
      const id = source.lumaId ?? new URL(source.url).pathname.slice(1);
      const response = await fetch(`/admin/luma-import?event=${encodeURIComponent(id)}`, {
        method: 'POST', headers: { Authorization: `Bearer ${credentials.token}` }, signal: AbortSignal.timeout(15000),
      });
      if (response.status === 401) { accessLost(true); return; }
      if (response.status === 403) { accessLost(false); return; }
      if (!response.ok) throw new Error('Import unavailable');
      const data = await response.json();
      const fields = { title: data.title, start: toBoliviaInput(data.start), end: toBoliviaInput(data.end), location: data.location };
      const additions = Object.fromEntries(Object.entries(fields).filter(([name, value]) => value && !values[name]?.trim()));
      for (const name of [...Object.keys(additions), 'luma', ...(data.online ? ['location'] : [])]) form.current?.elements[name]?.setCustomValidity('');
      setInvalid('');
      setValues(previous => ({ ...previous, ...additions, ...(!source.lumaId && { luma: data.lumaId }), ...(data.online && !previous.location && { online: true }) }));
      setNotice('Se completaron los campos vacíos disponibles. Compara el horario con el anuncio en Luma antes de publicar.');
    } catch {
      setFault('No se pudieron importar los datos. Conservamos el enlace de Luma; puedes completar los demás campos a mano.');
    } finally {
      running.current = false; setBusy('');
    }
  }

  function draft() {
    try {
      const data = buildDraft(kind, values);
      setInvalid('');
      return data;
    } catch (failure) {
      const control = failure.field && form.current?.elements[failure.field];
      if (control) {
        control.setCustomValidity(failure.message);
        control.reportValidity();
        setInvalid(failure.field);
        setFault(failure.message);
      } else setFault('No se pudieron validar los campos.');
      return null;
    }
  }

  async function mutate(command, data = null) {
    if (running.current || review || stale) return;
    running.current = true;
    setBusy(command);
    setFault('');
    setNotice('');
    try {
      const result = await readResult(backend.rpc('editorial_mutate', {
        p_action: command, p_kind: kind, p_id: record?.id ?? null, p_version: record?.version ?? null, p_data: data,
      }));
      if (!recordOk(result)) throw new Error('Invalid result');
      setRows(current => current.some(row => row.id === result.id) ? current.map(row => row.id === result.id ? result : row) : [result, ...current]);
      select(kind, result, true);
      setNotice(`${{ save: 'Borrador guardado', publish: 'Publicado', withdraw: 'Retirado de la portada' }[command]}. Versión ${result.version}.`);
    } catch (failure) {
      if (reportAccess(failure)) return;
      if (failure.code === 'PT409' || failure.status === 409) {
        setReview(true);
        setFault('Otra edición cambió el registro o ya existe un repositorio con esa dirección. Actualiza la lista para comparar. Tu edición no se descartó.');
      } else if (['22023', '23505', '23514'].includes(failure.code)) {
        setFault('El servicio rechazó los datos. Revisa los campos o si el repositorio ya existe.');
      } else {
        setReview(true);
        setFault('No se pudo confirmar el cambio. Actualiza la lista y comprueba el estado antes de reintentar.');
      }
    } finally {
      running.current = false;
      setBusy('');
    }
  }

  async function exportData(privateCopy) {
    if (running.current) return;
    running.current = true;
    setBusy('export');
    setFault('');
    setNotice('');
    try {
      const data = privateCopy ? await list() : await readResult(backend.rpc('public_feed'));
      if (!privateCopy && (!Array.isArray(data?.events) || !Array.isArray(data?.past) || !Array.isArray(data?.projects))) throw new Error('Invalid feed');
      const exported_at = new Date().toISOString();
      download(privateCopy ? 'borradores-privados' : 'publico', privateCopy ? {
        format_version: 1, exported_at,
        items: data.map(({ id, kind, version, data, updated_at }) => ({ id, kind, version, data, updated_at, published: null })),
      } : { format_version: 1, exported_at, feed: data });
      setNotice(privateCopy ? 'Copia privada descargada. Guárdala fuera del repositorio y del sitio.' : 'Copia pública descargada.');
    } catch (failure) {
      if (!reportAccess(failure)) setFault('No se pudo generar la copia. Intenta de nuevo.');
    } finally {
      running.current = false;
      setBusy('');
    }
  }

  function renderPreview() {
    setFault('');
    const data = draft();
    if (!data) return;
    const now = kind === 'project' || clock === 'actual' ? Date.now() : {
      upcoming: Date.parse(data.start) - 3600000,
      active: Date.parse(data.start),
      past: Date.parse(data.end) + 1000,
    }[clock];
    setSnapshot(previous => ({ kind, data, now, revision: (previous?.revision ?? 0) + 1 }));
  }

  function promptAction(command) {
    if (busy || dirty || review || stale || !record) return;
    setAction(command);
    dialog.current.showModal();
  }

  return <>
    <div className={styles.split}>
      <div><h1>Eventos y Laboratorio</h1><p>Guarda en privado, revisa la portada y decide cuándo publicar.</p></div>
      <button type="button" disabled={Boolean(busy)} onClick={() => { if (!dirty || window.confirm('Hay cambios sin guardar. ¿Quieres cerrar la sesión y descartarlos?')) signOut(); }}>Cerrar sesión</button>
    </div>
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {fault && <p role="alert" className={styles.error}>{fault}</p>}
    <div className={styles.workspace}>
      <aside className={styles.index} aria-labelledby="list-heading">
        <div className={styles.split}><h2 id="list-heading">Contenido</h2><button type="button" disabled={Boolean(busy)} onClick={refresh}>{busy === 'list' ? 'Cargando…' : 'Actualizar lista'}</button></div>
        {!rows ? <p role="status">{busy === 'list' || !fault ? 'Cargando borradores…' : 'La lista no está disponible.'}</p> : <>
          <div className={styles.actions}><button type="button" disabled={Boolean(busy || review)} onClick={() => select('event')}>Nuevo evento</button><button type="button" disabled={Boolean(busy || review)} onClick={() => select('project')}>Nuevo proyecto</button></div>
          {!rows.length && <p>Todavía no hay fichas. Crea un evento o un proyecto para empezar.</p>}
          {['event', 'project'].map(section => {
            const entries = rows.filter(row => row.kind === section);
            return entries.length > 0 && <section key={section}><h3>{section === 'event' ? 'Eventos' : 'Proyectos'}</h3><ul>{entries.map(row => <li key={row.id}><button type="button" disabled={Boolean(busy || review)} aria-current={row.id === record?.id ? 'true' : undefined} onClick={() => select(row.kind, row)}><strong>{title(row)}</strong><small>{row.published ? 'En portada' : 'Solo borrador'} · v{row.version}</small></button></li>)}</ul></section>;
          })}
          <details><summary>Copias de contenido</summary><p>Descarga la portada publicada o una copia privada que se puede restaurar como borradores. No incluye versiones publicadas ni ediciones sin guardar.</p><div className={styles.actions}><button type="button" disabled={Boolean(busy)} onClick={() => exportData(false)}>Exportar portada</button><button type="button" disabled={Boolean(busy)} onClick={() => exportData(true)}>Exportar borradores privados</button></div></details>
        </>}
      </aside>
      {!kind ? <section className={styles.edit}><h2>Elige qué editar</h2><p>Abre una ficha de la lista, o crea una nueva. Guardar no cambia lo que se ve en la portada.</p></section> :
        <section className={styles.edit} aria-labelledby="edit-heading">
          <h2 id="edit-heading">{record ? label[kind] : kind === 'event' ? 'Nuevo evento' : 'Nuevo proyecto'}</h2>
          <p>{record ? (record.published ? `En portada desde ${when(record.published_at)} (Cochabamba). Borrador v${record.version}.` : `Solo borrador · v${record.version}.`) : 'Aún no guardado.'} {dirty && 'Hay cambios sin guardar.'}</p>
          {stale && <div className={styles.error}><p role="alert">El registro cambió. Tu formulario sigue aquí; compara antes de descartar tu edición.</p>{latest && <><details><summary>Ver borrador actual (v{latest.version})</summary><pre>{JSON.stringify(latest.data, null, 2)}</pre></details><button type="button" onClick={() => select(kind, latest)}>Abrir borrador actual</button></>}</div>}
          <form ref={form} className={styles.stack} method="post" aria-labelledby="edit-heading" inert={Boolean(busy)} onSubmit={event => { event.preventDefault(); const data = draft(); if (data) void mutate('save', data); }}>
             <p className={styles.hint}>{kind === 'event' ? 'Las fechas usan la hora de Cochabamba (UTC−04:00).' : 'Añade solo proyectos cuya difusión esté aprobada.'} Los campos con * son obligatorios.</p>
            {(kind === 'event' ? eventFields : projectFields).map(({ name, label: fieldLabel, max, required, multiline, type, step, hint }) => {
              const mandatory = required || (name === 'location' && !values.online);
              const id = `editor-${name}`;
              const props = { id, name, required: mandatory, maxLength: max, value: values[name] ?? '', 'aria-invalid': invalid === name || undefined, 'aria-describedby': hint ? `${id}-hint` : undefined, onChange: event => change(name, event.target.value) };
              return <div className={styles.field} key={name}>
                {name === 'location' && <div className={styles.check}><input id="editor-online" name="online" type="checkbox" checked={Boolean(values.online)} onChange={event => { change('location', values.location ?? ''); change('online', event.target.checked); }} /><label htmlFor="editor-online">Evento en línea</label></div>}
                <label htmlFor={id}>{fieldLabel}{mandatory && <span aria-hidden="true"> *</span>}</label>
                {multiline ? <textarea rows={3} {...props} /> : <input {...props} type={type ?? 'text'} step={step} min={type === 'number' ? 0 : undefined} max={type === 'number' ? 10000 : undefined} />}
                 {hint && <small className={styles.hint} id={`${id}-hint`}>{hint}</small>}
                 {name === 'luma' && <div><button type="button" disabled={!values.luma?.trim() || Boolean(busy)} onClick={importLuma}>Completar desde Luma</button></div>}
              </div>;
             })}
            <div className={styles.actions}>
              <button type="submit" disabled={Boolean(busy || review || stale)} className={styles.primary}>{busy === 'save' ? 'Guardando…' : 'Guardar borrador'}</button>
              <button type="button" disabled={Boolean(busy)} onClick={renderPreview}>Ver vista previa</button>
            </div>
          </form>
          {kind === 'event' && <div className={styles.field}><label htmlFor="preview-clock">Reloj de la vista previa</label><select id="preview-clock" value={clock} onChange={event => { setClock(event.target.value); setSnapshot(null); }}><option value="actual">Hora actual</option><option value="upcoming">Antes del inicio</option><option value="active">En curso</option><option value="past">Después del final</option></select></div>}
          {snapshot && <Preview key={snapshot.revision} snapshot={snapshot} close={() => setSnapshot(null)} />}
          <div className={styles.publication}>
            <h3>Publicación</h3><p>{!record || dirty ? 'Guarda el borrador antes de publicar o retirar.' : 'Publicar hace visible la versión guardada. Retirar oculta la ficha sin borrar el borrador.'}</p>
            <div className={styles.actions}>
              <button type="button" disabled={Boolean(busy || !record || dirty || review || stale)} onClick={() => promptAction('publish')}>{busy === 'publish' ? 'Publicando…' : 'Publicar'}</button>
              {record?.published && <button type="button" disabled={Boolean(busy || dirty || review || stale)} onClick={() => promptAction('withdraw')}>{busy === 'withdraw' ? 'Retirando…' : 'Retirar de la portada'}</button>}
            </div>
          </div>
        </section>}
    </div>
    <dialog ref={dialog} aria-labelledby="confirm-heading" onClose={() => setAction(null)}>
      {action && record && <form method="dialog" className={styles.stack} onSubmit={event => {
        event.preventDefault();
        dialog.current.close();
        void mutate(action, action === 'publish' && kind === 'project' ? { confirmPublicRepo: true } : null);
      }}>
        <h2 id="confirm-heading">{action === 'publish' ? 'Confirmar publicación' : 'Confirmar retiro'}</h2>
        <p><strong>{title(record)}</strong></p>
        {action === 'withdraw' ? <p>Se ocultará de la portada. El borrador quedará guardado.</p> : kind === 'event'
          ? <p>Horario en Cochabamba: {when(record.data.start)} a {when(record.data.end)}. Comprueba que coincida con Luma y que los enlaces sean públicos.</p>
          : <><p>Abre el <a href={record.data.repo} target="_blank" rel="noopener noreferrer">repositorio en GitHub</a> y comprueba que se pueda ver sin iniciar sesión.</p><div className={styles.check}><input id="confirm-repo" name="confirmRepo" type="checkbox" required /><label htmlFor="confirm-repo">Verifiqué sin sesión que el repositorio es público y que se puede difundir.</label></div></>}
        <div className={styles.actions}><button type="button" onClick={() => dialog.current.close()}>Cancelar</button><button type="submit" className={styles.primary}>{action === 'publish' ? 'Publicar en la portada' : 'Retirar de la portada'}</button></div>
      </form>}
    </dialog>
  </>;
}
