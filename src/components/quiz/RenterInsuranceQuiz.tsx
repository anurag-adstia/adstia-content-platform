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
  propertyType: z.string().min(1, "Please select your property type"),
  personalPropertyValue: z.string().min(1, "Please select a value range"),
  ownsDogs: z.string().min(1, "Please answer this question"),
  dogBreed: z.string().optional(),
  address: z.string().min(3, "Please enter your street address"),
  city: z.string().min(2, "Please enter your city"),
  state: z.string().min(2, "Please enter your state"),
  zipcode: z.string().regex(/^\d{5}$/, "Please enter a valid 5-digit ZIP code"),
  dob: z.string().superRefine((val, ctx) => {
    if (!val) {
      ctx.addIssue({ code: "custom", message: "All fields are required" });
      return;
    }
    const parts = val.split("/");
    if (parts.length !== 3 || parts.some((p) => p.trim() === "")) {
      ctx.addIssue({ code: "custom", message: "All fields are required" });
      return;
    }
    const [month, day, year] = parts.map(Number);
    if (isNaN(month) || isNaN(day) || isNaN(year)) {
      ctx.addIssue({ code: "custom", message: "Please enter a valid date" });
      return;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) {
      ctx.addIssue({ code: "custom", message: "Please enter a valid date" });
      return;
    }
    const currentYear = new Date().getFullYear();
    if (year < 1900 || year > currentYear) {
      ctx.addIssue({ code: "custom", message: "Please enter a valid year" });
      return;
    }
    const date = new Date(year, month - 1, day);
    if (
      date.getMonth() !== month - 1 ||
      date.getDate() !== day ||
      date.getFullYear() !== year
    ) {
      ctx.addIssue({ code: "custom", message: "Please enter a valid date" });
      return;
    }
    if (date > new Date()) {
      ctx.addIssue({ code: "custom", message: "Date cannot be in the future" });
      return;
    }
    const today = new Date();
    const age = today.getFullYear() - year;
    const monthDiff = today.getMonth() - (month - 1);
    const dayDiff = today.getDate() - day;
    const isOver18 =
      age > 18 || (age === 18 && (monthDiff > 0 || (monthDiff === 0 && dayDiff >= 0)));
    if (!isOver18) {
      ctx.addIssue({ code: "custom", message: "You must be at least 18 years old" });
    }
  }),
  fname: z.string().min(2, "First name must be at least 2 characters"),
  lname: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  phoneNumber: z.string().regex(/^\d{10}$/, "Enter a valid 10-digit number"),
});

// ─── Types ───────────────────────────────────────────────────────────────────

interface FormData {
  propertyType: string;
  personalPropertyValue: string;
  ownsDogs: string;
  dogBreed: string;
  address: string;
  city: string;
  state: string;
  zipcode: string;
  dob: string;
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
  { id: 1, title: "Property Type", progress: 17 },
  { id: 2, title: "Personal Property", progress: 33 },
  { id: 3, title: "Dogs", progress: 50 },
  { id: 4, title: "Property Address", progress: 67 },
  { id: 5, title: "Date of Birth", progress: 83 },
  { id: 6, title: "Contact Details", progress: 100 },
];

Modal.setAppElement("#root");

// ─── Component ───────────────────────────────────────────────────────────────

