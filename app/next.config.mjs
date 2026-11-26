/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone", // imagen Docker liviana; Vercel lo ignora sin problema
  serverExternalPackages: ["unpdf"],
  // /presentacion abre las láminas publicadas (public/presentacion/index.html)
  async rewrites() {
    return [{ source: "/presentacion", destination: "/presentacion/index.html" }];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
export default nextConfig;
