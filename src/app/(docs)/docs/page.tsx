"use client";

import { useEffect, useRef } from "react";
import "swagger-ui-dist/swagger-ui.css";

export default function DocsPage() {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;

        import("swagger-ui-dist/swagger-ui-bundle.js").then((mod) => {
            if (cancelled || !containerRef.current) return;
            const SwaggerUIBundle = mod.default;
            SwaggerUIBundle({
                url: "/api/docs",
                domNode: containerRef.current,
            });
        });

        return () => {
            cancelled = true;
        };
    }, []);

    return <div ref={containerRef} />;
}
