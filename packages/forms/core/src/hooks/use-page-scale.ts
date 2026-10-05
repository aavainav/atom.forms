import { useLayoutEffect, useRef, useState } from "react";

/** The narrowest a page is ever shrunk to automatically; a container narrower than this scrolls instead of the page shrinking further. */
const minScale = 0.7;

/** The factor a page is scaled by to fit its container, between `minScale` and 1, measured from its natural width on every resize. */
export function usePageScale(pageRef: React.RefObject<HTMLElement | null>): number {
    const [scale, setScale] = useState(1);
    const appliedScale = useRef(1);

    useLayoutEffect(() => {
        const page = pageRef.current;
        const container = page?.parentElement;

        if (!page || !container) {
            return;
        }

        const measure = (): void => {
            const containerWidth = container.clientWidth;
            const naturalWidth = page.offsetWidth / appliedScale.current;

            if (containerWidth === 0 || naturalWidth === 0) {
                return;
            }

            const next = Math.min(Math.max(containerWidth / naturalWidth, minScale), 1);

            appliedScale.current = next;
            setScale(next);
        };

        measure();

        if (typeof ResizeObserver === "undefined") {
            return;
        }

        const observer = new ResizeObserver(measure);
        observer.observe(container);

        return () => observer.disconnect();
    }, [pageRef]);

    return scale;
}
