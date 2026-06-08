/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@routepulse/shared'],
  experimental: {
    typedRoutes: true,
  },
};

export default nextConfig;
