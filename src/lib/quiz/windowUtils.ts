import { TRUSTED_FORM_KEYS } from "@/constants";

export const getDomainName = () => {
  const location = window.location;

  return location.host;
};

export const getCurrentSlug = () => {
  const location = window.location;

  return location.pathname;
};

export const getCurrentUrl = () => {
  const location = window.location;

  return location.href;
};

export const getScreenResolution = () => {
  return `${window.screen.width}x${window.screen.height}`;
};

export const getConnectionType = () => {
  const nav = navigator as any;
  const connection =
    nav.connection || nav.mozConnection || nav.webkitConnection;
  return connection ? connection.effectiveType || "unknown" : "unknown";
};

export const getLeadIdTokenValue = () => {
  if (typeof window === "undefined") return null;

  const storedLeadId = localStorage.getItem("leadId");

  if (storedLeadId) {
    return storedLeadId;
  }

  const leadIdElement: any = document.getElementById("leadid_token");

  if (leadIdElement && leadIdElement?.value) {
    localStorage.setItem("leadId", leadIdElement?.value);
  }

  return leadIdElement ? leadIdElement?.value : "";
};

export const getTrustedFromVariables = () => {
  if (typeof window === "undefined") return null;

  const trustedFormCertUrl = localStorage.getItem("xxTrustedFormCertUrl");
  const trustedFormToken = localStorage.getItem("xxTrustedFormToken");
  const trustedFormPingUrl = localStorage.getItem("xxTrustedFormPingUrl");

  if (trustedFormCertUrl && trustedFormToken && trustedFormPingUrl) {
    return {
      [TRUSTED_FORM_KEYS.xxTrustedFormCertUrl]: trustedFormCertUrl,
      [TRUSTED_FORM_KEYS.xxTrustedFormToken]: trustedFormToken,
      [TRUSTED_FORM_KEYS.xxTrustedFormPingUrl]: trustedFormPingUrl,
    };
  }

  const xxTrustedFormCertUrlElm: any = document.getElementsByName(
    "xxTrustedFormCertUrl"
  );
  const xxTrustedFormTokenElm: any =
    document.getElementsByName("xxTrustedFormToken");
  const xxTrustedFormPingUrlElm: any = document.getElementsByName(
    "xxTrustedFormPingUrl"
  );

  if (
    xxTrustedFormCertUrlElm &&
    xxTrustedFormTokenElm &&
    xxTrustedFormPingUrlElm &&
    xxTrustedFormCertUrlElm[0]?.value &&
    xxTrustedFormTokenElm[0]?.value &&
    xxTrustedFormPingUrlElm[0]?.value
  ) {
    localStorage.setItem(
      "xxTrustedFormCertUrl",
      xxTrustedFormCertUrlElm[0]?.value
    );
    localStorage.setItem("xxTrustedFormToken", xxTrustedFormTokenElm[0]?.value);
    localStorage.setItem(
      "xxTrustedFormPingUrl",
      xxTrustedFormPingUrlElm[0]?.value
    );
  }

  const trustedFormValues = {
    [TRUSTED_FORM_KEYS.xxTrustedFormCertUrl]:
      xxTrustedFormCertUrlElm[0]?.value || "",
    [TRUSTED_FORM_KEYS.xxTrustedFormToken]:
      xxTrustedFormTokenElm[0]?.value || "",
    [TRUSTED_FORM_KEYS.xxTrustedFormPingUrl]:
      xxTrustedFormPingUrlElm[0]?.value || "",
  };

  return trustedFormValues;
};
