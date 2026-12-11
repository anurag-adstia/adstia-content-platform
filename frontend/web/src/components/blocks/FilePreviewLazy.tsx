'use client';

import dynamic from 'next/dynamic';

/**
 * The File block's preview in its own chunk, so only pages with a File block load the viewer's
 * code. It is still rendered on the server: the header and the frame show before it loads.
 */
export const FilePreview = dynamic(() => import('./FilePreview').then((m) => m.FilePreview));
