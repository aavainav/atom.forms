import React from "react";

import { ISectionBinding, ISectionCollectionBinding } from "../../controllers/form-controller";

interface IFSectionProps {
    /** The section it draws, which marks it, so the wizard layout can show it alone. */
    readonly binding?: ISectionBinding | ISectionCollectionBinding;
}

/** A section of a page. */
export default function FSection({ binding, children }: React.PropsWithChildren<IFSectionProps>): React.JSX.Element {
    return <div className="f-section" data-section-id={binding?.sectionDefinition.id}>{children}</div>;
}
