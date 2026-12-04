import "server-only";

import config from "@payload-config";
import { getPayload } from "payload";

/** The Payload Local API (in-process, no HTTP). Cached by Payload after the first call. */
export const getPayloadClient = () => getPayload({ config });
