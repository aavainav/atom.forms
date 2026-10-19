import React from "react";

import { FormLayout } from "../../controllers/layout-controller";

interface IFShowInProps {
    /** The layout its content shows in; the other leaves it out. */
    readonly layout: FormLayout;
}

/** Shows its content in one layout only: the paper form's heading boxes on paper, say, or a hint meant for the wizard. */
export default function FShowIn({ layout, children }: React.PropsWithChildren<IFShowInProps>): React.JSX.Element {
    return <div className={`f-show-in f-show-in--${layout}`}>{children}</div>;
}
