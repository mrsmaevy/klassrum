// Släpper bara igenom vanliga webblänkar, så att en mall aldrig kan köra kod.
export const webUrl = (text) => {
  const t = (text || '').trim();
  if (!t || /\s/.test(t)) return null;
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(t) ? t : `https://${t}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null;
  } catch {
    return null;
  }
};

export const youTubeId = (url) =>
  url?.match(/(?:youtu\.be\/|\/(?:v|embed|shorts|live)\/|[?&]v=)([\w-]{11})(?![\w-])/)?.[1] ?? null;

// Tar emot en länk eller en <iframe>-kod och ger adressen som går att bädda in.
export const embedUrl = (text) => {
  const src = (text || '').match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i)?.[1]?.replaceAll('&amp;', '&');
  const href = webUrl(src || text);
  if (!href) return null;
  const u = new URL(href);
  u.protocol = 'https:';
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(u.hostname)) {
    const id = youTubeId(href);
    return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
  }
  if (u.hostname === 'docs.google.com') {
    if (u.pathname.startsWith('/presentation/')) u.pathname = u.pathname.replace(/\/edit$/, '/embed');
    else u.pathname = u.pathname.replace(/\/edit$/, '/preview');
  }
  if (u.hostname === 'drive.google.com') u.pathname = u.pathname.replace(/\/view$/, '/preview');
  return u.href;
};
