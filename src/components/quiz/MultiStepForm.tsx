"use client";

import type React from "react";

import { LOCAL_STORAGE_QUIZ_KEY } from "@/constants";
import { Find, Target, UserAvatar } from "@/icons";
import { formatPhoneNumber } from "@/lib/quiz/formatPhoneNumber";
import { pushLocalDataToDataLayer } from "@/lib/quiz/gtmUtils";
import { mergeUrlWithParams } from "@/lib/quiz/mergeUrlWithParams";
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

const quizSchema = z.object({
  houseHoldSize: z.string().min(1, "Please select your household size"),
  currentlyEmployed: z.string().min(1, "Please select currently employed"),
  householdIncome: z.string().min(1, "Please select your household income"),
  currentlyInsured: z.string().min(1, "Please answer are you currently insured"),
  dob: z.string().superRefine((val, ctx) => {
    if (!val) {
      ctx.addIssue({
        code: "custom",
        message: "All fields are required",
      });
      return;
    }
    const parts = val.split("/");
    if (parts.length !== 3 || parts.some((p) => p.trim() === "")) {
      ctx.addIssue({
        code: "custom",
        message: "All fields are required",
      });
      return;
    }
    const [month, day, year] = parts.map(Number);
    if (isNaN(month) || isNaN(day) || isNaN(year)) {
      ctx.addIssue({
        code: "custom",
        message: "Please enter a valid date",
      });
      return;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) {
      ctx.addIssue({
        code: "custom",
        message: "Please enter a valid date",
      });
      return;
    }
    const currentYear = new Date().getFullYear();
    if (year < 1900 || year > currentYear) {
      ctx.addIssue({
        code: "custom",
        message: "Please enter a valid year",
      });
      return;
    }
    const date = new Date(year, month - 1, day);
    if (date.getMonth() !== month - 1 || date.getDate() !== day || date.getFullYear() !== year) {
      ctx.addIssue({
        code: "custom",
        message: "Please enter a valid date",
      });
      return;
    }
    if (date > new Date()) {
      ctx.addIssue({
        code: "custom",
        message: "Date cannot be in the future",
      });
      return;
    }
    const today = new Date();
    const age = today.getFullYear() - year;
    const monthDiff = today.getMonth() - (month - 1);
    const dayDiff = today.getDate() - day;
    const isOver18 = age > 18 || (age === 18 && (monthDiff > 0 || (monthDiff === 0 && dayDiff >= 0)));
    if (!isOver18) {
      ctx.addIssue({
        code: "custom",
        message: "You must be a valid 18+ resident",
      });
    }
  }),
  gender: z.string().min(1, "Please Select your gender."),
  fname: z.string().min(2, "First name must be at least 2 characters"),
  lname: z.string().min(2, "Last name must be at least 2 characters"),
  phoneNumber: z.string().regex(/^\d{10}$/, "Enter a valid 10-digit number"),
  email: z.string().email("Enter a valid email address"),
  qualifyEvent: z.string().min(1, "Please select an option"),
});

