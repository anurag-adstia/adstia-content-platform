export {};

/** Globals set by the tracking scripts the layout loads. */
declare global {
  interface Window {
    cf_variable?: {
      JITSU_EVENT_URL?: string;
      GTM_ID?: string;
      IP_ADDRESS_API_KEY?: string;
    };
    jitsu?: {
      track: (event: string, props?: Record<string, unknown>) => void;
      identify: (userId: string, props?: Record<string, unknown>) => void;
    };
    dataLayer?: Array<Record<string, unknown>>;
    adstiaScripts?: {
      init?: () => void;
      saveFbPixelToQuizValues?: () => void;
      fetchUserLocationAndDeviceInfo?: () => Promise<unknown>;
    };
    clarity?: (...args: unknown[]) => void;
  }
}