export function RenterInsuranceQuiz() {
  getTrustedFromVariables();
  getLeadIdTokenValue();

  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [jitsuEventData, setJitsuEventData] = useState<JitsuEventData[]>([]);
  const [modalIsOpen, setIsOpen] = useState(false);
  const monthRef = useRef<HTMLInputElement>(null);
  const dayRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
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
    propertyType: "",
    personalPropertyValue: "",
    ownsDogs: "",
    dogBreed: "",
    address: "",
    city: "",
    state: "",
    zipcode: "",
    dob: "",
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
          if (key === "dob") {
            if (quizValues["dobMonth"] && quizValues["dobDay"] && quizValues["dobYear"]) {
              return {
                ...acc,
                dob: `${quizValues["dobMonth"] || ""}/${quizValues["dobDay"] || ""}/${quizValues["dobYear"] || ""}`,
              };
            }
            return { ...acc, dob: "" };
          }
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
      newData = [{ questionKey: "propertyType", questionType: "options", answer: formData.propertyType }];
    } else if (currentStep === 2) {
      newData = [{ questionKey: "personalPropertyValue", questionType: "options", answer: formData.personalPropertyValue }];
    } else if (currentStep === 3) {
      newData = [
        { questionKey: "ownsDogs", questionType: "options", answer: formData.ownsDogs },
        { questionKey: "dogBreed", questionType: "input", answer: formData.dogBreed ? true : false },
      ];
    } else if (currentStep === 4) {
      newData = [
        { questionKey: "address", questionType: "input", answer: formData.address ? true : false },
        { questionKey: "city", questionType: "input", answer: formData.city ? true : false },
        { questionKey: "state", questionType: "input", answer: formData.state ? true : false },
        { questionKey: "zipCode", questionType: "input", answer: formData.zipcode ? true : false },
      ];
    } else if (currentStep === 5) {
      newData = [{ questionKey: "dob", questionType: "dob", answer: formData.dob ? true : false }];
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

    if (field === "dob" && value) {
      const [month, day, year] = value.split("/");
      newStored = { ...newStored, dobMonth: month || "", dobDay: day || "", dobYear: year || "" };
    } else if (field === "zipcode" && value.length === 5) {
      newStored = { ...newStored, [field]: value };
      // Save ZIP location, then re-apply user-typed city/state so they win
      saveLocationWithZipcode(value).then(() => {
        const afterFetch = JSON.parse(localStorage.getItem(LOCAL_STORAGE_QUIZ_KEY) || "{}");
        const userCity = formData.city || afterFetch.city;
        const userState = formData.state || afterFetch.state;
        if (formData.city) afterFetch.city = userCity;
        if (formData.state) afterFetch.state = userState;
        localStorage.setItem(LOCAL_STORAGE_QUIZ_KEY, JSON.stringify(afterFetch));
      });
    } else if (field === "phoneNumber" && value && value.length === 10) {
      newStored = { ...newStored, [field]: value };
    } else if (field !== "dob" && field !== "phoneNumber") {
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
      case 1: schema = quizSchema.pick({ propertyType: true }); break;
      case 2: schema = quizSchema.pick({ personalPropertyValue: true }); break;
      case 3: schema = quizSchema.pick({ ownsDogs: true }); break;
      case 4: schema = quizSchema.pick({ address: true, city: true, state: true, zipcode: true }); break;
      case 5: schema = quizSchema.pick({ dob: true }); break;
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
          questionKey: "RENTERS_INSURANCE_QUALIFIED",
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

  // ── DOB helpers ────────────────────────────────────────────────────────────
  const validateDate = (dateString: string): { isValid: boolean; error?: string } => {
    const result = quizSchema.pick({ dob: true }).safeParse({ dob: dateString });
    if (!result.success) return { isValid: false, error: result.error.issues[0].message };
    return { isValid: true };
  };

  const handleSplitDateInput = (value: string, type: "month" | "day" | "year") => {
    const digits = value.replace(/\D/g, "");
    const dobParts = (formData.dob || "").split("/");
    let month = dobParts[0] || "";
    let day = dobParts[1] || "";
    let year = dobParts[2] || "";

    if (type === "month") {
      month = digits.slice(0, 2);
      if (month.length === 2) dayRef.current?.focus();
    } else if (type === "day") {
      day = digits.slice(0, 2);
      if (day.length === 2) yearRef.current?.focus();
    } else {
      year = digits.slice(0, 4);
    }

    const newDob = `${month}/${day}/${year}`;
    updateFormData("dob", newDob);

    if (month.length === 2 && day.length === 2 && year.length === 4) {
      const validation = validateDate(newDob);
      if (!validation.isValid && validation.error) {
        setErrors((prev) => ({ ...prev, dob: validation.error! }));
      } else {
        setErrors((prev) => ({ ...prev, dob: "" }));
      }
    }
  };

  const handleDOBKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    type: "month" | "day" | "year"
  ) => {
    if (e.key === "Backspace") {
      const value = (e.target as HTMLInputElement).value;
      if (value === "") {
        if (type === "year") dayRef.current?.focus();
        else if (type === "day") monthRef.current?.focus();
      }
    }
  };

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

          {/* ── Step 1: Property Type ── */}
          {currentStep === 1 && (
            <div className="space-y-8" data-event="step_view" data-step="1">
              <div>
                <label className={labelCls}>
                  What type of property are you renting?
                </label>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { label: "Apartment", value: "apartment" },
                    { label: "Single-family home", value: "single_family" },
                    { label: "Townhome / Condo", value: "townhome_condo" },
                  ].map((opt) => (
                    <ChipRadio
                      key={opt.value}
                      name="propertyType"
                      value={opt.value}
                      selected={formData.propertyType === opt.value}
                      onChange={(v) => {
                        updateFormData("propertyType", v);
                        triggerAutoNext();
                      }}
                    >
                      {opt.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.propertyType && (
                  <p className="text-red-500 text-sm mt-3">{errors.propertyType}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 2: Personal Property Value ── */}
          {currentStep === 2 && (
            <div className="space-y-8" data-event="step_view" data-step="2">
              <div>
                <label className={labelCls}>
                  Roughly how much would it cost to replace your furniture, electronics, and clothing?
                </label>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { label: "$10,000 – $20,000", value: "10k_20k" },
                    { label: "$20,000 – $40,000", value: "20k_40k" },
                    { label: "$40,000+", value: "40k_plus" },
                  ].map((opt) => (
                    <ChipRadio
                      key={opt.value}
                      name="personalPropertyValue"
                      value={opt.value}
                      selected={formData.personalPropertyValue === opt.value}
                      onChange={(v) => {
                        updateFormData("personalPropertyValue", v);
                        triggerAutoNext();
                      }}
                    >
                      {opt.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.personalPropertyValue && (
                  <p className="text-red-500 text-sm mt-3">{errors.personalPropertyValue}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 3: Dogs ── */}
          {currentStep === 3 && (
            <div className="space-y-8" data-event="step_view" data-step="3">
              <div>
                <label className={labelCls}>
                  Do you own any dogs?
                </label>
                <p className="text-center text-gray-500 font-medium text-base -mt-4 mb-6">
                  Certain breeds may affect liability coverage eligibility.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { label: "Yes", value: "yes" },
                    { label: "No", value: "no" },
                  ].map((opt) => (
                    <ChipRadio
                      key={opt.value}
                      name="ownsDogs"
                      value={opt.value}
                      selected={formData.ownsDogs === opt.value}
                      onChange={(v) => updateFormData("ownsDogs", v)}
                    >
                      {opt.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.ownsDogs && (
                  <p className="text-red-500 text-sm mt-3">{errors.ownsDogs}</p>
                )}

                {/* Breed field shown only when Yes is selected */}
                {formData.ownsDogs === "yes" && (
                  <div className="mt-6">
                    <p className="text-base font-semibold text-gray-600 mb-2">
                      What breed(s)?
                    </p>
                    <OutlinedInput
                      id="dogBreed"
                      type="text"
                      value={formData.dogBreed || ""}
                      onChange={(e) => updateFormData("dogBreed", e.target.value)}
                      placeholder="e.g. Labrador, German Shepherd…"
                      maxLength={80}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Step 4: Property Address ── */}
          {currentStep === 4 && (
            <div className="space-y-8" data-event="step_view" data-step="4">
              <div>
                <label className={labelCls}>
                  What is the address of the property you are renting?
                </label>
                <p className="text-center text-gray-500 font-medium text-base -mt-4 mb-6">
                  Required for property risk assessment.
                </p>
                <div className="flex flex-col gap-4">
                  <div>
                    <OutlinedInput
                      id="address"
                      type="text"
                      value={formData.address}
                      onChange={(e) => updateFormData("address", e.target.value)}
                      placeholder="Street Address"
                      maxLength={100}
                      autoComplete="true"
                    />
                    {errors.address && (
                      <p className="text-red-500 text-sm mt-1">{errors.address}</p>
                    )}
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <OutlinedInput
                        id="city"
                        type="text"
                        value={formData.city}
                        onChange={(e) => updateFormData("city", e.target.value)}
                        placeholder="City"
                        maxLength={60}
                        autoComplete="true"
                      />
                      {errors.city && (
                        <p className="text-red-500 text-sm mt-1">{errors.city}</p>
                      )}
                    </div>
                    <div className="w-50">
                      <OutlinedInput
                        id="state"
                        type="text"
                        value={formData.state}
                        onChange={(e) => updateFormData("state", e.target.value.toUpperCase().slice(0, 2))}
                        placeholder="State"
                        maxLength={2}
                        autoComplete="true"
                      />
                      {errors.state && (
                        <p className="text-red-500 text-sm mt-1">{errors.state}</p>
                      )}
                    </div>
                  </div>
                  <div>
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
                      <p className="text-red-500 text-sm mt-1">{errors.zipcode}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 5: Date of Birth ── */}
          {currentStep === 5 && (
            <div className="space-y-8" data-event="step_view" data-step="5">
              <div>
                <label className={labelCls}>What is your date of birth?</label>
                <div className="flex gap-4">
                  <OutlinedInput
                    ref={monthRef}
                    id="dobMonth"
                    type="text"
                    value={(formData.dob || "").split("/")[0] || ""}
                    onChange={(e) => handleSplitDateInput(e.target.value, "month")}
                    onKeyDown={(e) => handleDOBKeyDown(e, "month")}
                    maxLength={2}
                    inputMode="numeric"
                    placeholder="MM"
                    className="text-center px-0"
                  />
                  <OutlinedInput
                    ref={dayRef}
                    id="dobDay"
                    type="text"
                    value={(formData.dob || "").split("/")[1] || ""}
                    onChange={(e) => handleSplitDateInput(e.target.value, "day")}
                    onKeyDown={(e) => handleDOBKeyDown(e, "day")}
                    maxLength={2}
                    inputMode="numeric"
                    placeholder="DD"
                    className="text-center px-0"
                  />
                  <OutlinedInput
                    ref={yearRef}
                    id="dobYear"
                    type="text"
                    value={(formData.dob || "").split("/")[2] || ""}
                    onChange={(e) => handleSplitDateInput(e.target.value, "year")}
                    onKeyDown={(e) => handleDOBKeyDown(e, "year")}
                    maxLength={4}
                    inputMode="numeric"
                    placeholder="YYYY"
                    className="text-center px-0"
                  />
                </div>
                {errors.dob && (
                  <p className="text-red-500 text-sm mt-2">{errors.dob}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 6: Contact Details ── */}
          {currentStep === 6 && (
            <div className="space-y-8" data-event="step_view" data-step="6">
              <div className="text-center">
                <h2 className={labelCls}>
                  We&apos;re finalizing your quote.
                </h2>
                <p className="text-gray-500 font-medium text-base -mt-4 mb-2">
                  Where should we send it?
                </p>
              </div>

              {/* First / Last Name */}
              <div className="flex flex-col gap-6 sm:flex-row">
                <div className="flex-grow">
                  <OutlinedInput
                    id="fname"
                    value={formData.fname}
                    onChange={(e) => handleNameInput(e.target.value, "fname")}
                    placeholder="First Name"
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
          <div className={`flex justify-between items-center gap-4 ${[1, 2].includes(currentStep) ? "hidden" : ""}`}>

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
        contentLabel="Quote Found Modal"
        ariaHideApp={false}
      >
        <h1 className="text-center text-xl font-bold text-[#0249b1] mb-4">
          Congratulations, We&apos;ve Found Renters Insurance Plans In Your Area!
        </h1>
        <div className="flex flex-col gap-2 items-center justify-center font-semibold">
          <p className="flex gap-1 items-start opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:0s]">
            <UserAvatar className="inline" width={30} height={30} />
            {formData.fname}&nbsp;{formData.lname}&nbsp;||&nbsp;{formData.city}, {formData.state}
          </p>
          <p className="flex gap-1 items-center opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:1.6s]">
            <Find className="inline" width={20} height={20} />
            Lemonade | State Farm | Allstate | Progressive
          </p>
          <p className="flex gap-1 items-center opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:2.4s]">
            <Target className="inline" width={20} height={20} />
            Finding Best Renters Insurance Rates
          </p>
        </div>
      </Modal>
    </div>
  );
}
