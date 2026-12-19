export function catalogImage(source: string | undefined) {
  if (!source) return undefined;
  const url = new URL(source, 'https://ru.daggerheart.su');
  if (
    url.origin === 'https://i.imgur.com' &&
    /^\/[A-Za-z0-9]+\.(?:jpeg|jpg|png|webp)$/.test(url.pathname)
  )
    return url.origin + url.pathname;
  if (
    !['https://ru.daggerheart.su', 'https://daggerheart.su'].includes(
      url.origin,
    ) ||
    !url.pathname.startsWith('/image/')
  )
    return undefined;
  return url.href;
}
