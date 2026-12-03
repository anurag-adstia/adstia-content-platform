import { SVGProps } from "react";

export default function ConIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            className="mt-[2px] h-5 w-5 shrink-0 text-red-600"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
            {...props}
        >
            <path
                d="M9.58333 0C14.8829 0 19.1667 4.28375 19.1667 9.58333C19.1667 14.8829 14.8829 19.1667 9.58333 19.1667C4.28375 19.1667 0 14.8829 0 9.58333C0 4.28375 4.28375 0 9.58333 0ZM13.0238 4.79167L9.58333 8.23208L6.14292 4.79167L4.79167 6.14292L8.23208 9.58333L4.79167 13.0238L6.14292 14.375L9.58333 10.9346L13.0238 14.375L14.375 13.0238L10.9346 9.58333L14.375 6.14292L13.0238 4.79167Z"
                fill="#C01818"
            />
        </svg>
    );
}
