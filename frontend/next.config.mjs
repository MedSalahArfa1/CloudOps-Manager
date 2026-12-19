// Le navigateur appelle /api/... sur le même domaine que le front,
// et Next.js redirige (proxy) ces requêtes vers le backend NestJS.
// => pas de CORS et pas d'IP à configurer côté navigateur.
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone', // image Docker légère
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;
