import React from "react";

import { buildClasses } from "../../utils/class-names";

export type FButtonSize = "large" | "normal" | "small";
export type FButtonStyle = "default" | "muted";
export type FButtonType = "button" | "default" | "link" | "reset" | "submit";
export type FButtonVariant =
    "primary" |
    "secondary" |
    "success" |
    "info" |
    "warning" |
    "danger" |
    "light" |
    "dark" |
    "link" |
    "none" |
    "outline-primary" |
    "outline-secondary" |
    "outline-success" |
    "outline-info" |
    "outline-warning" |
    "outline-danger" |
    "outline-light" |
    "outline-dark";

interface IFButtonProps {
    /** The id on the button or link. */
    readonly id?: string;
    /** Bootstrap's own colours, or a muted take on them; defaults to default. */
    readonly buttonStyle?: FButtonStyle;
    /** Classes added after the button's own. */
    readonly className?: string;
    /** The id of what the button opens, for a screen reader (aria-controls). */
    readonly controls?: string;
    /** Whether the button can't be pressed; a link is marked aria-disabled and left out of the tab order; defaults to false. */
    readonly disabled?: boolean;
    /** Whether what the button opens is open, for a screen reader (aria-expanded). */
    readonly expanded?: boolean;
    /** The bootstrap icon beside the text, by its name without the `bi-` prefix, as `FIcon` takes it: `plus`, not `bi-plus`. */
    readonly icon?: string;
    /** Where the button goes, drawing it as a link; a "#" link acts as a button. */
    readonly link?: string;
    /** Whether the button keeps Bootstrap's shadow; defaults to true. */
    readonly shadow?: boolean;
    /** large, normal or small; defaults to normal. */
    readonly size?: FButtonSize;
    /** The text after the icon; children, when given, take the place of both. */
    readonly text?: string;
    /** button, submit, reset or link; defaults to a button, or a link when `link` is given. */
    readonly type?: FButtonType;
    /** Bootstrap's colour for it, or none for no colour of its own; defaults to primary. */
    readonly variant?: FButtonVariant;

    /** Called when the button is pressed. */
    onClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

function getButtonVisualClasses(buttonStyle: FButtonStyle, variant: FButtonVariant, size: FButtonSize, shadow: boolean): string {
    const classes = [
        "btn",
        size === "small" ? "btn-sm" : "",
        size === "large" ? "btn-lg" : "",
        shadow ? "" : "shadow-none"
    ];

    if (buttonStyle === "default") {
        if (variant !== "none") {
            classes.push(`btn-${variant}`);
        }
    }
    else {
        const hasOutline = variant.startsWith("outline");
        classes.push(hasOutline ? "btn-muted-outline" : "btn-muted");

        if (variant !== "link" && variant !== "none") {
            classes.push(`btn-muted-${variant}`);
        }
    }

    return buildClasses(...classes);
}

export default function FButton({
    id,
    buttonStyle = "default",
    type = "default",
    variant = "primary",
    size = "normal",
    icon,
    link,
    text,
    shadow = true,
    disabled = false,
    className,
    controls,
    expanded,
    children,
    onClick
}: React.PropsWithChildren<IFButtonProps>): React.JSX.Element {
    const content = children ?? (
        <>
            {icon && <i className={buildClasses("bi", `bi-${icon}`, text ? "pe-1" : "")} />}
            {text}
        </>
    );

    const resolvedType = type === "default" ? (link ? "link" : "button") : type;
    const visualClasses = getButtonVisualClasses(buttonStyle, variant, size, shadow);

    if (resolvedType === "link") {
        const href = link || "#";

        return (
            <a
                id={id}
                href={href}
                role={href[0] === "#" ? "button" : "link"}
                aria-disabled={disabled ? "true" : undefined}
                tabIndex={disabled ? -1 : undefined}
                className={buildClasses(visualClasses, disabled ? "disabled" : "", className)}
                onClick={onClick}
            >
                {content}
            </a>
        );
    }

    return (
        <button id={id} type={resolvedType as "button" | "reset" | "submit"} aria-controls={controls} aria-expanded={expanded} className={buildClasses(visualClasses, className)} disabled={disabled} onClick={onClick}>
            {content}
        </button>
    );
}
