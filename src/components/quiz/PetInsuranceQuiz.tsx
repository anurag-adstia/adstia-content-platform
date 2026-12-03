"use client";

import type React from "react";

import { LOCAL_STORAGE_QUIZ_KEY } from "@/constants";
import { Find, Target, UserAvatar } from "@/icons";
import { formatPhoneNumber } from "@/lib/quiz/formatPhoneNumber";
import { pushLocalDataToDataLayer } from "@/lib/quiz/gtmUtils";
import { mergeUrlWithParams } from "@/lib/quiz/mergeUrlWithParams";
import { saveLocationWithZipcode } from "@/lib/quiz/saveLocationWithZipcode";
import { saveQuizModuleSubmission } from "@/lib/quiz/saveQuizModuleSubmission";
import {
  sendJitsuEvent,
  sendJitsuLeadSubmitEvent,
} from "@/lib/quiz/saveToJitsuEventUrl";
import { getLeadIdTokenValue, getTrustedFromVariables } from "@/lib/quiz/windowUtils";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Modal from "react-modal";
import { z } from "zod";
import OutlinedInput from "../ui/OutlinedInput";

// ─── Zod Schema ──────────────────────────────────────────────────────────────

const quizSchema = z.object({
  petType: z.string().min(1, "Please select your pet type"),
  petBreed: z.string().min(1, "Please enter your pet's breed"),
  petAge: z.string().min(1, "Please select your pet's age"),
  petPreExisting: z.string().min(1, "Please answer this question"),
  zipcode: z.string().regex(/^\d{5}$/, "Please enter a valid 5-digit ZIP code"),
  fname: z.string().min(2, "First name must be at least 2 characters"),
  lname: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  phoneNumber: z.string().regex(/^\d{10}$/, "Enter a valid 10-digit number"),
});

// ─── Types ───────────────────────────────────────────────────────────────────

interface FormData {
  petType: string;
  petBreed: string;
  petAge: string;
  petPreExisting: string;
  zipcode: string;
  fname: string;
  lname: string;
  email: string;
  phoneNumber: string;
}

interface ChipRadioProps {
  name: string;
  value: string;
  selected: boolean;
  onChange: (value: string) => void;
  children: React.ReactNode;
}

interface JitsuEventData {
  questionKey: string;
  answer: string | boolean;
  currentStep?: string;
  questionType: string;
  previousStep?: string;
  nextStep?: string;
}

// ─── Steps config ─────────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, title: "Pet Type", progress: 17 },
  { id: 2, title: "Pet Breed", progress: 33 },
  { id: 3, title: "Pet Age", progress: 50 },
  { id: 4, title: "Health Conditions", progress: 67 },
  { id: 5, title: "ZIP Code", progress: 83 },
  { id: 6, title: "Contact Details", progress: 100 },
];

Modal.setAppElement("#root");

// ─── Component ───────────────────────────────────────────────────────────────

