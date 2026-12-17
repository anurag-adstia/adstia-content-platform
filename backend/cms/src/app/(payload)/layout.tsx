/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import config from '@payload-config';
import '@payloadcms/next/css';
import type { ServerFunctionClient } from 'payload';
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts';
import React from 'react';

import { inter } from '@/fonts';
import { importMap } from './admin/importMap.js';
// Design tokens first: custom.scss (Payload's screens) and studio.css (the studio) both read them.
import '@/styles/tokens.css';
import './custom.scss';

type Args = {
  children: React.ReactNode;
};

const serverFunction: ServerFunctionClient = async function (args) {
  'use server';
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  });
};

const Layout = ({ children }: Args) => (
  <RootLayout
    config={config}
    importMap={importMap}
    serverFunction={serverFunction}
    // The studio's typeface on every admin screen (src/fonts.ts, custom.scss).
    htmlProps={{ className: inter.variable }}
  >
    {children}
  </RootLayout>
);

export default Layout;
