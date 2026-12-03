const getVerticalName = (verticalContext: string) => {
    switch (verticalContext) {
        case "auto":
            return "Auto Insurance";
        case "home":
            return "Home Insurance";
        case "life":
            return "Life Insurance";
        default:
            return `${verticalContext.charAt(0).toUpperCase() + verticalContext.slice(1)} Insurance`;
    }
}

export default getVerticalName;
