export default {
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    const policy =
      "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'" +
      (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "");
    return [
      {
        source: "/:path*",
        headers: Object.entries({
          "Content-Security-Policy": policy,
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
          "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
          "X-Frame-Options": "DENY",
        }).map(([key, value]) => ({ key, value })),
      },
      {
        source: "/admin/preview",
        headers: [
          {
            key: "Content-Security-Policy",
            value: policy.replace(
              "frame-ancestors 'none'",
              "frame-ancestors 'self'",
            ),
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};
