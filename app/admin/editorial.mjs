const idPattern = /^evt-[A-Za-z0-9]+$/;
const lumaHosts = new Set(['luma.com', 'lu.ma']);

function fieldError(field, message) {
  throw Object.assign(new Error(message), { field });
}

function httpsUrl(raw) {
  if (!/^https:\/\//i.test(raw) || /[\s\\]/.test(raw)) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port ? url : null;
  } catch {
    return null;
  }
}

function lumaDestination(raw, embed) {
  const url = httpsUrl(raw.trim());
  if (!url || !lumaHosts.has(url.hostname)) fieldError('luma', 'Usa un enlace HTTPS de luma.com o lu.ma.');
  const path = url.pathname;
  const id = embed
    ? /^\/embed\/event\/(evt-[A-Za-z0-9]+)\/(?:simple|standard)\/?$/.exec(path)?.[1]
    : /^\/(?:event\/)?(evt-[A-Za-z0-9]+)\/?$/.exec(path)?.[1];
  if (id) return { id };
  if (!embed && /^\/[A-Za-z0-9][A-Za-z0-9_-]*\/?$/.test(path) && !/^\/(?:event|embed|discover|home|signin|signup|login|calendar|events|settings|pricing)\/?$/i.test(path)) {
    return { url: `${url.origin}${path.replace(/\/$/, '')}` };
  }
  fieldError('luma', 'El enlace no tiene un formato de evento de Luma reconocido.');
}

export function parseLuma(input, mode) {
  const value = input.trim();
  const ids = new Set();
  const links = new Set();
  function add({ id, url }) {
    if (id) ids.add(id);
    if (url) links.add(url);
  }

  if (idPattern.test(value)) {
    ids.add(value);
  } else if (value.startsWith('<')) {
    // Template contents are inert. Never attach the template or any extracted node to the DOM.
    const template = document.createElement('template');
    template.innerHTML = value;
    for (const node of template.content.querySelectorAll('a[href], iframe, button[data-luma-event-id], a[data-luma-event-id]')) {
      if (node.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;
      if (node.localName === 'iframe') add(lumaDestination(node.getAttribute('src') ?? '', true));
      if (node.localName === 'a' && node.hasAttribute('href')) add(lumaDestination(node.getAttribute('href'), false));
      if (node.hasAttribute('data-luma-event-id')) {
        const id = node.getAttribute('data-luma-event-id');
        if (!idPattern.test(id)) fieldError('luma', 'El ID del fragmento de Luma no es válido.');
        ids.add(id);
      }
    }
  } else {
    add(lumaDestination(value, false));
  }

  if (ids.size > 1 || links.size > 1) fieldError('luma', 'Pega los datos de un solo evento de Luma.');
  const [id = null] = ids;
  const [link] = links;
  if ((!id && !link) || id?.length > 80 || link?.length > 2048) fieldError('luma', 'Pega un ID, un enlace o el botón o iframe oficial de Luma.');
  if (mode === 'embed' && !id) fieldError('luma', 'Para incrustar la inscripción, usa un ID o el iframe oficial.');
  return { lumaId: id, url: id ? `https://luma.com/event/${id}` : link, mode };
}

export const projectFields = [
  { name: 'nombre', label: 'Título', max: 120, required: true },
  { name: 'descripcion', label: 'Descripción', max: 300, multiline: true, required: true },
  { name: 'repo', label: 'Repositorio público de GitHub', max: 160, required: true, hint: 'Formato: https://github.com/organizacion/repositorio' },
  { name: 'imagen', label: 'Imagen', max: 2048, hint: 'Usa una URL HTTPS pública o una ruta de /assets/.' },
  { name: 'orden', label: 'Orden', type: 'number', required: true, hint: 'Entre 0 y 10000. Los números menores aparecen primero.' },
];

export const eventFields = [
  { name: 'luma', label: 'Enlace, ID o HTML de Luma', max: 12000, multiline: true, required: true, hint: 'Pega el iframe, el botón oficial o el enlace del evento.' },
  { name: 'title', label: 'Título', max: 120, required: true },
  { name: 'start', label: 'Inicio', type: 'datetime-local', step: 1, required: true },
  { name: 'end', label: 'Fin', type: 'datetime-local', step: 1, required: true },
  { name: 'location', label: 'Lugar', max: 200 },
];

export function toBoliviaInput(value) {
  if (!value) return '';
  const local = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/La_Paz', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).format(new Date(value));
  return local.replace(' ', 'T');
}

function fromBoliviaInput(value, field) {
  const iso = `${value}-04:00`;
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?$/.test(value) || !Number.isFinite(Date.parse(iso))) {
    fieldError(field, 'Indica una fecha y hora de Cochabamba válidas.');
  }
  const utc = new Date(iso).toISOString();
  if (toBoliviaInput(utc) !== (value.length === 16 ? `${value}:00` : value)) fieldError(field, 'Indica una fecha y hora de Cochabamba válidas.');
  return utc;
}

