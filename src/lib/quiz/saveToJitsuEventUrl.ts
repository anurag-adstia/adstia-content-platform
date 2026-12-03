import {
  COOKIE_ANONYMOUS_ID,
  JITSU_EVENT,
  LOCAL_STORAGE_QUIZ_KEY,
  SESSION_STORAGE_SESSION_ID_KEY
} from "@/constants";
import { getCookie } from "./getCookie";
import {
  getConnectionType,
  getCurrentSlug,
  getCurrentUrl,
  getDomainName,
  getLeadIdTokenValue,
  getScreenResolution,
  getTrustedFromVariables,
} from "./windowUtils";

export async function sendDataToJitsuEvent(data: any) {
  if (typeof window === "undefined") return null;

  const EVENT_DATA = JSON.parse(data);
  let nodeName = EVENT_DATA.questionKey;
  nodeName = nodeName?.split("_")?.slice(1)?.join("_") || nodeName;

  let answerValue = EVENT_DATA.answer;

  let user_id = localStorage.getItem("user_id");
  if (!user_id) {
    user_id = `user_id_${crypto.randomUUID()}`;
    localStorage.setItem("user_id", user_id);
  }

  try {
    const sessionId = sessionStorage.getItem("session_id") || "";

    window?.jitsu?.track(JITSU_EVENT.QUIZ_DATA, {
      user_id,
      session_id: sessionId,
      question_key: EVENT_DATA.questionKey,
      answer_value: answerValue,
      question_type: EVENT_DATA.questionType,
      current_step: EVENT_DATA.currentStep,
      previous_step: EVENT_DATA.previousStep,
      next_step: EVENT_DATA.nextStep,
    });
  } catch (err) {
    console.error("Failed to send data to Jitsu:", err);
  }
}

export const sendJitsuEvent = (jitsuEventData: any) => {
  if (typeof window === "undefined") return null;

  const domainName = getDomainName();
  const slug = getCurrentSlug();
  const previousStep =
    jitsuEventData?.length > 0 && jitsuEventData[0].previousStep
      ? jitsuEventData[0].previousStep
      : "-";

  if (jitsuEventData?.length > 0) {
    jitsuEventData.forEach((eventData: any) => {
      const { nodeName, ...data } = eventData;

      sendDataToJitsuEvent(
        JSON.stringify({
          ...data,
          domain: domainName,
          slug,
          previousStep,
        })
      );
    });
  }
};

export const sendJitsuLeadSubmitEvent = async () => {
  if (typeof window === "undefined") return null;

  const data = JSON.parse(localStorage.getItem(LOCAL_STORAGE_QUIZ_KEY) || "{}");

  const domainName = getDomainName();
  const domainSlug = getCurrentSlug();
  const finalUrl = getCurrentUrl();
  const screenResolution = getScreenResolution();
  const connectionType = getConnectionType();
  const leadId = getLeadIdTokenValue();
  const trustedFormValues = getTrustedFromVariables();

  let jsonData = {
    ...data,
    ...trustedFormValues,
    domainName,
    domainSlug,
    finalUrl,
    screenResolution,
    connectionType,
    leadId,
    userId: localStorage.getItem("user_id") || "",
    session_id: sessionStorage.getItem(SESSION_STORAGE_SESSION_ID_KEY),
  };

  if (data.phoneNumber) {
    let phoneNumber = data.phoneNumber?.replace(/\D/g, "")?.slice(-10);
    jsonData = {
      ...jsonData,
      phoneNumber,
    };
  }

  window?.jitsu?.track(JITSU_EVENT.LEAD_SUBMIT, {
    userId: localStorage.getItem("user_id") || "",
    session_id: sessionStorage.getItem("session_id") || "",
    ...jsonData,
  });

  try {
    const { session_id: sessionId, ...data } = jsonData;
    await fetch("https://server.adstiacms.com/api/save-lead-submit-data", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        anonymousId: getCookie(COOKIE_ANONYMOUS_ID) || "",
        sessionId,
        ...data,
      }),
    });
  } catch (e) {
    console.error("Failed to save leads data");
  }
};
