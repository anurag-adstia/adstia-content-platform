"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { storyblokEditable } from "@storyblok/react";
import { MULTIPLIERS, STATE_BASE_RATES, VERTICAL_CONFIG, CHART_BARS, INITIAL_FORM_STATE } from "@/data/insuranceRates";
import { getStateFromZip, getAgeMultiplier } from "@/utils/calculatorHelper";
import { InsuranceCalculatorProps, CalculatorFormState } from "@/types/calculator";
import { ChevronDown, ShieldIcon, ClockIcon, CheckIcon } from "@/icons";

export default function InsuranceCalculator({ blok, productType }: InsuranceCalculatorProps) {
    const [mounted, setMounted] = useState(false);
    const [showOptional, setShowOptional] = useState(false);
    const [formData, setFormData] = useState<CalculatorFormState>(INITIAL_FORM_STATE);

    const updateField = useCallback(<K extends keyof CalculatorFormState>(
        field: K,
        value: CalculatorFormState[K]
    ) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    }, []);

    const vertical = (blok.vertical || productType || "auto") as keyof typeof VERTICAL_CONFIG;
    const config = VERTICAL_CONFIG[vertical] || VERTICAL_CONFIG.auto;
    const isDark = blok.theme !== "light";

    useEffect(() => {
        setMounted(true);
    }, []);

    const detectedState = useMemo(() => getStateFromZip(formData.zipCode), [formData.zipCode]);

    const calculatedRate = useMemo(() => {
        const baseRate = detectedState ? (STATE_BASE_RATES[detectedState] || 155) : 155;
        const coverageOption = config.coverageOptions.find((c) => c.value === formData.coverage);
        const coverageFactor = coverageOption?.factor || 1.0;
        let rate = baseRate * coverageFactor;

        if (vertical === "auto") {
            if (formData.age) {
                const ageNum = parseInt(formData.age);
                if (!isNaN(ageNum) && ageNum >= 16 && ageNum <= 100) {
                    rate *= getAgeMultiplier(ageNum);
                }
            }
            rate *= MULTIPLIERS.credit[formData.creditScore as keyof typeof MULTIPLIERS.credit] || 1.0;
            rate *= formData.priorInsurance === "yes" ? MULTIPLIERS.priorInsurance.with : MULTIPLIERS.priorInsurance.without;
            rate *= formData.drivingRecord === "good" ? MULTIPLIERS.drivingRecord.good : MULTIPLIERS.drivingRecord.bad;
            if (formData.maritalStatus) rate *= formData.maritalStatus === "married" ? MULTIPLIERS.maritalStatus.married : MULTIPLIERS.maritalStatus.notMarried;
            if (formData.isHomeowner) rate *= formData.isHomeowner === "yes" ? MULTIPLIERS.homeowner.yes : MULTIPLIERS.homeowner.no;
            rate *= formData.vehicleCount === "multiple" ? MULTIPLIERS.vehicles.multiple : MULTIPLIERS.vehicles.single;
            rate *= formData.driverCount === "multi" ? MULTIPLIERS.drivers.multi : MULTIPLIERS.drivers.single;
        }

        return Math.round(rate);
    }, [formData, detectedState, vertical, config.coverageOptions]);

    const savingsData = useMemo(() => {
        const currentNum = parseInt(formData.currentPremium) || 0;
        const nationalAvg = 155;
        let percentLower: number;

        if (calculatedRate < nationalAvg * 0.7) percentLower = 20;
        else if (calculatedRate < nationalAvg) percentLower = 40;
        else if (calculatedRate < nationalAvg * 1.3) percentLower = 55;
        else percentLower = 72;

        const annualSavings = currentNum > calculatedRate ? (currentNum - calculatedRate) * 12 : Math.round(calculatedRate * 0.15 * 12);

        return {
            percentLower: percentLower.toFixed(1),
            annualSavings: Math.max(150, annualSavings),
        };
    }, [formData.currentPremium, calculatedRate]);

    const chartData = useMemo(() =>
        CHART_BARS.map((bar) => ({
            ...bar,
            isHighlight: Math.abs(bar.price - calculatedRate) <= 25,
        }))
        , [calculatedRate]);

    const ctaHref = blok.ctaUrl?.cached_url || blok.ctaUrl?.url || "/";

    if (!mounted) {
        return (
            <div {...storyblokEditable(blok)} className="mx-auto my-8 h-[500px] max-w-5xl animate-pulse rounded-3xl bg-gray-200" />
        );
    }

    return (
        <section {...storyblokEditable(blok)} className="py-8">
            {/* Header */}
            <div className="mx-auto max-w-5xl">
                <h2 className="text-3xl font-black tracking-tight text-[#09306a] md:text-4xl mb-2!">
                    {blok.title || config.title}
                </h2>
                {blok.subtitle && (
                    <p className="mt-1 text-lg text-gray-500 mb-8!">
                        {blok.subtitle}
                    </p>
                )}
            </div>
            <div
                className={`mx-auto pt-4 md:pt-0 max-w-5xl overflow-hidden rounded-3xl shadow-2xl ${isDark
                    ? "bg-gradient-to-br from-[#09306a] via-[#0a3d7f] to-[#0660c4]"
                    : "bg-white border border-gray-200"
                    }`}
            >

                {/* Main Grid */}
                <div className="grid md:grid-cols-2">
                    {/* Left: Form */}
                    <div className="p-6 md:p-10">
                        <div className="space-y-5">
                            {/* ZIP Code */}
                            <div>
                                <label className={`mb-1.5 block text-sm font-bold ${isDark ? "text-white" : "text-gray-700"}`}>
                                    ZIP Code
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        maxLength={5}
                                        inputMode="numeric"
                                        value={formData.zipCode}
                                        onChange={(e) => updateField("zipCode", e.target.value.replace(/\D/g, ""))}
                                        placeholder="Enter ZIP code"
                                        className={`w-full rounded-xl px-3 py-3 text-base md:px-4 md:py-4 md:text-lg font-semibold outline-none transition-all ${isDark
                                            ? "bg-white/10 text-white placeholder:text-white/40 border-2 border-white/20 focus:border-white/50"
                                            : "bg-gray-50 text-gray-900 placeholder:text-gray-400 border-2 border-gray-200 focus:border-[#0660c4]"
                                            }`}
                                    />
                                    {detectedState && (
                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-[#14e071] px-3 py-1 text-xs font-bold text-white shadow-lg">
                                            {detectedState}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Coverage Type */}
                            <div>
                                <label className={`mb-1.5 block text-xs md:text-sm font-bold ${isDark ? "text-white" : "text-gray-700"}`}>
                                    Coverage Type
                                </label>
                                <div className="relative">
                                    <select
                                        value={formData.coverage}
                                        onChange={(e) => updateField("coverage", e.target.value)}
                                        className={`w-full cursor-pointer appearance-none rounded-xl px-3 py-3 pr-12 text-base md:px-4 md:py-4 md:text-lg font-semibold outline-none transition-all ${isDark
                                            ? "bg-white/10 text-white border-2 border-white/20 focus:border-white/50"
                                            : "bg-gray-50 text-gray-900 border-2 border-gray-200 focus:border-[#0660c4]"
                                            }`}
                                    >
                                        {config.coverageOptions.map((option) => (
                                            <option key={option.value} value={option.value} className="text-gray-900">
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown
                                        className={`pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 ${isDark ? "text-white/60" : "text-gray-400"}`}
                                        viewBox="0 0 24 24"
                                    />
                                </div>
                            </div>

                            {/* Current Premium */}
                            <div>
                                <label className={`mb-1.5 block text-xs md:text-sm font-bold ${isDark ? "text-white" : "text-gray-700"}`}>
                                    Current Monthly Premium
                                </label>
                                <div className="relative">
                                    <span className={`absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-base md:text-lg font-bold ${isDark ? "text-white/60" : "text-gray-400"}`}>
                                        $
                                    </span>
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        value={formData.currentPremium}
                                        onChange={(e) => updateField("currentPremium", e.target.value)}
                                        placeholder="150"
                                        className={`w-full rounded-xl py-3 pl-8 pr-3 text-base md:py-4 md:pl-9 md:pr-4 md:text-lg font-semibold outline-none transition-all ${isDark
                                            ? "bg-white/10 text-white placeholder:text-white/40 border-2 border-white/20 focus:border-white/50"
                                            : "bg-gray-50 text-gray-900 placeholder:text-gray-400 border-2 border-gray-200 focus:border-[#0660c4]"
                                            }`}
                                    />
                                </div>
                            </div>

                            {/* Optional Info Toggle */}
                            <button
                                type="button"
                                onClick={() => setShowOptional(!showOptional)}
                                className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-3 text-sm md:px-4 md:py-3.5 font-bold transition-all ${isDark
                                    ? "border-white/30 text-white/80 hover:bg-white/5 hover:border-white/50"
                                    : "border-gray-300 text-gray-600 hover:bg-gray-50 hover:border-gray-400"
                                    }`}
                            >
                                <span className="text-base">⚙️</span>
                                Personalize for Better Accuracy
                                <ChevronDown
                                    className={`h-4 w-4 transition-transform ${showOptional ? "rotate-180" : ""}`}
                                    viewBox="0 0 24 24"
                                />
                            </button>

                            {/* Optional Fields */}
                            <div
                                className={`space-y-4 overflow-hidden transition-all duration-300 ${showOptional ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
                                    }`}
                            >
                                <div>
                                    <label className={`mb-1.5 block text-xs font-semibold ${isDark ? "text-white/70" : "text-gray-500"}`}>
                                        Driver's Age
                                    </label>
                                    <input
                                        type="number"
                                        min="16"
                                        max="100"
                                        value={formData.age}
                                        onChange={(e) => updateField("age", e.target.value)}
                                        placeholder="35"
                                        className={`w-full rounded-lg px-3 py-2.5 text-sm font-medium outline-none ${isDark
                                            ? "bg-white/10 text-white border border-white/20"
                                            : "bg-gray-50 text-gray-900 border border-gray-200"
                                            }`}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className={`mb-1.5 block text-xs font-semibold ${isDark ? "text-white/70" : "text-gray-500"}`}>
                                            Credit Score
                                        </label>
                                        <select
                                            value={formData.creditScore}
                                            onChange={(e) => updateField("creditScore", e.target.value)}
                                            className={`w-full cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium outline-none ${isDark
                                                ? "bg-white/10 text-white border border-white/20"
                                                : "bg-gray-50 text-gray-900 border border-gray-200"
                                                }`}
                                        >
                                            <option value="excellent" className="text-gray-900">Excellent (750+)</option>
                                            <option value="good" className="text-gray-900">Good (700-749)</option>
                                            <option value="average" className="text-gray-900">Average (650-699)</option>
                                            <option value="poor" className="text-gray-900">Poor (&lt;650)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className={`mb-1.5 block text-xs font-semibold ${isDark ? "text-white/70" : "text-gray-500"}`}>
                                            Driving Record
                                        </label>
                                        <select
                                            value={formData.drivingRecord}
                                            onChange={(e) => updateField("drivingRecord", e.target.value)}
                                            className={`w-full cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium outline-none ${isDark
                                                ? "bg-white/10 text-white border border-white/20"
                                                : "bg-gray-50 text-gray-900 border border-gray-200"
                                                }`}
                                        >
                                            <option value="good" className="text-gray-900">Clean / Good</option>
                                            <option value="bad" className="text-gray-900">Accidents / Violations</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className={`mb-1.5 block text-xs font-semibold ${isDark ? "text-white/70" : "text-gray-500"}`}>
                                            Currently Insured?
                                        </label>
                                        <select
                                            value={formData.priorInsurance}
                                            onChange={(e) => updateField("priorInsurance", e.target.value)}
                                            className={`w-full cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium outline-none ${isDark
                                                ? "bg-white/10 text-white border border-white/20"
                                                : "bg-gray-50 text-gray-900 border border-gray-200"
                                                }`}
                                        >
                                            <option value="yes" className="text-gray-900">Yes</option>
                                            <option value="no" className="text-gray-900">No</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className={`mb-1.5 block text-xs font-semibold ${isDark ? "text-white/70" : "text-gray-500"}`}>
                                            Homeowner?
                                        </label>
                                        <select
                                            value={formData.isHomeowner}
                                            onChange={(e) => updateField("isHomeowner", e.target.value)}
                                            className={`w-full cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium outline-none ${isDark
                                                ? "bg-white/10 text-white border border-white/20"
                                                : "bg-gray-50 text-gray-900 border border-gray-200"
                                                }`}
                                        >
                                            <option value="" className="text-gray-900">Select...</option>
                                            <option value="yes" className="text-gray-900">Yes</option>
                                            <option value="no" className="text-gray-900">No / Renter</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className={`mb-1.5 block text-xs font-semibold ${isDark ? "text-white/70" : "text-gray-500"}`}>
                                            Vehicles
                                        </label>
                                        <select
                                            value={formData.vehicleCount}
                                            onChange={(e) => updateField("vehicleCount", e.target.value)}
                                            className={`w-full cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium outline-none ${isDark
                                                ? "bg-white/10 text-white border border-white/20"
                                                : "bg-gray-50 text-gray-900 border border-gray-200"
                                                }`}
                                        >
                                            <option value="single" className="text-gray-900">1 Vehicle</option>
                                            <option value="multiple" className="text-gray-900">2+ Vehicles</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className={`mb-1.5 block text-xs font-semibold ${isDark ? "text-white/70" : "text-gray-500"}`}>
                                            Drivers
                                        </label>
                                        <select
                                            value={formData.driverCount}
                                            onChange={(e) => updateField("driverCount", e.target.value)}
                                            className={`w-full cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium outline-none ${isDark
                                                ? "bg-white/10 text-white border border-white/20"
                                                : "bg-gray-50 text-gray-900 border border-gray-200"
                                                }`}
                                        >
                                            <option value="single" className="text-gray-900">1 Driver</option>
                                            <option value="multi" className="text-gray-900">2+ Drivers</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right: Results */}
                    <div
                        className={`flex flex-col p-6 md:p-10 ${isDark ? "bg-[#071d3d]/50" : "bg-gradient-to-br from-blue-50 to-indigo-50"
                            }`}
                    >
                        {/* Estimated Rate Card */}
                        <div
                            className={`mb-4 md:mb-6 rounded-2xl p-4 md:p-6 text-center shadow-lg ${isDark ? "bg-white/10 backdrop-blur-sm" : "bg-white"
                                }`}
                        >
                            <p className={`mb-1 text-xs md:text-sm font-bold uppercase tracking-widest ${isDark ? "text-[#14e071]" : "text-[#0660c4]"}`}>
                                Estimated Rate
                            </p>
                            <div className="flex items-baseline justify-center gap-1">
                                <span className={`text-4xl md:text-6xl font-black ${isDark ? "text-white" : "text-[#09306a]"}`}>
                                    ${calculatedRate}
                                </span>
                                <span className={`text-base md:text-xl font-semibold ${isDark ? "text-white/60" : "text-gray-400"}`}>/mo</span>
                            </div>
                            {detectedState && (
                                <p className={`mt-3 text-sm ${isDark ? "text-white/50" : "text-gray-400"}`}>
                                    Based on average {detectedState} rates
                                </p>
                            )}
                        </div>

                        {/* Chart */}
                        {blok.showChart !== false && (
                            <div className="mb-6 flex-1">
                                <p className={`mb-4 text-center text-xs font-bold uppercase tracking-widest ${isDark ? "text-white/50" : "text-gray-400"}`}>
                                    Rate Distribution
                                </p>
                                <div className="flex h-28 items-end justify-between gap-1 rounded-xl bg-black/10 p-3">
                                    {chartData.map((bar, index) => (
                                        <div
                                            key={index}
                                            className="relative flex-1"
                                            style={{ height: `${bar.height}%` }}
                                        >
                                            <div
                                                className={`absolute inset-0 rounded-t transition-all duration-300 ${bar.isHighlight
                                                    ? "bg-[#14e071] shadow-lg shadow-[#14e071]/30"
                                                    : isDark
                                                        ? "bg-white/30 hover:bg-white/50"
                                                        : "bg-[#0660c4]/60 hover:bg-[#0660c4]/80"
                                                    }`}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <div className={`mt-2 flex justify-between text-xs font-medium ${isDark ? "text-white/40" : "text-gray-400"}`}>
                                    <span>$50</span>
                                    <span>$175</span>
                                    <span>$325</span>
                                </div>
                            </div>
                        )}

                        {/* Savings Info */}
                        <div className={`mb-4 md:mb-6 text-center ${isDark ? "text-white/80" : "text-gray-600"}`}>
                            <p className="text-sm md:text-base">
                                <span className="font-bold text-[#14e071]">{savingsData.percentLower}%</span> of similar drivers pay less.
                            </p>
                            <p className="mt-1 text-sm md:text-base">
                                Save up to <span className={`font-bold ${isDark ? "text-white" : "text-gray-900"}`}>${savingsData.annualSavings.toLocaleString()}</span>/year by comparing!
                            </p>
                        </div>

                        {/* CTA Button */}
                        <a
                            href={ctaHref}
                            className="block w-full rounded-full bg-[#14e071] px-5 py-3 text-base md:px-6 md:py-4 md:text-lg text-center font-bold text-white shadow-lg shadow-[#14e071]/30 transition-all hover:bg-[#12c764] hover:scale-[1.02] hover:shadow-xl active:scale-[0.98]"
                            data-cta="get-quote"
                        >
                            {blok.ctaText || "See My Quotes →"}
                        </a>

                        {/* Trust Indicators */}
                        <div className={`mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium ${isDark ? "text-white/50" : "text-gray-400"}`}>
                            <span className="flex items-center gap-1.5">
                                <ShieldIcon />
                                Secure & Private
                            </span>
                            <span className="flex items-center gap-1.5">
                                <ClockIcon />
                                2 Min Quote
                            </span>
                            <span className="flex items-center gap-1.5">
                                <CheckIcon />
                                No Obligation
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
