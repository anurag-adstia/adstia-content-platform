"use client";

import { cn } from "@/lib/quiz/utils";
import React from "react";

interface OutlinedInputProps extends React.ComponentProps<"input"> {
  label?: string;
  icon?: React.ReactNode;
}

const OutlinedInput = React.forwardRef<HTMLInputElement, OutlinedInputProps>(
  ({ id, className, type, label, icon, ...props }, ref) => {
    return (
      <div className="relative w-full group">
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-6 text-gray-400">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={id}
            type={type}
            className={cn(
              "w-full bg-white border-2 border-gray-100 rounded-xl py-3 md:py-4 outline-none transition-all duration-200 text-lg font-medium text-[#1a1a1a] placeholder:text-gray-400",
              icon ? "pl-8 pr-4" : "px-4",
              "focus:border-[#077dff] focus:ring-1 focus:ring-[#077dff]",
              className
            )}
            {...props}
          />
        </div>
        {label && (
          <label
            htmlFor={id}
            className="block text-sm font-bold text-gray-500 mt-2 ml-6 transition-all group-focus-within:text-[#077dff]"
          >
            {label}
          </label>
        )}
      </div>
    );
  }
);

export default OutlinedInput;
