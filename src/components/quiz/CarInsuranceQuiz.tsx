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

// ─── Constants ───────────────────────────────────────────────────────────────

// Vehicle data is fetched from NHTSA API at runtime

const AUTO_INSURANCE_CARRIERS = [
  ["21st Century", "21st_century"], ["Allstate", "allstate"], ["American Family", "american_family"], ["Auto-Owners", "auto_owners"],
  ["Erie Insurance", "erie_insurance"], ["Esurance", "esurance"], ["Farmers", "farmers"], ["Geico", "geico"], ["Liberty Mutual", "liberty_mutual"],
  ["MetLife", "metlife"], ["Nationwide", "nationwide"], ["Progressive", "progressive"], ["Safe Auto", "safe_auto"], ["State Farm", "state_farm"],
  ["The General", "the_general"], ["USAA", "usaa"], ["Other", "other"],
];

// ─── Zod Schema ──────────────────────────────────────────────────────────────

const quizSchema = z.object({
  mainGoal: z.string().min(1, "Please select your main goal"),
  currentlyInsured: z.string().min(1, "Please answer if you are currently insured"),
  currentProvider: z.string().optional(),
  drivingRecord: z.string().min(1, "Please select your driving record"),
  vehicleYear: z.string().min(1, "Please select the vehicle year"),
  vehicleMake: z.string().min(1, "Please select the vehicle make"),
  vehicleModel: z.string().optional(),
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
  zipcode: z
    .string()
    .regex(/^\d{5}$/, "Please enter a valid 5-digit ZIP code"),
  fname: z.string().min(2, "First name must be at least 2 characters"),
  lname: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  phoneNumber: z.string().regex(/^\d{10}$/, "Enter a valid 10-digit number"),
});

// ─── Types ───────────────────────────────────────────────────────────────────

interface FormData {
  mainGoal: string;
  currentlyInsured: string;
  currentProvider: string;
  drivingRecord: string;
  vehicleYear: string;
  vehicleMake: string;
  vehicleModel: string;
  dob: string;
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

// ─── Steps config ────────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, title: "Main Goal", progress: 10 },
  { id: 2, title: "Current Coverage", progress: 20 },
  { id: 3, title: "Current Provider", progress: 30 },
  { id: 4, title: "Driving Record", progress: 40 },
  { id: 5, title: "Vehicle Year", progress: 50 },
  { id: 6, title: "Vehicle Make", progress: 60 },
  { id: 7, title: "Vehicle Model", progress: 70 },
  { id: 8, title: "Date of Birth", progress: 80 },
  { id: 9, title: "Parking ZIP", progress: 90 },
  { id: 10, title: "Contact Details", progress: 100 },
];

Modal.setAppElement("#root");

// ─── Component ───────────────────────────────────────────────────────────────

