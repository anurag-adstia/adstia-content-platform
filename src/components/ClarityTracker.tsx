'use client';

import { LOCAL_STORAGE_USER_ID_KEY, SESSION_STORAGE_SESSION_ID_KEY } from "@/constants";
import { useEffect } from "react";


const ClarityTracker = () => {
    useEffect(() => {
        setTimeout(() => {
            window?.clarity("identify",
                localStorage.getItem(LOCAL_STORAGE_USER_ID_KEY),
                sessionStorage.getItem(SESSION_STORAGE_SESSION_ID_KEY)
            );
        }, 300)
    }, []);
    return null;
}

export default ClarityTracker