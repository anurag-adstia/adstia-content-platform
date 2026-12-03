import { MULTIPLIERS, ZIP_TO_STATE } from "@/data/insuranceRates";

export function getStateFromZip(zip: string): string | null {
    if (zip.length < 3) return null;
    const prefix = zip.substring(0, 3);
    return ZIP_TO_STATE[prefix] || null;
}

export function getAgeMultiplier(age: number): number {
    if (age < 21) return MULTIPLIERS.age.lessThan21;
    if (age <= 24) return MULTIPLIERS.age.age21to24;
    if (age <= 29) return MULTIPLIERS.age.age25to29;
    if (age <= 49) return MULTIPLIERS.age.age30to49;
    if (age <= 69) return MULTIPLIERS.age.age50to69;
    if (age <= 79) return MULTIPLIERS.age.age70to79;
    return MULTIPLIERS.age.greaterThan79;
}
