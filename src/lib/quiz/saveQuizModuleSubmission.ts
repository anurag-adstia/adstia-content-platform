import {
  COOKIE_ANONYMOUS_ID,
  COOKIE_FBC,
  COOKIE_FBP,
  LOCAL_STORAGE_QUIZ_KEY,
  QUIZ_MODULE_SUBMISSION_URL,
  SESSION_STORAGE_SESSION_ID_KEY,
} from "@/constants";
import {
  getConnectionType,
  getCurrentSlug,
  getCurrentUrl,
  getDomainName,
  getLeadIdTokenValue,
  getScreenResolution,
  getTrustedFromVariables,
} from "@/lib/quiz/windowUtils";
import { getCookie } from "./getCookie";

export async function saveQuizModuleSubmission() {
  const pabblyUrl = process.env.NEXT_PUBLIC_PABBLY_WEBHOOK_URL || "";
  if (typeof window === "undefined") return null;

  try {
    const { phoneNumber, ...storedData } = JSON.parse(
      localStorage.getItem(LOCAL_STORAGE_QUIZ_KEY) || "{}"
    );

    const searchParams = new URLSearchParams(window.location.search);

    const domainName = getDomainName();
    const domainSlug = getCurrentSlug();
    const finalUrl = getCurrentUrl();
    const screenResolution = getScreenResolution();
    const connectionType = getConnectionType();
    const leadId = getLeadIdTokenValue();
    const trustedFormValues = getTrustedFromVariables();
    const sessionId = sessionStorage.getItem(SESSION_STORAGE_SESSION_ID_KEY);
    const anonymousId = getCookie(COOKIE_ANONYMOUS_ID);
    const fbp = getCookie(COOKIE_FBP);
    const fbc = getCookie(COOKIE_FBC);

    let dataJSON = {
      ...Object.fromEntries(searchParams.entries()),
      ...storedData,
      ...trustedFormValues,
      phoneNumber: phoneNumber?.replace(/\D/g, "")?.slice(-10),
      domainName,
      domainSlug,
      finalUrl,
      screenResolution,
      connectionType,
      leadId,
      sessionId,
      anonymousId,
      _fbp: fbp || '',
      _fbc: fbc || ''
    };

    const response = await fetch(QUIZ_MODULE_SUBMISSION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pabblyUrl: pabblyUrl,
        userId: localStorage.getItem("user_id") || "",
        data: dataJSON,
      }),
    });

    return await response.json();
  } catch (e) {
    console.error("Error while Submitting formData", e);
  }
}
