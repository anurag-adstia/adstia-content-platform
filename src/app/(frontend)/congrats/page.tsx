'use client';

import { Suspense, useEffect, useState } from 'react';

interface QuizValues {
    fname?: string;
    zipcode?: string;
}

function CongratsContent() {
    const [quiz, setQuiz] = useState<QuizValues>({});
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem('quizValues');
        if (stored) {
            try { setQuiz(JSON.parse(stored)); } catch { /* ignore */ }
        }
        // Trigger entrance animation
        const t = setTimeout(() => setVisible(true), 50);
        return () => clearTimeout(t);
    }, []);

    const firstName = quiz.fname || 'User';

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-white px-4 py-12">
            <div
                className={`bg-white rounded-3xl shadow-xl shadow-blue-100 p-10 max-w-lg w-full flex flex-col items-center gap-6 text-center transition-all duration-500 ease-out ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                    }`}
            >
                {/* Checkmark icon with soft ring */}
                <div className="w-20 h-20 rounded-full bg-blue-50 flex items-center justify-center text-[#077dff]">
                    <svg className="w-[52px] h-[52px]" viewBox="0 0 52 52" fill="none">
                        <circle cx="26" cy="26" r="25" stroke="currentColor" strokeWidth="2" />
                        <path strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
                            d="M14 26l8 8 16-16" stroke="currentColor" />
                    </svg>
                </div>

                {/* Heading */}
                <div>
                    <h1 className="text-3xl font-extrabold text-[#09306a] leading-tight mb-2">
                        You&apos;re all set, {firstName}!
                    </h1>
                    <p className="text-base text-gray-500 leading-relaxed">
                        We&apos;ve matched you with top insurance providers in your area.
                    </p>
                </div>

                {/* Providers */}
                <div className="w-full">
                    <hr className="border-gray-100 mb-5" />
                    <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">
                        Comparing rates from
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                        {['Progressive', 'Geico', 'State Farm', 'Allstate', 'Liberty Mutual', 'Nationwide'].map((name) => (
                            <span
                                key={name}
                                className="text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-full px-4 py-1"
                            >
                                {name}
                            </span>
                        ))}
                    </div>
                </div>

                <p className="text-sm text-gray-400">
                    ⏳ An agent will connect you shortly&hellip;
                </p>

            </div>
        </div>
    );
}

export default function CongratsPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-white" />
        }>
            <CongratsContent />
        </Suspense>
    );
}
