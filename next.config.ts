import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The whole site is static: `next build` leaves plain files in ./out
  output: 'export',
  reactStrictMode: true,
};

export default nextConfig;
