'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

const InitScript = () => {
  const pathname = usePathname();

  useEffect(() => {
    setTimeout(() => {
      if (typeof window !== 'undefined') {
        window.adstiaScripts?.saveFbPixelToQuizValues?.();

        window.adstiaScripts?.init?.();

        (async () => {
          await window.adstiaScripts?.fetchUserLocationAndDeviceInfo?.();
        })();
      }
    }, 100);
  }, [pathname]);

  return null;
};

export default InitScript;
