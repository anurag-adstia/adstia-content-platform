/**
 * Utility to replace shortcodes in a string or nested object/array.
 * Supported shortcodes:
 * - {{day}}: Current day of the month (e.g., "17")
 * - {{month}}: Current month full name (e.g., "February")
 * - {{year}}: Current year (e.g., "2026")
 * - {{queryparams}}: Entire search params object as a string (if needed)
 * - {{[key]}}: Replaces with the value of the specific query parameter 'key'
 */

export function replaceShortcodes(data: any, searchParams: Record<string, string | string[] | undefined> = {}): any {
    const now = new Date();
    const replacements: Record<string, string> = {
        "{{day}}": now.getDate().toString(),
        "{{fullMonth}}": now.toLocaleString("en-US", { month: "long" }),
        "{{month}}": now.toLocaleString("en-US", { month: "2-digit" }),
        "{{year}}": now.getFullYear().toString(),
    };

    // Process query parameters for specific replacements like {{test}}
    Object.keys(searchParams).forEach((key) => {
        const value = searchParams[key];
        if (typeof value === "string") {
            replacements[`{{${key}}}`] = value;
        } else if (Array.isArray(value)) {
            replacements[`{{${key}}}`] = value.join(", ");
        }
    });

    const replaceInString = (str: string): string => {
        return str.replace(/\{\{(\w+)\}\}/g, (match) => {
            // Check predefined date shortcodes and query params (already in replacements)
            if (replacements[match] !== undefined) {
                return replacements[match];
            }

            // If no replacement found, return empty string as requested
            return "";
        });
    };

    const traverse = (item: any): any => {
        if (typeof item === "string") {
            return replaceInString(item);
        }
        if (Array.isArray(item)) {
            return item.map(traverse);
        }
        if (item !== null && typeof item === "object") {
            const newItem: any = {};
            for (const key in item) {
                if (Object.prototype.hasOwnProperty.call(item, key)) {
                    newItem[key] = traverse(item[key]);
                }
            }
            return newItem;
        }
        return item;
    };

    return traverse(data);
}
