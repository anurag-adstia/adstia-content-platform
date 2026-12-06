import type { SiteSetting } from '@adstia/types';
import Script from 'next/script';

/** JSON in an inline script, safe from "</script>" in values. */
const inlineJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

/** Only ids made of safe characters reach inline scripts. */
const safeId = (value: string | null | undefined) =>
  value && /^[A-Za-z0-9_-]+$/.test(value) ? value : undefined;

/**
 * Tracking for one site, from its settings: the Adstia and Jitsu scripts (always), plus GTM,
 * Microsoft Clarity and Ahrefs when enabled (off on local hosts and in previews).
 */
export function TrackingHead({
  tracking,
  enabled,
}: {
  tracking: SiteSetting['tracking'] | null | undefined;
  enabled: boolean;
}) {
  const gtm = safeId(tracking?.gtmContainerId);
  const clarity = safeId(tracking?.clarityProjectId);
  const ahrefs = safeId(tracking?.ahrefsKey);
  const variables = {
    JITSU_EVENT_URL: tracking?.jitsuHost ?? '',
    GTM_ID: gtm ?? '',
    IP_ADDRESS_API_KEY: process.env.NEXT_PUBLIC_IP_ADDRESS_API_KEY ?? '',
  };

  return (
    <>
      <script
        id="ua-parser"
        src="https://cdn.jsdelivr.net/npm/ua-parser-js/dist/ua-parser.min.js"
        async
      />
      <script
        id="cf-variables"
        dangerouslySetInnerHTML={{ __html: `window.cf_variable = ${inlineJson(variables)};` }}
      />
      <script src="https://adstia-scripts.netlify.app/jitsu-script.js" async />
      <script src="https://adstia-scripts.netlify.app/adstia-scripts.js" async />

      {enabled && gtm && (
        <script
          id="gtm-script"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');
window.dataLayer=window.dataLayer||[];function gtag(){window.dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gtm}');`,
          }}
        />
      )}
      {enabled && clarity && (
        <script
          id="clarity-script"
          dangerouslySetInnerHTML={{
            __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarity}");`,
          }}
        />
      )}
      {enabled && ahrefs && (
        <Script
          src="https://analytics.ahrefs.com/analytics.js"
          data-key={ahrefs}
          strategy="afterInteractive"
        />
      )}
    </>
  );
}

/** GTM's no-script fallback, first thing in <body>. */
export function TrackingBody({
  tracking,
  enabled,
}: {
  tracking: SiteSetting['tracking'] | null | undefined;
  enabled: boolean;
}) {
  const gtm = safeId(tracking?.gtmContainerId);
  if (!enabled || !gtm) return null;
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${gtm}`}
        height="0"
        width="0"
        style={{ display: 'none', visibility: 'hidden' }}
      />
    </noscript>
  );
}