export function CarInsuranceQuiz() {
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

  // ── NHTSA vehicle data ─────────────────────────────────────────────────────
  const [vehicleYears, setVehicleYears] = useState<string[]>([]);
  const [vehicleMakes, setVehicleMakes] = useState<string[]>([]);
  const [vehicleModels, setVehicleModels] = useState<string[]>([]);
  const [yearsLoading, setYearsLoading] = useState(false);
  const [makesLoading, setMakesLoading] = useState(false);
  const [modelsLoading, setModelsLoading] = useState(false);

  const congratsUrl = "/congrats";

  const [formData, setFormData] = useState<FormData>({
    mainGoal: "",
    currentlyInsured: "",
    currentProvider: "",
    drivingRecord: "",
    vehicleYear: "",
    vehicleMake: "",
    vehicleModel: "",
    dob: "",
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



  // ── Fetch vehicle years from NHTSA on mount ──────────────────────────────
  useEffect(() => {
    setYearsLoading(true);
    fetch("https://api.nhtsa.gov/products/vehicle/modelYears?issueType=r")
      .then((r) => r.json())
      .then((data) => {
        const years: string[] = (data?.results ?? [])
          .map((item: { modelYear: string }) => (item.modelYear === "9999" ? null : item.modelYear))
          .filter(Boolean)
          .sort((a: string, b: string) => Number(b) - Number(a));
        setVehicleYears(years);
      })
      .catch(() => { })
      .finally(() => setYearsLoading(false));
  }, []);

  // ── Fetch makes when vehicleYear changes ──────────────────────────────────
  useEffect(() => {
    if (!formData.vehicleYear) {
      setVehicleMakes([]);
      setVehicleModels([]);
      return;
    }
    setMakesLoading(true);
    setVehicleMakes([]);
    setVehicleModels([]);
    fetch(
      `https://api.nhtsa.gov/products/vehicle/makes?modelYear=${formData.vehicleYear}&issueType=r`
    )
      .then((r) => r.json())
      .then((data) => {
        const makes: string[] = (data?.results ?? [])
          .map((item: { make: string }) => item.make)
          .filter(Boolean)
          .sort();
        setVehicleMakes(makes);
      })
      .catch(() => { })
      .finally(() => setMakesLoading(false));
  }, [formData.vehicleYear]);

  // ── Fetch models when vehicleMake changes ─────────────────────────────────
  useEffect(() => {
    if (!formData.vehicleYear || !formData.vehicleMake) {
      setVehicleModels([]);
      return;
    }
    setModelsLoading(true);
    setVehicleModels([]);
    fetch(
      `https://api.nhtsa.gov/products/vehicle/models?modelYear=${formData.vehicleYear}&make=${encodeURIComponent(formData.vehicleMake)}&issueType=r`
    )
      .then((r) => r.json())
      .then((data) => {
        const models: string[] = (data?.results ?? [])
          .map((item: { model: string }) => item.model)
          .filter(Boolean)
          .sort();
        setVehicleModels(models);
      })
      .catch(() => { })
      .finally(() => setModelsLoading(false));
  }, [formData.vehicleYear, formData.vehicleMake]);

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
      newData = [{ questionKey: "mainGoal", questionType: "options", answer: formData.mainGoal }];
    } else if (currentStep === 2) {
      newData = [{ questionKey: "currentlyInsured", questionType: "options", answer: formData.currentlyInsured }];
    } else if (currentStep === 3) {
      newData = [{ questionKey: "currentProvider", questionType: "options", answer: formData.currentProvider || "" }];
    } else if (currentStep === 4) {
      newData = [{ questionKey: "drivingRecord", questionType: "options", answer: formData.drivingRecord }];
    } else if (currentStep === 5) {
      newData = [{ questionKey: "vehicleYear", questionType: "select", answer: formData.vehicleYear }];
    } else if (currentStep === 6) {
      newData = [{ questionKey: "vehicleMake", questionType: "select", answer: formData.vehicleMake }];
    } else if (currentStep === 7) {
      newData = [{ questionKey: "vehicleModel", questionType: "input", answer: formData.vehicleModel }];
    } else if (currentStep === 8) {
      newData = [{ questionKey: "dob", questionType: "dob", answer: formData.dob ? true : false }];
    } else if (currentStep === 9) {
      newData = [{ questionKey: "zipCode", questionType: "input", answer: formData.zipcode ? true : false }];
    } else {
      newData = [
        { questionKey: "fname", questionType: "input", answer: formData.fname ? true : false },
        { questionKey: "lname", questionType: "input", answer: formData.lname ? true : false },
        { questionKey: "email", questionType: "email", answer: formData.email ? true : false },
        { questionKey: "phoneNumber", questionType: "phone", answer: formData.phoneNumber ? true : false },
      ];
    }

    const getNextStep = (step: number) => {
      if (step === 10) return "-";
      if (step === 2 && formData.currentlyInsured === "no") return "4";
      return `${step + 1}`;
    };

    const getPrevStep = (step: number) => {
      if (step === 1) return "-";
      if (step === 4 && formData.currentlyInsured === "no") return "2";
      return `${step - 1}`;
    };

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
      saveLocationWithZipcode(value);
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
      case 1: schema = quizSchema.pick({ mainGoal: true }); break;
      case 2: schema = quizSchema.pick({ currentlyInsured: true }); break;
      case 3: schema = quizSchema.pick({ currentProvider: true }); break;
      case 4: schema = quizSchema.pick({ drivingRecord: true }); break;
      case 5: schema = quizSchema.pick({ vehicleYear: true }); break;
      case 6: schema = quizSchema.pick({ vehicleMake: true }); break;
      case 7: schema = quizSchema.pick({ vehicleModel: true }); break;
      case 8: schema = quizSchema.pick({ dob: true }); break;
      case 9: schema = quizSchema.pick({ zipcode: true }); break;
      case 10: schema = quizSchema.pick({ fname: true, lname: true, email: true, phoneNumber: true }); break;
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
      if (currentStep === 2 && formData.currentlyInsured === "no") {
        setCurrentStep((prev) => prev + 2);
      } else {
        setCurrentStep((prev) => prev + 1);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e?.preventDefault();
    if (validateStep(10)) {
      openModal();
      const newJitsuData = handleJitsuData();
      sendJitsuEvent(newJitsuData);
      saveQuizModuleSubmission();
      await sendJitsuLeadSubmitEvent();
      pushLocalDataToDataLayer("Lead");

      const redirectUrl = mergeUrlWithParams(congratsUrl, searchParams) || congratsUrl;

      sendJitsuEvent([
        {
          questionKey: "CAR_INSURANCE_QUALIFIED",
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
          onChange={() => { }}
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

  function SearchableChipRadioGroup({
    name,
    options,
    value,
    onChange,
    placeholder = "Search...",
    subtitle,
    disabled = false,
  }: {
    name: string;
    options: { label: string; value: string }[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    subtitle?: string;
    disabled?: boolean;
  }) {
    const [searchTerm, setSearchTerm] = useState("");
    const listRef = useRef<HTMLDivElement>(null);
    const hasScrolledRef = useRef(false);

    const filteredOptions = disabled
      ? []
      : options.filter((o) =>
        o.label.toLowerCase().includes(searchTerm.toLowerCase())
      );

    useEffect(() => {
      // Auto-scroll to selected option, but only once on mount
      if (!hasScrolledRef.current && value && listRef.current && filteredOptions.length > 0) {
        // Wait briefly for smooth rendering transition
        setTimeout(() => {
          if (listRef.current) {
            const selectedRadio = listRef.current.querySelector('input[type="radio"]:checked');
            if (selectedRadio) {
              const labelEl = selectedRadio.closest('label');
              if (labelEl) {
                // Determine container offset and scroll
                const containerHeight = listRef.current.clientHeight;
                const elementTop = (labelEl as HTMLElement).offsetTop;
                const elementHeight = (labelEl as HTMLElement).offsetHeight;

                listRef.current.scrollTo({
                  top: elementTop - containerHeight / 2 + elementHeight / 2,
                  behavior: "smooth"
                });
                hasScrolledRef.current = true;
              }
            }
          }
        }, 100);
      }
    }, [value, filteredOptions.length]);

    return (
      <div className={`space-y-6 transition-opacity duration-200 ${disabled ? "opacity-40 pointer-events-none select-none" : ""}`}>
        {subtitle && (
          <p className="text-center text-gray-500 font-medium text-lg mb-2">{subtitle}</p>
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
              className="w-full bg-white border-2 border-gray-100 rounded-xl py-3 pl-12 pr-8 outline-none transition-all duration-200 text-lg text-[#1a1a1a] placeholder:text-gray-400 focus:border-[#077dff] focus:ring-1 focus:ring-[#077dff] disabled:cursor-not-allowed disabled:bg-gray-50"
              placeholder={placeholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              disabled={disabled || filteredOptions.length === 0}
            />
          </div>
        </div>
        {!disabled && (
          <div
            ref={listRef}
            className="relative max-h-[30vh] md:max-h-[30vh] overflow-y-auto grid grid-cols-1 gap-4 p-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-thumb]:rounded-full [scrollbar-width:thin]"
          >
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
        )}
        {!disabled && filteredOptions.length === 0 && searchTerm && (
          <div className="text-center py-10 text-gray-500 font-medium">
            No results found for &ldquo;{searchTerm}&rdquo;
          </div>
        )}
      </div>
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

          {/* ── Step 1: Main Goal ── */}
          {currentStep === 1 && (
            <div className="space-y-8" data-event="step_view" data-step="1">
              <div>
                <label className={labelCls}>
                  What is your main goal for car insurance today?
                </label>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { label: "Lower my current premium", value: "lower_premium" },
                    { label: "Insure a new vehicle", value: "new_vehicle" },
                    { label: "Buying my first policy", value: "first_policy" },
                  ].map((opt) => (
                    <ChipRadio
                      key={opt.value}
                      name="mainGoal"
                      value={opt.value}
                      selected={formData.mainGoal === opt.value}
                      onChange={(v) => {
                        updateFormData("mainGoal", v);
                        triggerAutoNext();
                      }}
                    >
                      {opt.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.mainGoal && (
                  <p className="text-red-500 text-sm mt-3">{errors.mainGoal}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 2: Currently Insured ── */}
          {currentStep === 2 && (
            <div className="space-y-8" data-event="step_view" data-step="2">
              <div>
                <label className={labelCls}>Are you currently insured?</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { label: "Yes", value: "yes" },
                    { label: "No", value: "no" },
                  ].map((opt) => (
                    <ChipRadio
                      key={opt.value}
                      name="currentlyInsured"
                      value={opt.value}
                      selected={formData.currentlyInsured === opt.value}
                      onChange={(v) => {
                        updateFormData("currentlyInsured", v);
                        triggerAutoNext();
                      }}
                    >
                      {opt.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.currentlyInsured && (
                  <p className="text-red-500 text-sm mt-3">{errors.currentlyInsured}</p>
                )}
              </div>

            </div>
          )}

          {/* ── Step 3: Current Provider ── */}
          {currentStep === 3 && (
            <div className="space-y-8" data-event="step_view" data-step="3">
              <div>
                <label className={labelCls}>
                  Who is your current provider?
                </label>
                <SearchableChipRadioGroup
                  name="currentProvider"
                  placeholder="Search insurer..."
                  value={formData.currentProvider}
                  onChange={(v) => {
                    updateFormData("currentProvider", v);
                    triggerAutoNext();
                  }}
                  options={AUTO_INSURANCE_CARRIERS.map(([label, value]) => ({ label, value }))}
                />
                {errors.currentProvider && (
                  <p className="text-red-500 text-sm mt-3">{errors.currentProvider}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 4: Driving Record ── */}
          {currentStep === 4 && (
            <div className="space-y-8" data-event="step_view" data-step="4">
              <div>
                <label className={labelCls}>
                  How would you describe your driving record over the last 3 years?
                </label>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { label: "Clean (No tickets / accidents)", value: "clean" },
                    { label: "1–2 minor tickets / fender benders", value: "minor" },
                    { label: "Multiple tickets / at-fault accident", value: "multiple" },
                    { label: "DUI / Suspension", value: "dui" },
                  ].map((opt) => (
                    <ChipRadio
                      key={opt.value}
                      name="drivingRecord"
                      value={opt.value}
                      selected={formData.drivingRecord === opt.value}
                      onChange={(v) => {
                        updateFormData("drivingRecord", v);
                        triggerAutoNext();
                      }}
                    >
                      {opt.label}
                    </ChipRadio>
                  ))}
                </div>
                {errors.drivingRecord && (
                  <p className="text-red-500 text-sm mt-3">{errors.drivingRecord}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 5: Vehicle Year ── */}
          {currentStep === 5 && (
            <div className="space-y-8" data-event="step_view" data-step="5">
              <label className={labelCls}>
                What is the Year of your primary vehicle?
              </label>

              {/* Year */}
              <div>
                <p className="text-base font-semibold text-gray-600 mb-2">Vehicle Year</p>
                {yearsLoading ? (
                  <div className="flex items-center justify-center py-8 text-gray-400 gap-2">
                    <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                    Loading years…
                  </div>
                ) : (
                  <SearchableChipRadioGroup
                    name="vehicleYear"
                    placeholder="Search year..."
                    value={formData.vehicleYear}
                    onChange={(v) => {
                      updateFormData("vehicleYear", v);
                      updateFormData("vehicleMake", "");
                      updateFormData("vehicleModel", "");
                      triggerAutoNext();
                    }}
                    options={vehicleYears.map((y) => ({ label: y, value: y }))}
                  />
                )}
                {errors.vehicleYear && (
                  <p className="text-red-500 text-sm mt-2">{errors.vehicleYear}</p>
                )}
              </div>

            </div>
          )}

          {/* ── Step 6: Vehicle Make ── */}
          {currentStep === 6 && (
            <div className="space-y-8" data-event="step_view" data-step="6">
              <label className={labelCls}>
                What is the Make of your primary vehicle?
              </label>

              {/* Make */}
              <div>
                <p className="text-base font-semibold text-gray-600 mb-2">Vehicle Make</p>
                {makesLoading && formData.vehicleYear ? (
                  <div className="flex items-center justify-center py-8 text-gray-400 gap-2">
                    <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                    Loading makes…
                  </div>
                ) : (
                  <SearchableChipRadioGroup
                    name="vehicleMake"
                    placeholder="Search make..."
                    value={formData.vehicleMake}
                    onChange={(v) => {
                      updateFormData("vehicleMake", v);
                      updateFormData("vehicleModel", "");
                      triggerAutoNext();
                    }}
                    options={vehicleMakes.map((m) => ({ label: m, value: m }))}
                    disabled={!formData.vehicleYear}
                  />
                )}
                {errors.vehicleMake && (
                  <p className="text-red-500 text-sm mt-2">{errors.vehicleMake}</p>
                )}
              </div>

            </div>
          )}

          {/* ── Step 7: Vehicle Model ── */}
          {currentStep === 7 && (
            <div className="space-y-8" data-event="step_view" data-step="7">
              <label className={labelCls}>
                What is the Model of your primary vehicle?
              </label>

              {/* Model */}
              <div>
                <p className="text-base font-semibold text-gray-600 mb-2">Vehicle Model</p>
                {modelsLoading && formData.vehicleMake ? (
                  <div className="flex items-center justify-center py-8 text-gray-400 gap-2">
                    <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                    Loading models…
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    <SearchableChipRadioGroup
                      name="vehicleModel"
                      placeholder="Search model..."
                      value={formData.vehicleModel}
                      onChange={(v) => {
                        updateFormData("vehicleModel", v);
                        triggerAutoNext();
                      }}
                      options={vehicleModels.map((m) => ({ label: m, value: m }))}
                      disabled={!formData.vehicleMake}
                    />
                  </div>
                )}
                {errors.vehicleModel && (
                  <p className="text-red-500 text-sm mt-2">{errors.vehicleModel}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 8: Date of Birth ── */}
          {currentStep === 8 && (
            <div className="space-y-8" data-event="step_view" data-step="8">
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

          {/* ── Step 9: ZIP Code / Parking Location ── */}
          {currentStep === 9 && (
            <div className="space-y-8" data-event="step_view" data-step="9">
              <div>
                <label className={labelCls}>
                  Where is this vehicle parked at night?
                </label>
                <p className="text-center text-gray-500 font-medium text-base mb-6">
                  Enter the ZIP code where the vehicle is primarily stored.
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

          {/* ── Step 10: Contact Details ── */}
          {currentStep === 10 && (
            <div className="space-y-8" data-event="step_view" data-step="10">
              <div className="text-center">
                <h2 className={labelCls}>
                  Great! We&apos;re searching for discounts.
                </h2>
                <p className="text-gray-500 font-medium text-base -mt-4 mb-2">
                  Who are we preparing these quotes for?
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
          <div className={`flex flex-col sm:flex-row justify-between items-center gap-4 ${currentStep < 7 ? "hidden" : ""}`}>
            {currentStep === 7 && !modelsLoading && formData.vehicleMake && vehicleModels.length === 0 && (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => prev - 1)}
                className="min-w-[120px] w-full sm:flex-1 bg-white flex items-center justify-center gap-2 px-4 py-3 lg:p-4 rounded-xl border-2 font-bold transition-all text-lg border-[#077dff] text-[#077dff] hover:bg-blue-50/50"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m15 18-6-6 6-6" />
                </svg>
                Back
              </button>
            )}

            {currentStep === 10 ? (
              <button
                className="bg-white min-w-[120px] w-full sm:flex-1 flex items-center justify-center gap-2 px-4 py-3 lg:p-4 rounded-xl border-2 border-[#077dff] text-[#077dff] font-bold hover:bg-blue-50/50 transition-all shadow-sm text-lg"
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
                className={`min-w-[120px] bg-white w-full sm:flex-1 flex items-center justify-center gap-2 px-4 py-3 lg:p-4 rounded-xl border-2 border-[#077dff] text-[#077dff] font-bold hover:bg-blue-50/50 transition-all shadow-sm text-lg ${currentStep === 7 && (modelsLoading || (vehicleModels && vehicleModels.length > 0)) ? "hidden" : ""}`}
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

          {/* ── TCPA Disclaimer (step 10 only) ── */}
          {currentStep === 10 && (
            <div className="mt-10 space-y-2">
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-brand-muted">
                <input type="hidden" id="leadid_tcpa_disclosure" />
                <label htmlFor="leadid_tcpa_disclosure" data-tf-element-role="consent-language">
                  <input type="hidden" data-tf-element-role="consent-opt-in" />
                  By clicking <strong>&apos;Submit&apos;</strong> immediately above, you are
                  agreeing by your electronic signature to give the{" "}
                  <strong>Clickdee LLC</strong>
                  {" "}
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
          Congratulations, We&apos;ve Found Quotes In Your Area!
        </h1>
        <div className="flex flex-col gap-2 items-center justify-center font-semibold">
          <p className="flex gap-1 items-start opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:0s]">
            <UserAvatar className="inline" width={30} height={30} />
            {formData.fname}&nbsp;{formData.lname}&nbsp;||&nbsp;Born On {formData.dob}
          </p>
          <p className="flex gap-1 items-center opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:1.6s]">
            <Find className="inline" width={20} height={20} />
            Progressive | Geico | State Farm | Allstate
          </p>
          <p className="flex gap-1 items-center opacity-0 animate-[fadeIn_1s_ease-in_forwards] [animation-delay:2.4s]">
            <Target className="inline" width={20} height={20} />
            Finding Best Auto Insurance Rates
          </p>
        </div>
      </Modal>
    </div>
  );
}
