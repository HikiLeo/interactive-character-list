import { useState } from 'react';

export function CatalogImage({ src }: { src?: string }) {
  const [failed, fail] = useState<string>();
  if (!src || src === failed) return null;
  return (
    <img
      className="catalog-image"
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => fail(src)}
    />
  );
}
