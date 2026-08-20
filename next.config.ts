import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Posts are complete HTML documents served from a Route Handler, so there is
  // nothing for the image optimizer to do — images live in /media as plain files.
  images: { unoptimized: true },
  poweredByHeader: false,
  // Don't scatter generated agent-instruction files through the repo.
  agentRules: false,

  // Posts and tag pages are prerendered at build time, so the production
  // server never reads content/ — only the dev-only Studio does. Without this,
  // the dynamic fs access in lib/store traces the whole project into the
  // server bundle.
  outputFileTracingExcludes: {
    '*': ['./content/**', './public/**', './.next/cache/**'],
  },
};

export default nextConfig;
