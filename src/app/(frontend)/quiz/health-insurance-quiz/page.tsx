'use client';

import { HealthInsuranceQuiz } from "@/components/quiz/HealthInsuranceQuiz";
import { Suspense, useEffect, useState } from "react";

function QuizContent() {
    return <HealthInsuranceQuiz />;
}

export default function QuizPage() {
    const LEAD_ID = process.env.NEXT_PUBLIC_LEAD_ID;
    const [host, setHost] = useState("");

    useEffect(() => {
        if (typeof window !== "undefined") {
            setHost(window.location.host);
        }

        setTimeout(async () => {
            const userAgent = navigator.userAgent;
            const quizValues = JSON.parse(localStorage.getItem("quizValues") || "{}");

            // Always update localStorage with userAgent
            localStorage.setItem(
                "quizValues",
                JSON.stringify({ ...quizValues, userAgent })
            );
        }, 2000);
    }, []);

    return (
        <div className="custom-quiz min-h-screen">
            <script
                id="LeadIdscript_campaign"
                src={`//create.lidstatic.com/campaign/${LEAD_ID}.js`}
                async
            />

            <main className="pt-20">
                <Suspense
                    fallback={
                        <div className="flex justify-center items-center h-64">
                            Loading...
                        </div>
                    }
                >
                    <QuizContent />
                </Suspense>
            </main>
        </div>
    );
}
