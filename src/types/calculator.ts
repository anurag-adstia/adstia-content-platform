export interface InsuranceCalculatorProps {
    blok: {
        _uid: string;
        component: string;
        title?: string;
        subtitle?: string;
        ctaText?: string;
        ctaUrl?: { cached_url?: string; url?: string };
        vertical?: "auto" | "home" | "life" | "health";
        showChart?: boolean;
        theme?: "light" | "dark";
        carrierLogos?: Array<{ filename: string; alt?: string }>;
    };
    productType?: string;
}

export interface CalculatorFormState {
    zipCode: string;
    coverage: string;
    currentPremium: string;
    age: string;
    creditScore: string;
    priorInsurance: string;
    drivingRecord: string;
    maritalStatus: string;
    isHomeowner: string;
    vehicleCount: string;
    driverCount: string;
}
