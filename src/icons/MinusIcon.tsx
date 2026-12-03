import { SVGProps } from "react";

export default function MinusIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="15"
            height="15"
            viewBox="0 0 15 15"
            fill="none"
            {...props}
        >
            <g clipPath="url(#clip0_minus)">
                <path
                    d="M11.0184 3.38135L3.38162 11.0181"
                    stroke="#087DFE"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M11.0184 11.0181L3.38165 3.38135"
                    stroke="#087DFE"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </g>
            <defs>
                <clipPath id="clip0_minus">
                    <rect width="14.4" height="14.4" fill="white" />
                </clipPath>
            </defs>
        </svg>
    );
}
