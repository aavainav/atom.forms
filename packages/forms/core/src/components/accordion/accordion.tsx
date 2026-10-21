import React from "react";

import { buildClasses } from "../../utils/class-names";

import { FIcon } from "../icon";

interface IFAccordionProps {
    /** Buttons beside the heading, outside the toggle, such as Edit. */
    readonly actions?: React.ReactNode;
    /** The title in its toggle. */
    readonly heading: string;
    /** The toggle's id; its body is `${id}-body`. */
    readonly id: string;
    /** Whether its body shows; its caller holds it. */
    readonly isOpen: boolean;
    /** A few words on what it holds, for when it is closed. */
    readonly summary?: string;

    /** Asks for it to be opened or closed, with the state wanted. */
    onToggle(isOpen: boolean): void;
}

/** A card whose heading opens and closes it, controlled by its caller; its body is drawn only while it is open. */
export default function FAccordion({ actions, heading, id, isOpen, summary, onToggle, children }: React.PropsWithChildren<IFAccordionProps>): React.JSX.Element {
    return (
        <div className={buildClasses("f-accordion", isOpen ? "f-accordion--open" : "")}>
            <div className="f-accordion__header">
                <button aria-controls={isOpen ? `${id}-body` : undefined} aria-expanded={isOpen} className="f-accordion__toggle" id={id} type="button" onClick={() => onToggle(!isOpen)}>
                    <FIcon icon={isOpen ? "chevron-down" : "chevron-right"} />
                    <span className="f-accordion__heading">{heading}</span>
                    {summary && <span className="f-accordion__summary">{summary}</span>}
                </button>
                {actions && <div className="f-accordion__actions">{actions}</div>}
            </div>
            {isOpen && <div className="f-accordion__body" id={`${id}-body`}>{children}</div>}
        </div>
    );
}
