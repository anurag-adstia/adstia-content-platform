"use client";

import { useEffect } from 'react';

interface JsonSchemaProps {
    schemaJson: object;
    id?: string;
}

const JsonSchema = ({ schemaJson, id = 'json-ld-schema' }: JsonSchemaProps) => {
    useEffect(() => {
        // Remove existing script with same id to prevent duplicates
        const existingScript = document.getElementById(id);
        if (existingScript) {
            existingScript.remove();
        }

        // Create and append the script to head
        const script = document.createElement('script');
        script.id = id;
        script.type = 'application/ld+json';
        script.textContent = JSON.stringify(schemaJson);
        document.head.appendChild(script);

        // Cleanup on unmount
        return () => {
            const scriptToRemove = document.getElementById(id);
            if (scriptToRemove) {
                scriptToRemove.remove();
            }
        };
    }, [schemaJson, id]);

    // This component doesn't render anything visible
    return null;
};

export default JsonSchema;