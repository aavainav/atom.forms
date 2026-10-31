import React from "react";

import { buildClasses } from "../../utils/class-names";

export type FBannerVariant = "danger" | "info" | "warning";

interface IFBannerProps {
    /** What can be done about it, such as a Try again button; defaults to none. */
    readonly action?: React.ReactNode;
    /** How it is coloured, by how much it matters. */
    readonly variant: FBannerVariant;
}

/** A message across the form that stays for as long as what it says holds; it can't be dismissed. */
export default function FBanner({ action, variant, children }: React.PropsWithChildren<IFBannerProps>): React.JSX.Element {
    return (
        <div className={buildClasses("f-banner", `f-banner--${variant}`, "alert", `alert-${variant}`)} role="status">
            <div className="f-banner__message">{children}</div>
            {action && <div className="f-banner__action">{action}</div>}
        </div>
    );
}
