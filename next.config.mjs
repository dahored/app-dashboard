// Dominio de los enlaces cortos. En ese dominio no se ve la app: cada ruta es un enlace.
const shortHost = (() => {
  try {
    return new URL(process.env.SHORT_BASE_URL || 'https://go.myappcube.com').host;
  } catch {
    return 'go.myappcube.com';
  }
})();

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  // Direcciones antiguas (de antes de pasar las rutas a ingles) siguen funcionando.
  async redirects() {
    const notShort = [{ type: 'host', value: shortHost }];
    return [
      { source: '/s/:id', missing: notShort, destination: '/spaces/:id', permanent: false },
      { source: '/enlaces', missing: notShort, destination: '/links', permanent: false },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        // En este orden: las reglas se aplican una tras otra y la raiz no debe volver a pasar por /:code.
        { source: '/:code', has: [{ type: 'host', value: shortHost }], destination: '/r/:code' },
        { source: '/', has: [{ type: 'host', value: shortHost }], destination: '/r' },
      ],
    };
  },
};
export default nextConfig;
