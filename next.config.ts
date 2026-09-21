import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Les images passent en direct vers Supabase Storage (cf.
    // components/admin/image-uploader.tsx) ; cette marge ne sert qu'aux
    // formulaires texte volumineux (longues descriptions produit).
    serverActions: { bodySizeLimit: "2mb" },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
    ],
    formats: ["image/avif", "image/webp"],
    // Nécessaire pour servir les visuels de remplacement SVG de /public/placeholders.
    // Le CSP ci-dessous neutralise tout script embarqué dans un SVG.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
