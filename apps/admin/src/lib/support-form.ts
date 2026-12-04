import 'server-only';

/** Rebuilds a multipart body for the API: the named text fields plus any chosen files. */
export function supportBody(formData: FormData, fields: string[]): FormData {
  const body = new FormData();
  for (const key of fields) {
    const value = formData.get(key);
    if (typeof value === 'string' && value !== '') body.append(key, value);
  }
  for (const file of formData.getAll('files')) {
    // An empty file input still posts one nameless, empty file.
    if (file instanceof File && file.size > 0 && file.name) body.append('files', file, file.name);
  }
  return body;
}