interface FormData {
  houseHoldSize: string;
  currentlyEmployed: string;
  householdIncome: string;
  currentlyInsured: string;
  dob: string;
  gender: string;
  fname: string;
  lname: string;
  phoneNumber: string;
  email: string;
  qualifyEvent: string;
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

const STEPS = [
  { id: 1, title: "Coverage & People", progress: 15 },
  { id: 2, title: "Household Income", progress: 30 },
  { id: 3, title: "Currently Insured", progress: 45 },
  { id: 4, title: "Age & Gender", progress: 60 },
  { id: 5, title: "Qualify Event", progress: 75 },
  { id: 6, title: "Contact Details", progress: 100 },
];

Modal.setAppElement("#root");

export function MultiStepForm() {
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
  const congratsUrl = "/congrats";

  const [formData, setFormData] = useState<FormData>({
    houseHoldSize: "",
    currentlyEmployed: "",
    householdIncome: "",
    currentlyInsured: "",
    dob: "",
    gender: "",
    fname: "",
    lname: "",
    phoneNumber: "",
    email: "",
    qualifyEvent: "",
  });

  function scrollToTop() {
    if (typeof window !== 'undefined') {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    }
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      document.body.setAttribute("aria-hidden", "false");

      const quizValues = JSON.parse(
        localStorage.getItem(LOCAL_STORAGE_QUIZ_KEY) || "{}"
      );

      if (quizValues && typeof formData === "object") {
        const newFormData = Object.entries(formData).reduce((acc, [key]) => {
          if (key === "dob") {
            if (
              quizValues["dobMonth"] &&
              quizValues["dobDay"] &&
              quizValues["dobYear"]
            ) {
              return {
                ...acc,
                dob: `${quizValues["dobMonth"] || ""}/${quizValues["dobDay"] || ""}/${quizValues["dobYear"] || ""}`,
              };
            } else {
              return {
                ...acc,
                dob: "",
              };
            }
          }

          return {
            ...acc,
            [key]: quizValues[key] || "",
          };
        }, {} as FormData);

        setFormData(newFormData);
      }
    }
  }, []);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (currentStep > 1) {
        setCurrentStep((prev) => prev - 1);
      }
    };

    // Push current step to history
    window.history.pushState({ step: currentStep }, "", window.location.href);

    // Disable forward navigation
    window.history.pushState(null, "", window.location.href);

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [currentStep]);

  const handleJitsuData = () => {
    let newJitsuEventData: JitsuEventData[] = jitsuEventData;

    if (currentStep === 1) {
      newJitsuEventData = [
        {
          questionKey: "currentlyEmployed",
          questionType: "options",
          answer: formData.currentlyEmployed,
        },
        {
          questionKey: "houseHoldSize",
          questionType: "options",
          answer: formData.houseHoldSize,
        },
      ];
    } else if (currentStep === 2) {
      newJitsuEventData = [
        {
          questionKey: "householdIncome",
          questionType: "options",
          answer: formData.householdIncome,
        },
      ];
    } else if (currentStep === 3) {
      newJitsuEventData = [{
        questionKey: "currentlyInsured",
        questionType: "options",
        answer: formData.currentlyInsured,
      }]
    } else if (currentStep === 4) {
      newJitsuEventData = [
        {
          questionKey: "dob",
          questionType: "dob",
          answer: formData.dob ? true : false,
        },
        {
          questionKey: "gender",
          questionType: "options",
          answer: formData.gender,
        },
      ];
    } else if (currentStep === 5) {
      newJitsuEventData = [{
        questionKey: "qualifyEvent",
        questionType: "options",
        answer: formData.qualifyEvent,
      }]
    } else {
      newJitsuEventData = [
        {
          questionKey: "fname",
          questionType: "input",
          answer: formData.fname ? true : false,
        },
        {
          questionKey: "lname",
          questionType: "input",
          answer: formData.lname ? true : false,
        },
        {
          questionKey: "phoneNumber",
          questionType: "phone",
          answer: formData.phoneNumber ? true : false,
        },
        {
          questionKey: "email",
          questionType: "email",
          answer: formData.email ? true : false,
        },
      ];
    }

    newJitsuEventData = newJitsuEventData.map((data) => ({
      ...data,
      currentStep: `${currentStep}`,
      previousStep: currentStep - 1 > 0 ? `${currentStep - 1}` : "-",
      nextStep: `${currentStep + 1}`,
    }));

    setJitsuEventData(newJitsuEventData);

    return newJitsuEventData;
  };

  const updateFormData = (field: keyof FormData, value: string) => {
    const storedQuizValues = JSON.parse(
      localStorage.getItem(LOCAL_STORAGE_QUIZ_KEY) || "{}"
    );

    let newQuizValues = { ...storedQuizValues };
    if (field === "dob" && value) {
      const [month, day, year] = value.split("/");

      newQuizValues = {
        ...newQuizValues,
        dobMonth: month || "",
        dobDay: day || "",
        dobYear: year || "",
      };
    } else if (field === "phoneNumber" && value && value.length === 10) {
      newQuizValues = { ...newQuizValues, [field]: value };
    } else if (
      field !== "dob" &&
      field !== "phoneNumber"
    ) {
      newQuizValues = { ...newQuizValues, [field]: value };
    }

    localStorage.setItem(LOCAL_STORAGE_QUIZ_KEY, JSON.stringify(newQuizValues));

    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};
    let stepSchema;

    switch (step) {
      case 1:
        stepSchema = quizSchema.pick({ houseHoldSize: true, currentlyEmployed: true });
        break;
      case 2:
        stepSchema = quizSchema.pick({ householdIncome: true });
        break;
      case 3:
        stepSchema = quizSchema.pick({ currentlyInsured: true });
        break;
      case 4:
        stepSchema = quizSchema.pick({ dob: true, gender: true });
        break;
      case 5:
        stepSchema = quizSchema.pick({ qualifyEvent: true });
        break;
      case 6:
        stepSchema = quizSchema.pick({ fname: true, lname: true, phoneNumber: true, email: true });
        break;
      default:
        return true;
    }

    const result = stepSchema.safeParse(formData);
    if (!result.success) {
      result.error.issues.forEach((issue) => {
        newErrors[issue.path[0] as string] = issue.message;
      });
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = (e: any) => {
    e?.preventDefault();
    if (validateStep(currentStep)) {
      scrollToTop();

      const newJitsuData = handleJitsuData();
      sendJitsuEvent(newJitsuData);

      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleSubmit = async (e: any) => {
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
          questionKey: "MEDICARE_QUALIFIED",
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

  function openModal() {
    setIsOpen(true);
  }

  function closeModal() {
    setIsOpen(false);
  }

  const validateDate = (
    dateString: string
  ): { isValid: boolean; error?: string } => {
    const result = quizSchema.pick({ dob: true }).safeParse({ dob: dateString });
    if (!result.success) {
      return { isValid: false, error: result.error.issues[0].message };
    }
    return { isValid: true };
  };

  const handleSplitDateInput = (
    value: string,
    type: "month" | "day" | "year"
  ) => {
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
    } else if (type === "year") {
      year = digits.slice(0, 4);
    }

    const newDob = `${month}/${day}/${year}`;
    updateFormData("dob", newDob);

    // Validate if complete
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
        if (type === "year") {
          dayRef.current?.focus();
        } else if (type === "day") {
          monthRef.current?.focus();
        }
      }
    }
  };

  const handleNameInput = (value: string, field: "fname" | "lname") => {
    // Only allow letters, spaces, hyphens, and apostrophes
    const filtered = value.replace(/[^a-zA-Z\s\-']/g, "");
    updateFormData(field, filtered);
  };

  const handlePhoneInput = (value: string) => {
    // Only allow digits and common phoneNumber formatting characters
    const filtered = value.replace(/\D/g, "").slice(1);

    if (filtered?.length <= 10) updateFormData("phoneNumber", filtered);
  };

  function ChipRadio({
    name,
    value,
    selected,
    onChange,
    children,
  }: ChipRadioProps) {
    return (
      <label className="block w-full">
        <input
          type="radio"
          name={name}
          value={value}
          checked={selected}
          onChange={() => onChange(value)}
          className="hidden"
        />
        <span
          className={`w-full py-4 px-6 md:p-6 rounded-2xl border-2 font-semibold transition-all cursor-pointer inline-block text-lg text-[#100F0F] leading-[1.2] ${selected
            ? "border-[#077dff] bg-white ring-1 ring-[#077dff] "
            : "border-gray-100 bg-white hover:border-[#077dff]/30"
            }`}
        >
          {children}
        </span>
      </label>
    );
  }

  function SearchableChipRadioGroup({
    name,
    options,
    value,
    onChange,
    placeholder = "Search...",
    subtitle,
  }: {
    name: string;
    options: { label: string; value: string }[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    subtitle?: string;
  }) {
    const [searchTerm, setSearchTerm] = useState("");

    const filteredOptions = options.filter((option) =>
      option.label.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
      <div className="space-y-6">
        {subtitle && (
          <p className="text-center text-gray-500 font-medium text-lg mb-2">
            {subtitle}
          </p>
        )}
        <div className="relative w-full group">
          <div className="relative flex items-center">
            <div className="absolute left-4 text-gray-400">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
              </svg>
            </div>
            <input
              type="text"
              className="w-full bg-white border-2 border-gray-100 rounded-xl py-3 pl-12 pr-8 outline-none transition-all duration-200 text-lg text-[#1a1a1a] placeholder:text-gray-400 focus:border-[#077dff] focus:ring-1 focus:ring-[#077dff]"
              placeholder={placeholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className=" max-h-[40vh] md:max-h-[50vh] overflow-y-auto grid grid-cols-1 gap-4 p-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-thumb]:rounded-full [scrollbar-width:thin]">
          {filteredOptions.map((option) => (
            <ChipRadio
              key={option.value}
              name={name}
              value={option.value}
              selected={value === option.value}
              onChange={() => onChange(option.value)}
            >
              {option.label}
            </ChipRadio>
          ))}
        </div>

        {filteredOptions.length === 0 && (
          <div className="text-center py-10 text-gray-500 font-medium">
            No results found for "{searchTerm}"
          </div>
        )}
      </div>
    );
  }

  const currentStepData = STEPS.find((step) => step.id === currentStep);

  return (
    <div className="quiz-container min-h-screen bg-[#F8F8F8]">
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

      <form className="max-w-xl mx-auto px-6 pb-20" onSubmit={handleSubmit} data-tf-element-role="offer">
        <div className="space-y-8">
          {/* Step 1: Coverage & People */}
          {currentStep === 1 && (
            <div className="space-y-8" data-event="step_view" data-step="1">

              {/* Who needs coverage */}
              <div>
                <label className="block text-[28px] md:text-3xl lg:text-[44px] leading-[1.2] font-bold text-[#1C1C1C] mb-5 md:mb-8 text-center">
                  What's your household size?
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {[
                    { label: "1", value: "1" },
                    { label: "2", value: "2" },
                    { label: "3", value: "3" },
                    { label: "4", value: "4" },
                    { label: "5+", value: "5+" }
                  ].map((option) => (
                    <ChipRadio
                      key={option.value}
                      name="houseHoldSize"
                      value={`houseHoldSize_${option.value}`}
                      selected={formData.houseHoldSize === option.value}
                      onChange={() => updateFormData("houseHoldSize", option.value)}
                    >
                      {option.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.houseHoldSize && (
                  <p className="text-red-500 text-sm mt-3">
                    {errors.houseHoldSize}
                  </p>
                )}
              </div>

              {/* Type of coverage */}
              <div>
                <label className="block text-[28px] md:text-3xl lg:text-[44px] leading-[1.2] font-bold text-[#1C1C1C] mb-5 md:mb-8 text-center">
                  Are you currently employed?
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {[
                    { label: "Yes", value: 'yes' },
                    { label: "No", value: 'no' }
                  ].map((option) => (
                    <ChipRadio
                      key={option.value}
                      name="currentlyEmployed"
                      value={`currentlyEmployed_${option}`}
                      selected={formData.currentlyEmployed === option.value}
                      onChange={() => updateFormData("currentlyEmployed", option.value)}
                    >
                      {option.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.currentlyEmployed && (
                  <p className="text-red-500 text-sm mt-3">
                    {errors.currentlyEmployed}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Household & Savings */}
          {currentStep === 2 && (
            <div className="space-y-8" data-event="step_view" data-step="2">

              {/* Annual household householdIncome */}
              <div>
                <label className="block text-[28px] md:text-3xl lg:text-[44px] leading-[1.2] font-bold text-[#1C1C1C] mb-5 md:mb-8 text-center">
                  What is your annual household income?
                </label>
                <div className="grid grid-cols-1 min-[400px]:grid-cols-1 min-[600px]:grid-cols-2 gap-3">
                  {[
                    { label: "Less Than $15,000", value: "14000" },
                    { label: "$15,000 - $35,000", value: "35000" },
                    { label: "$35,000 - $50,000", value: "50000" },
                    { label: "$50,000 - $75,000", value: "75000" },
                    { label: "$75,000 - $90,000", value: "90000" },
                    { label: "Above $90,000", value: "100000" }
                  ].map((option) => (
                    <ChipRadio
                      key={option.value}
                      name="income"
                      value={`income_${option.value}`}
                      selected={formData.householdIncome === option.value}
                      onChange={() => updateFormData("householdIncome", option.value)}
                    >
                      {option.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.householdIncome && (
                  <p className="text-red-500 text-sm mt-3">
                    {errors.householdIncome}
                  </p>
                )}
              </div>


            </div>
          )}

          {/* Currently Insured */}
          {currentStep === 3 && (
            <div className="space-y-8" data-event="step_view" data-step="3">
              <div className="text-center">
                <h2 className="block text-[28px] md:text-3xl lg:text-[44px] leading-[1.2] font-bold text-[#1C1C1C] mb-5 md:mb-8 text-center">
                  Are you currently insured?
                </h2>
              </div>
              <SearchableChipRadioGroup
                name="currentlyInsured"
                placeholder="Search plan type..."
                value={formData.currentlyInsured}
                onChange={(val) => updateFormData("currentlyInsured", val)}
                options={[
                  { label: "None", value: "none" },
                  { label: "Obamacare", value: "obamacare" },
                  { label: "Employer coverage", value: "employerCoverage" },
                  { label: "Medicaid", value: "medicaid" },
                  { label: "VA Coverage", value: "vaCoverage" },
                  { label: "Medicare", value: "medicare" }
                ]}
              />
              {errors.currentlyInsured && (
                <p className="text-red-500 text-sm mt-3">
                  {errors.currentlyInsured}
                </p>
              )}
            </div>
          )

          }

          {/* Step 3: Age & Gender */}
          {currentStep === 4 && (
            <div className="space-y-8" data-event="step_view" data-step="4">

              {/* Date of Birth */}
              <div>
                <label className="block text-[28px] md:text-3xl lg:text-[44px] leading-[1.2] font-bold text-[#1C1C1C] mb-5 md:mb-8 text-center">
                  What is your date of birth?
                </label>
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

              {/* Gender */}
              <div>
                <label className="block text-[28px] md:text-3xl lg:text-[44px] leading-[1.2] font-bold text-[#1C1C1C] mb-5 md:mb-8 text-center">
                  What is your gender?
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {[
                    { label: "Male", value: "male" },
                    { label: "Female", value: "female" }
                  ].map((option) => (
                    <ChipRadio
                      key={option.value}
                      name="gender"
                      value={`gender_${option}`}
                      selected={formData.gender === option.value}
                      onChange={() => updateFormData("gender", option.value)}
                    >
                      {option.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.gender && (
                  <p className="text-red-500 text-sm mt-3">{errors.gender}</p>
                )}
              </div>
            </div>
          )}

          {/* Step 5: Qualify Event */}
          {currentStep === 5 && (
            <div className="space-y-8" data-event="step_view" data-step="5">
              <div className="text-center">
                <h2 className="block text-[28px] md:text-3xl lg:text-[44px] leading-[1.2] font-bold text-[#1C1C1C] mb-5 md:mb-8 text-center">
                  Have you had any of these changes in the last 60 days?
                </h2>
              </div>
              <SearchableChipRadioGroup
                name="qualifyEvent"
                placeholder="Search events..."
                value={formData.qualifyEvent}
                onChange={(val) => updateFormData("qualifyEvent", val)}
                options={[
                  { label: "Lost coverage", value: "lostCoverage" },
                  { label: "Moved", value: "moved" },
                  { label: "Married", value: "married" },
                  { label: "New child", value: "newChild" },
                  { label: "Job / income change", value: "jobIncomeChange" },
                  { label: "Citizenship change", value: "citizenshipChange" },
                  { label: "None", value: "none" }
                ]}
              />
              {errors.qualifyEvent && (
                <p className="text-red-500 text-sm mt-3">{errors.qualifyEvent}</p>
              )}
            </div>
          )}


          {/* Step 6: Contact Details */}
          {currentStep === 6 && (
            <div className="space-y-8" data-event="step_view" data-step="6">
              <div className="text-center">
                <h2 className="block text-[28px] md:text-3xl lg:text-[44px] leading-[1.2] font-bold text-[#1C1C1C] mb-5 md:mb-8 text-center">
                  Where should we send your plan matches?
                </h2>
              </div>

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
                  <p className="text-red-500 text-sm mt-2">
                    {errors.phoneNumber}
                  </p>
                )}
              </div>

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
            </div>
          )}

          {/* CTA Button */}
          <div className="flex justify-between items-center gap-4">
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => prev - 1)}
              disabled={currentStep === 1}
              className={`min-w-[120px] flex-1 bg-white flex items-center justify-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all text-lg ${currentStep === 1
                ? "border-gray-400 text-gray-700 cursor-not-allowed opacity-50"
                : "border-[#077dff] text-[#077dff] hover:bg-blue-50/50"
                }`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 18-6-6 6-6" />
              </svg>
              Back
            </button>
            {currentStep === 6 ? (
              <button
                className="bg-white min-w-[120px] flex flex-1 items-center justify-center gap-2 px-4 py-2 rounded-full border-2 border-[#077dff] text-[#077dff] font-bold hover:bg-blue-50/50 transition-all shadow-sm text-lg"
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
                onClick={handleNext}
                className="min-w-[120px] bg-white flex flex-1 items-center justify-center gap-2 px-4 py-2 rounded-full border-2 border-[#077dff] text-[#077dff] font-bold hover:bg-blue-50/50 transition-all shadow-sm text-lg"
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
          {currentStep === 6 && (
            <div className="mt-10 space-y-2">
              {/* TCPA Consent */}
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-brand-muted" >
                <input type="hidden" id="leadid_tcpa_disclosure" />
                <label htmlFor="leadid_tcpa_disclosure" data-tf-element-role="consent-language">
                  <input type="hidden" data-tf-element-role="consent-opt-in" />
                  By clicking <strong>‘Submit’</strong> immediately above, you are
                  agreeing by your electronic signature to give the
                  <strong>Clickdee LLC</strong>
                  your prior express written consent to receive marketing
                  emails, calls, and/or text messages (SMS) from our network of
                  partners at the email address or telephone number provided,
                  even if your number is currently on any federal, state, or
                  local do-not-call registry. This may include the use of an
                  automatic telephone dialing system and artificial or
                  pre-recorded messages. I have read and agreed to the
                  <a href="/terms-condition" className="underline decoration-gray-600 hover:decoration-brand">Terms of Use</a>&nbsp;and&nbsp;
                  <a
                    href="/privacy-policy"
                    className="underline decoration-gray-600 hover:decoration-brand"
                  >
                    Privacy Policy
                  </a>
                  , and I understand that I am not required to provide my consent as a
                  condition of purchasing any property, goods, or services. To receive quotes
                  without providing consent, please call{" "}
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

        <input
          type="hidden"
          name="universal_leadid"
          id="leadid_token"
          value=""
        />
      </form>
      <Modal
        isOpen={modalIsOpen}
        onRequestClose={closeModal}
        contentLabel="Example Modal"
        ariaHideApp={false}
      >
        <h1 className="text-center text-xl font-bold text-[#0249b1] mb-4">
          Congratulations, We've Found Plans In Your Area!
        </h1>
        <div className="flex flex-col gap-2 items-center justify-center font-semibold">
          <p className="flex gap-1 items-start opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:0s]">
            <UserAvatar
              className="inline"
              width={30}
              height={30}
            />
            {formData.fname}&nbsp;{formData.lname}&nbsp;||&nbsp;Born On {formData.dob}
          </p>
          <p className="flex gap-1 items-center opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:1.6s]">
            <Find
              className="inline"
              width={20}
              height={20}
            />
            Aetna | Blue Cross | Humana | United
          </p>
          <p className="flex gap-1 items-center opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:2.4s]">
            <Target
              className="inline"
              width={20}
              height={20}
            />
            Finding Best Health Plans
          </p>
        </div>
      </Modal>
    </div >
  );
}