export function PetInsuranceQuiz() {
  getTrustedFromVariables();
  getLeadIdTokenValue();

  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [jitsuEventData, setJitsuEventData] = useState<JitsuEventData[]>([]);
  const [modalIsOpen, setIsOpen] = useState(false);
  const autoAdvanceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const triggerAutoNext = () => {
    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
    }
    autoAdvanceTimeoutRef.current = setTimeout(() => {
      const nextBtn = document.getElementById("next-btn");
      if (nextBtn) nextBtn.click();
      autoAdvanceTimeoutRef.current = null;
    }, 350);
  };

  const congratsUrl = "/congrats";

  const [formData, setFormData] = useState<FormData>({
    petType: "",
    petBreed: "",
    petAge: "",
    petPreExisting: "",
    zipcode: "",
    fname: "",
    lname: "",
    email: "",
    phoneNumber: "",
  });

  // ── Scroll helper ──────────────────────────────────────────────────────────
  function scrollToTop() {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  // ── Restore from localStorage ──────────────────────────────────────────────
  useEffect(() => {
    if (typeof window !== "undefined") {
      document.body.setAttribute("aria-hidden", "false");

      const quizValues = JSON.parse(
        localStorage.getItem(LOCAL_STORAGE_QUIZ_KEY) || "{}"
      );

      if (quizValues && typeof formData === "object") {
        const newFormData = Object.entries(formData).reduce((acc, [key]) => {
          return { ...acc, [key]: quizValues[key] || "" };
        }, {} as FormData);

        setFormData(newFormData);
      }
    }
  }, []);

  // ── Back-button handling ───────────────────────────────────────────────────
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (e.state && typeof e.state.step === "number") {
        setCurrentStep(e.state.step);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (!window.history.state || window.history.state.step !== currentStep) {
      window.history.pushState({ step: currentStep }, "", window.location.href);
    }
  }, [currentStep]);

  // ── Jitsu event builder ────────────────────────────────────────────────────
  const handleJitsuData = (): JitsuEventData[] => {
    let newData: JitsuEventData[] = [];

    if (currentStep === 1) {
      newData = [{ questionKey: "petType", questionType: "options", answer: formData.petType }];
    } else if (currentStep === 2) {
      newData = [{ questionKey: "petBreed", questionType: "input", answer: formData.petBreed ? true : false }];
    } else if (currentStep === 3) {
      newData = [{ questionKey: "petAge", questionType: "options", answer: formData.petAge }];
    } else if (currentStep === 4) {
      newData = [{ questionKey: "petPreExisting", questionType: "options", answer: formData.petPreExisting }];
    } else if (currentStep === 5) {
      newData = [{ questionKey: "zipCode", questionType: "input", answer: formData.zipcode ? true : false }];
    } else {
      newData = [
        { questionKey: "fname", questionType: "input", answer: formData.fname ? true : false },
        { questionKey: "lname", questionType: "input", answer: formData.lname ? true : false },
        { questionKey: "email", questionType: "email", answer: formData.email ? true : false },
        { questionKey: "phoneNumber", questionType: "phone", answer: formData.phoneNumber ? true : false },
      ];
    }

    const getNextStep = (step: number) => step === 6 ? "-" : `${step + 1}`;
    const getPrevStep = (step: number) => step === 1 ? "-" : `${step - 1}`;

    const withMeta = newData.map((d) => ({
      ...d,
      currentStep: `${currentStep}`,
      previousStep: getPrevStep(currentStep),
      nextStep: getNextStep(currentStep),
    }));

    setJitsuEventData(withMeta);
    return withMeta;
  };

  // ── Update form + localStorage ─────────────────────────────────────────────
  const updateFormData = (field: keyof FormData, value: string) => {
    const stored = JSON.parse(localStorage.getItem(LOCAL_STORAGE_QUIZ_KEY) || "{}");
    let newStored = { ...stored };

    if (field === "zipcode" && value.length === 5) {
      newStored = { ...newStored, [field]: value };
      saveLocationWithZipcode(value);
    } else if (field === "phoneNumber" && value && value.length === 10) {
      newStored = { ...newStored, [field]: value };
    } else if (field !== "phoneNumber") {
      newStored = { ...newStored, [field]: value };
    }

    localStorage.setItem(LOCAL_STORAGE_QUIZ_KEY, JSON.stringify(newStored));
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  // ── Validation ─────────────────────────────────────────────────────────────
  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};
    let schema: z.ZodTypeAny | undefined;

    switch (step) {
      case 1: schema = quizSchema.pick({ petType: true }); break;
      case 2: schema = quizSchema.pick({ petBreed: true }); break;
      case 3: schema = quizSchema.pick({ petAge: true }); break;
      case 4: schema = quizSchema.pick({ petPreExisting: true }); break;
      case 5: schema = quizSchema.pick({ zipcode: true }); break;
      case 6: schema = quizSchema.pick({ fname: true, lname: true, email: true, phoneNumber: true }); break;
      default: return true;
    }

    if (schema) {
      const result = schema.safeParse(formData);
      if (!result.success) {
        result.error.issues.forEach((issue) => {
          newErrors[issue.path[0] as string] = issue.message;
        });
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ── Navigation ─────────────────────────────────────────────────────────────
  const handleNext = (e?: React.MouseEvent | React.FormEvent) => {
    e?.preventDefault();
    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
    if (validateStep(currentStep)) {
      scrollToTop();
      const newJitsuData = handleJitsuData();
      sendJitsuEvent(newJitsuData);
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e?.preventDefault();
    if (validateStep(6)) {
      openModal();
      const newJitsuData = handleJitsuData();
      sendJitsuEvent(newJitsuData);
      saveQuizModuleSubmission();
      await sendJitsuLeadSubmitEvent();
      pushLocalDataToDataLayer("Lead");

      const redirectUrl = mergeUrlWithParams(congratsUrl, searchParams) || congratsUrl;

      sendJitsuEvent([
        {
          questionKey: "PET_INSURANCE_QUALIFIED",
          answer: congratsUrl,
          currentStep: `${currentStep + 1}`,
          previousStep: `${currentStep}`,
          questionType: "redirect",
          nextStep: "-",
        },
      ]);

      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 4200);
    }
  };

  function openModal() { setIsOpen(true); }
  function closeModal() { setIsOpen(false); }

  // ── Name / phone helpers ───────────────────────────────────────────────────
  const handleNameInput = (value: string, field: "fname" | "lname") => {
    updateFormData(field, value.replace(/[^a-zA-Z\s\-']/g, ""));
  };

  const handlePhoneInput = (value: string) => {
    const filtered = value.replace(/\D/g, "").slice(1);
    if (filtered.length <= 10) updateFormData("phoneNumber", filtered);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Sub-components
  // ─────────────────────────────────────────────────────────────────────────

  function ChipRadio({ name, value, selected, onChange, children }: ChipRadioProps) {
    return (
      <label className="block w-full">
        <input
          type="radio"
          name={name}
          value={value}
          checked={selected}
          onClick={() => onChange(value)}
          className="hidden"
        />
        <span
          className={`w-full py-4 px-6 md:p-6 rounded-2xl border-2 font-semibold transition-all cursor-pointer inline-block text-lg text-[#100F0F] leading-[1.2] ${selected
            ? "border-[#077dff] bg-white ring-1 ring-[#077dff]"
            : "border-gray-100 bg-white hover:border-[#077dff]/30"
            }`}
        >
          {children}
        </span>
      </label>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Render helpers
  // ─────────────────────────────────────────────────────────────────────────

  const currentStepData = STEPS.find((s) => s.id === currentStep);

  const labelCls =
    "block text-[28px] md:text-3xl lg:text-[44px] leading-[1.2] font-bold text-[#1C1C1C] mb-5 md:mb-8 text-center";

  // Personalise the final step heading with breed if available
  const petLabel = formData.petBreed || "your pet";

  // ─────────────────────────────────────────────────────────────────────────
  // JSX
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="quiz-container min-h-screen bg-[#F8F8F8]">
      {/* TrustedForm */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
          (function() {
            var tf = document.createElement('script');
            tf.type = 'text/javascript';
            tf.async = true;
            tf.src = ("https:" == document.location.protocol ? 'https' : 'http') +
              '://api.trustedform.com/trustedform.js?field=xxTrustedFormCertUrl&invert_field_sensitivity=true&use_tagged_consent=true&l=' +
              new Date().getTime() + Math.random();
            var s = document.getElementsByTagName('script')[0]; s.parentNode.insertBefore(tf, s);
          })();
        `,
        }}
      />

      {/* Progress Bar */}
      <div className="max-w-xl mx-auto px-6 pt-10 pb-4">
        <div className="text-center mb-6">
          <p className="text-[#077dff] font-bold text-lg mb-4">
            {currentStepData?.progress}% Completed
          </p>
          <div className="w-full bg-[#dbeafe] rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-[#077dff] h-full transition-all duration-500 rounded-full"
              style={{ width: `${currentStepData?.progress}%` }}
            />
          </div>
        </div>
      </div>

      <form
        className="max-w-xl mx-auto px-6 pb-20"
        onSubmit={handleSubmit}
        data-tf-element-role="offer"
      >
        <div className="space-y-8">

          {/* ── Step 1: Pet Type ── */}
          {currentStep === 1 && (
            <div className="space-y-8" data-event="step_view" data-step="1">
              <div>
                <label className={labelCls}>
                  Tell us about your furry friend! Are they a:
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { label: "Dog", value: "dog" },
                    { label: "Cat", value: "cat" },
                  ].map((opt) => (
                    <ChipRadio
                      key={opt.value}
                      name="petType"
                      value={opt.value}
                      selected={formData.petType === opt.value}
                      onChange={(v) => {
                        updateFormData("petType", v);
                        triggerAutoNext();
                      }}
                    >
                      {opt.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.petType && (
                  <p className="text-red-500 text-sm mt-3">{errors.petType}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 2: Pet Breed ── */}
          {currentStep === 2 && (
            <div className="space-y-8" data-event="step_view" data-step="2">
              <div>
                <label className={labelCls}>
                  What breed is your {formData.petType || "pet"}?
                </label>
                <p className="text-center text-gray-500 font-medium text-base -mt-4 mb-6">
                  Some breeds have higher health risks — this helps us find the right plan.
                </p>
                <OutlinedInput
                  id="petBreed"
                  type="text"
                  value={formData.petBreed}
                  onChange={(e) => updateFormData("petBreed", e.target.value)}
                  placeholder={formData.petType === "cat" ? "e.g. Siamese, Persian, Maine Coon…" : "e.g. Labrador, Golden Retriever, Poodle…"}
                  maxLength={60}
                />
                {errors.petBreed && (
                  <p className="text-red-500 text-sm mt-2">{errors.petBreed}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 3: Pet Age ── */}
          {currentStep === 3 && (
            <div className="space-y-8" data-event="step_view" data-step="3">
              <div>
                <label className={labelCls}>
                  How old is your pet?
                </label>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { label: "Under 1 year", value: "- - 1" },
                    { label: "1–3 years", value: "1 - 3" },
                    { label: "4–7 years", value: "4 - 7" },
                    { label: "8+ years", value: "8 - +" },
                  ].map((opt) => (
                    <ChipRadio
                      key={opt.value}
                      name="petAge"
                      value={opt.value}
                      selected={formData.petAge === opt.value}
                      onChange={(v) => {
                        updateFormData("petAge", v);
                        triggerAutoNext();
                      }}
                    >
                      {opt.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.petAge && (
                  <p className="text-red-500 text-sm mt-3">{errors.petAge}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 4: Pre-existing Conditions ── */}
          {currentStep === 4 && (
            <div className="space-y-8" data-event="step_view" data-step="4">
              <div>
                <label className={labelCls}>
                  Does your pet have any pre-existing health conditions?
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { label: "Yes", value: "yes" },
                    { label: "No", value: "no" },
                  ].map((opt) => (
                    <ChipRadio
                      key={opt.value}
                      name="petPreExisting"
                      value={opt.value}
                      selected={formData.petPreExisting === opt.value}
                      onChange={(v) => {
                        updateFormData("petPreExisting", v);
                        triggerAutoNext();
                      }}
                    >
                      {opt.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.petPreExisting && (
                  <p className="text-red-500 text-sm mt-3">{errors.petPreExisting}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 5: ZIP Code ── */}
          {currentStep === 5 && (
            <div className="space-y-8" data-event="step_view" data-step="5">
              <div>
                <label className={labelCls}>
                  Vet costs vary by location. What is your ZIP code?
                </label>
                <p className="text-center text-gray-500 font-medium text-base -mt-4 mb-6">
                  We&apos;ll find the best pet insurance options in your area.
                </p>
                <OutlinedInput
                  id="zipcode"
                  type="text"
                  value={formData.zipcode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, 5);
                    updateFormData("zipcode", digits);
                  }}
                  placeholder="ZIP Code"
                  maxLength={5}
                  inputMode="numeric"
                />
                {errors.zipcode && (
                  <p className="text-red-500 text-sm mt-2">{errors.zipcode}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 6: Contact Details ── */}
          {currentStep === 6 && (
            <div className="space-y-8" data-event="step_view" data-step="6">
              <div className="text-center">
                <h2 className={labelCls}>
                  Where should we send {petLabel}&apos;s customized coverage options?
                </h2>
              </div>

              {/* First / Last Name */}
              <div className="flex flex-col gap-6 sm:flex-row">
                <div className="flex-grow">
                  <OutlinedInput
                    id="fname"
                    value={formData.fname}
                    onChange={(e) => handleNameInput(e.target.value, "fname")}
                    placeholder="Owner's First Name"
                    maxLength={32}
                    autoComplete="true"
                    data-tf-element-role="consent-grantor-name"
                  />
                  {errors.fname && (
                    <p className="text-red-500 text-sm mt-2">{errors.fname}</p>
                  )}
                </div>
                <div className="flex-grow">
                  <OutlinedInput
                    id="lname"
                    value={formData.lname}
                    onChange={(e) => handleNameInput(e.target.value, "lname")}
                    placeholder="Last Name"
                    maxLength={32}
                    autoComplete="true"
                  />
                  {errors.lname && (
                    <p className="text-red-500 text-sm mt-2">{errors.lname}</p>
                  )}
                </div>
              </div>

              {/* Email */}
              <div>
                <OutlinedInput
                  id="userEmail"
                  type="email"
                  value={formData.email}
                  onChange={(e) => updateFormData("email", e.target.value)}
                  placeholder="Email Address"
                  autoComplete="true"
                  data-tf-element-role="consent-grantor-email"
                />
                {errors.email && (
                  <p className="text-red-500 text-sm mt-2">{errors.email}</p>
                )}
              </div>

              {/* Phone */}
              <div>
                <OutlinedInput
                  id="userNumber"
                  type="tel"
                  value={formatPhoneNumber(formData.phoneNumber)}
                  onChange={(e) => handlePhoneInput(e.target.value)}
                  placeholder="Phone Number"
                  autoComplete="true"
                  data-tf-element-role="consent-grantor-phone"
                />
                {errors.phoneNumber && (
                  <p className="text-red-500 text-sm mt-2">{errors.phoneNumber}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Navigation Buttons ── */}
          <div className={`flex justify-between items-center gap-4 ${[1, 3, 4].includes(currentStep) ? "hidden" : ""}`}>

            {currentStep === 6 ? (
              <button
                className="bg-white min-w-[120px] flex flex-1 items-center justify-center gap-2 px-4 py-3 lg:p-4 rounded-xl border-2 border-[#077dff] text-[#077dff] font-bold hover:bg-blue-50/50 transition-all shadow-sm text-lg"
                data-event="form_submit"
                type="submit"
                data-tf-element-role="submit"
              >
                Submit
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            ) : (
              <button
                id="next-btn"
                onClick={handleNext}
                className="min-w-[120px] bg-white flex flex-1 items-center justify-center gap-2 px-4 py-3 lg:p-4 rounded-xl border-2 border-[#077dff] text-[#077dff] font-bold hover:bg-blue-50/50 transition-all shadow-sm text-lg"
                data-event="continue"
                type="button"
              >
                Next
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            )}
          </div>

          {/* ── TCPA Disclaimer (step 6 only) ── */}
          {currentStep === 6 && (
            <div className="mt-10 space-y-2">
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-brand-muted">
                <input type="hidden" id="leadid_tcpa_disclosure" />
                <label htmlFor="leadid_tcpa_disclosure" data-tf-element-role="consent-language">
                  <input type="hidden" data-tf-element-role="consent-opt-in" />
                  By clicking <strong>&apos;Submit&apos;</strong> immediately above, you are
                  agreeing by your electronic signature to give the{" "}
                  <strong>Clickdee LLC</strong>{" "}
                  your prior express written consent to receive marketing emails, calls,
                  and/or text messages (SMS) from our network of partners at the email
                  address or telephone number provided, even if your number is currently
                  on any federal, state, or local do-not-call registry. This may include
                  the use of an automatic telephone dialing system and artificial or
                  pre-recorded messages. I have read and agreed to the{" "}
                  <a href="/terms-condition" className="underline decoration-gray-600 hover:decoration-brand">Terms of Use</a>&nbsp;and&nbsp;
                  <a
                    href="/privacy-policy"
                    className="underline decoration-gray-600 hover:decoration-brand"
                  >
                    Privacy Policy
                  </a>
                  , and I understand that I am not required to provide my consent as a
                  condition of purchasing any property, goods, or services. To receive
                  quotes without providing consent, please call{" "}
                  <a
                    href="tel:+18773291650"
                    className="whitespace-nowrap underline decoration-gray-600 hover:decoration-brand"
                  >
                    (877) 329-1650
                  </a>
                  . Carrier data rates may apply. Consent can be revoked through any
                  reasonable means.
                </label>
              </div>
            </div>
          )}
        </div>

        <input type="hidden" name="universal_leadid" id="leadid_token" value="" />
      </form>

      {/* ── Success Modal ── */}
      <Modal
        isOpen={modalIsOpen}
        onRequestClose={closeModal}
        contentLabel="Quotes Found Modal"
        ariaHideApp={false}
      >
        <h1 className="text-center text-xl font-bold text-[#0249b1] mb-4">
          Congratulations, We&apos;ve Found Pet Insurance Plans In Your Area!
        </h1>
        <div className="flex flex-col gap-2 items-center justify-center font-semibold">
          <p className="flex gap-1 items-start opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:0s]">
            <UserAvatar className="inline" width={30} height={30} />
            {formData.fname}&nbsp;{formData.lname}
          </p>
          <p className="flex gap-1 items-center opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:1.6s]">
            <Find className="inline" width={20} height={20} />
            Healthy Paws | Trupanion | Nationwide | Embrace
          </p>
          <p className="flex gap-1 items-center opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:2.4s]">
            <Target className="inline" width={20} height={20} />
            Finding Best Pet Insurance Rates
          </p>
        </div>
      </Modal>
    </div>
  );
}
