import Tooltip from "bootstrap/js/dist/tooltip";
import React, { useEffect, useRef } from "react";

import { buildClasses } from "../../utils/class-names";

export type TooltipPlacement = "top" | "right" | "bottom" | "left";

interface IFTooltipProps {
    /** A class for its own element, so it can stand in for one the caller would draw anyway. */
    readonly className?: string;
    /** Content richer than a title, such as a list; read each time it opens, so it is always current. */
    readonly content?: React.ReactNode;
    /** How long a hover or focus waits before it opens, in milliseconds; defaults to 0, opening at once. */
    readonly delay?: number;
    /** The placement of the tooltip in relation to its child; defaults to top. */
    readonly placement?: TooltipPlacement;
    /** Keeps it closed while it sits inside a match, such as the wizard, which shows the same thing in place. */
    readonly suppressWithin?: string;
    /** The text that is displayed in the tooltip. */
    readonly title?: string;
    /** A class for the tooltip itself, beside `pe-none`. */
    readonly tooltipClassName?: string;
}

/** Defines the tooltip compoennt; with nothing to say, it is a plain element. */
export default function FTooltip({ className, content, delay = 0, placement = "top", suppressWithin, title, tooltipClassName, children }: React.PropsWithChildren<IFTooltipProps>): React.JSX.Element {
    const rootRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const hasContent = !!content;
    const hasTooltip = !!title || hasContent;

    useEffect(() => {
        const element = rootRef.current;
        if (!element || !hasTooltip) {
            return;
        }

        // content is read as it opens; a title is bootstrap's own, read once from the element
        const tooltip = new Tooltip(element, {
            animation: false,
            container: "body",
            customClass: buildClasses("pe-none", tooltipClassName),
            delay: { hide: 0, show: delay },
            ...(hasContent ? { html: true, title: () => contentRef.current?.innerHTML ?? "" } : {})
        });
        const suppress = (event: Event) => {
            if (suppressWithin && element.closest(suppressWithin)) {
                event.preventDefault();
            }
        };

        element.addEventListener("show.bs.tooltip", suppress);

        return () => {
            element.removeEventListener("show.bs.tooltip", suppress);
            tooltip.dispose();
        };
    }, [delay, hasContent, hasTooltip, suppressWithin, tooltipClassName]);

    return (
        <div
            ref={rootRef}
            className={className}
            data-bs-toggle={hasTooltip ? "tooltip" : undefined}
            data-bs-placement={hasTooltip ? placement : undefined}
            title={title}
        >
            {children}
            {hasContent && <div ref={contentRef} hidden>{content}</div>}
        </div>
    );
}
