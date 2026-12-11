const url = process.env.AMPLIFY_BACKEND_URL;
const api = url ? new URL(url).origin : '';

function policy(admin) {
  return [
    "default-src 'self'",
    // Next statically emits inline bootstrap scripts for its own pages only.
    admin ? "script-src 'self' 'unsafe-inline'" : "script-src 'self' https://embed.lu.ma",
    `connect-src 'self' ${api}`.trimEnd(),
    admin ? "frame-src 'self'" : 'frame-src https://luma.com https://lu.ma https://embed.lu.ma',
    admin ? "frame-ancestors 'none'" : "frame-ancestors 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https:",
    "base-uri 'none'", "object-src 'none'", "form-action 'self'"
  ].join('; ');
}

export default {
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_AMPLIFY_BACKEND_URL: url || '',
    NEXT_PUBLIC_AMPLIFY_BACKEND_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || ''
  },
  async headers() {
    return [
      { source: '/:path*', headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' }
      ] },
      ...['/', '/index.html'].map(source => ({ source, headers: [{ key: 'Content-Security-Policy', value: policy(false) }] })),
      ...['/admin/:path*', '/admin.html', '/admin.rsc.html'].map(source => ({ source, headers: [
        { key: 'Content-Security-Policy', value: policy(true) },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'Cache-Control', value: 'private, no-store' }
      ] }))
    ];
  }
};
