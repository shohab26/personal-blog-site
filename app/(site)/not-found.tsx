import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="prose wrap">
      <div className="eyebrow">404</div>
      <h1>That page isn&apos;t here.</h1>
      <p>
        The link may be old, or the post may have been renamed.{' '}
        <Link href="/">Back to the writing</Link>.
      </p>
    </section>
  );
}
