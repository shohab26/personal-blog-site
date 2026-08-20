import { notFound } from 'next/navigation';

import './studio.css';

/**
 * The Studio writes to the filesystem, so it only makes sense on your machine.
 * In a production build the whole section is a 404 — nothing to secure.
 */
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === 'production') notFound();
  return <div className="studio">{children}</div>;
}
