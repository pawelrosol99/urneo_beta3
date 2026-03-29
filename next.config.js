// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  turbopack: {},
  webpack: (config) => {
    config.context = __dirname;
    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'xqpbqqgerbyrxaffcgac.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'wnklbbvapcfeyvflktcm.supabase.co',
      },
    ],
  },
};

module.exports = nextConfig;
