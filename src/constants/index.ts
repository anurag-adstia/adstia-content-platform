export const SESSION_STORAGE_SESSION_ID_KEY = "session_id";
export const LOCAL_STORAGE_USER_ID_KEY = "user_id";
export const LOCAL_STORAGE_QUIZ_KEY = "quizValues";
export const QUIZ_MODULE_SUBMISSION_URL =
    "https://server.adstiacms.com/v2/api/save-quiz-module-submission";
export const COOKIE_ANONYMOUS_ID = "__eventn_id";
export const COOKIE_FBP = '_fbp';
export const COOKIE_FBC = '_fbc';
export const ZIPCODE_API_URL = "https://server.adstiacms.com/api/zipcode/us";


export const JITSU_EVENT = {
    PAGE_VIEW: "page_view",
    QUIZ_DATA: "quiz_data",
    LEAD_SUBMIT: "lead_submit",
};

export const TRUSTED_FORM_KEYS = {
    xxTrustedFormCertUrl: "trustedFormCertUrl",
    xxTrustedFormToken: "trustedFormToken",
    xxTrustedFormPingUrl: "trustedFormPingUrl",
};

export const CARRIERS: {
    name: string;
    vertical: string;
    page_slug: string;
    logo_url: string;
}[] = [
        {
            name: "Pumpkin",
            vertical: "pet",
            page_slug: "pumpkin",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/pumpkin.svg"
        },
        {
            name: "Farmers Insurance",
            vertical: "auto",
            page_slug: "/car-insurance/companies/farmers-insurance",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Farmers%20Insurance.svg"
        },
        {
            name: "Liberty Mutual",
            vertical: "auto",
            page_slug: "/car-insurance/companies/liberty-mutual",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/liberty%20mutuals.svg"
        },
        {
            name: "Ethos",
            vertical: "life",
            page_slug: "ethos",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Ethos.svg"
        },
        {
            name: "Progressive",
            vertical: "auto",
            page_slug: "/car-insurance/companies/progressive",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Progressive.svg"
        },
        {
            name: "Spot",
            vertical: "pet",
            page_slug: "spot",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Spot.svg"
        },
        {
            name: "Trupanion",
            vertical: "pet",
            page_slug: "trupanion",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Trupanion.svg"
        },
        {
            name: "USAA",
            vertical: "auto",
            page_slug: "/car-insurance/companies/usaa",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/USAA.svg"
        },
        {
            name: "Bestow",
            vertical: "life",
            page_slug: "bestow",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Bestow.svg"
        },
        {
            name: "Haven Life",
            vertical: "life",
            page_slug: "haven",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Haven%20Life.svg"
        },
        {
            name: "State Farm",
            vertical: "auto",
            page_slug: "/car-insurance/companies/state-farm",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/State%20Farm%20Life.svg"
        },
        {
            name: "American Family Insurance",
            vertical: "auto",
            page_slug: "/car-insurance/companies/american-family-insurance",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/American%20Family%20Insurance.svg"
        },
        {
            name: "Openly",
            vertical: "home",
            page_slug: "openly",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Openly.svg"
        },
        {
            name: "Kin",
            vertical: "home",
            page_slug: "kin",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Kin.svg"
        },
        {
            name: "Hippo",
            vertical: "home",
            page_slug: "hippo",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Hippo%20Insurance.svg"
        },
        {
            name: "Nationwide",
            vertical: "auto",
            page_slug: "/car-insurance/companies/nationwide",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Nationwide.svg"
        },
        {
            name: "Travelers",
            vertical: "auto",
            page_slug: "/car-insurance/companies/travelers",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Travelers.svg"
        },
        {
            name: "Geico",
            vertical: "auto",
            page_slug: "/car-insurance/companies/geico",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/GEICO.svg"
        },
        {
            name: "Ladder",
            vertical: "life",
            page_slug: "ladder",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Ladder%20Insurance.svg"
        },
        {
            name: "Allstate",
            vertical: "auto",
            page_slug: "/car-insurance/companies/allstate",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Allstate.svg"
        },
        {
            name: "Lemonade",
            vertical: "home",
            page_slug: "lemonade",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Lomonade.svg"
        },
        {
            name: "Healthy Paws",
            vertical: "pet",
            page_slug: "healthy-paws",
            logo_url: "https://pub-1fde99e94af94cca9d793c30c0f09aa0.r2.dev/affordableplans-net/logo/Healthy%20Paws.svg"
        },
    ];