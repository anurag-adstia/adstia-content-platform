import { COOKIE_ANONYMOUS_ID } from "@/constants";
import { LOCAL_STORAGE_QUIZ_KEY } from "@/constants";
import { getCookie } from "./getCookie";
import { getLeadIdTokenValue, getTrustedFromVariables } from "./windowUtils";

export const pushLocalDataToDataLayer = (
  eventName: string,
  extraData?: any
) => {
  const user_id = localStorage.getItem("user_id") || "";
  const session_id = sessionStorage.getItem("session_id") || "";
  const anonymous_id = getCookie(COOKIE_ANONYMOUS_ID) || "";
  const trustedFormValues = getTrustedFromVariables();
  const storedData = JSON.parse(
    localStorage.getItem(LOCAL_STORAGE_QUIZ_KEY) || "{}"
  );
  const leadId = getLeadIdTokenValue();

  let data = {};
  Object.entries(storedData).forEach((savedData) => {
    data = {
      ...data,
      [savedData[0]]: savedData[1],
    };
  });

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: eventName,
    data: {
      ...extraData,
      ...data,
      user_id,
      session_id,
      anonymous_id,
      leadId,
      ...trustedFormValues,
    },
  });
};