export function formValues(kind, record) {
  const data = record?.data ?? {};
  if (kind === 'project') return { orden: '0', ...data, ...(data.orden != null && { orden: String(data.orden) }) };
  return { ...data, start: toBoliviaInput(data.start), end: toBoliviaInput(data.end), luma: data.lumaId ?? data.url ?? '', mode: data.mode ?? 'embed' };
}

function publicUrl(raw, field, image = false) {
  if (!raw) return null;
  const relative = (image ? /^\/assets\/[A-Za-z0-9._/-]+$/ : /^\/[A-Za-z0-9._/-]+$/).test(raw);
  if (relative && !raw.includes('//') && !raw.split('/').some(part => part === '.' || part === '..')) return raw;
  const url = httpsUrl(raw);
  if (!url || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])?$/.test(url.hostname)
    || /[<>"'\u0000-\u001f\u007f]/.test(raw) || (image && raw.includes('#'))
    || /\/(?:\.|%2e){1,2}(?=\/|$)/i.test(raw.split(/[?#]/, 1)[0])) fieldError(field, 'Usa una URL HTTPS pública o una ruta pública válida.');
  return url.href;
}

function readFields(fields, values) {
  return Object.fromEntries(fields.map(({ name, label, max, required }) => {
    const value = String(values[name] ?? '').trim();
    if (required && !value) fieldError(name, `Completa el campo «${label}».`);
    if (max && value.length > max) fieldError(name, `Usa hasta ${max} caracteres.`);
    return [name, value || null];
  }));
}

function githubRepo(value) {
  const repo = value && /^https:\/\/github\.com\/([\w-]+)\/([\w.-]{1,100})\/?$/i.exec(value);
  if (!repo || !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(repo[1]) || ['.', '..'].includes(repo[2]) || /\.git$/i.test(repo[2])) {
    fieldError('repo', 'Usa la dirección de la página principal del repositorio en github.com.');
  }
  return `https://github.com/${repo[1]}/${repo[2]}`;
}

function eventContent({ luma, ...event }, online) {
  const destination = parseLuma(luma, 'link');
  event.start = fromBoliviaInput(event.start, 'start');
  event.end = fromBoliviaInput(event.end, 'end');
  if (event.end <= event.start) fieldError('end', 'El evento debe terminar después de que empiece.');
  return { ...event, online, ...destination, mode: destination.lumaId ? 'embed' : 'link' };
}

export function buildDraft(kind, values) {
  const data = readFields(kind === 'project' ? projectFields : eventFields, values);
  if (kind === 'project') {
    const repo = githubRepo(data.repo);
    if (!/^\d+$/.test(data.orden) || Number(data.orden) > 10000) fieldError('orden', 'Indica un número entero entre 0 y 10000.');
    return { ...data, repo, orden: Number(data.orden), imagen: publicUrl(data.imagen, 'imagen', true) };
  }
  const event = eventContent(data, values.online === true);
  if (!event.online && !event.location) fieldError('location', 'Indica el lugar del evento presencial.');
  return {
    ...event,
    description: values.description || `Detalles e inscripción: ${event.url}`,
    instructions: values.instructions ?? null,
    image: publicUrl(values.image, 'image', true),
    resourcesUrl: publicUrl(values.resourcesUrl, 'resourcesUrl'),
    showcaseUrl: publicUrl(values.showcaseUrl, 'showcaseUrl'),
  };
}

export function buildPreview(kind, values, clock) {
  if (kind === 'project') {
    const data = readFields(projectFields.filter(field => !['orden', 'imagen'].includes(field.name)), values);
    const imagen = values.imagen?.trim();
    return { data: { ...data, repo: githubRepo(data.repo), imagen: /^\/assets\/[\w/-]+\.(?:avif|jpe?g|png|webp|svg)$/i.test(imagen) ? imagen : null }, now: null };
  }
  const data = eventContent(readFields(eventFields, values), values.online === true);
  return {
    data: { ...data, instructions: values.instructions ?? null },
    now: { upcoming: Date.parse(data.start) - 3600000, active: Date.parse(data.start), past: Date.parse(data.end) + 1000 }[clock] ?? null,
    warning: !data.online && !data.location ? 'Falta el lugar del evento presencial.' : '',
  };
}

export function previewReady(event, iframeWindow, origin) {
  return Boolean(iframeWindow && origin !== 'null' && event.source === iframeWindow && event.origin === origin && event.data?.type === 'cumulo:preview-ready');
}
