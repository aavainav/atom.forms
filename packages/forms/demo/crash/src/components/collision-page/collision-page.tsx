import React from "react";
import { IPageBinding } from "@forms/core";

import { CollisionPageModel } from "../../models/collision-page/collision-page";
import { CollisionSection } from "./collision-section";
import { ConditionsSection } from "./conditions-section";
import { HeaderSection } from "./header-section";
import { OfficerSection } from "./officer-section";

interface ICollisionPageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<CollisionPageModel>;
}

/** The demo crash report's collision page. */
export default function CollisionPage({ binding }: ICollisionPageProps): React.JSX.Element {
    const page = binding.get();

    return (
        <>
            <HeaderSection binding={binding.getSection(page.headerSection)} />
            <CollisionSection binding={binding.getSection(page.collisionSection)} />
            <ConditionsSection binding={binding.getSection(page.conditionsSection)} />
            <OfficerSection binding={binding.getSection(page.officerSection)} />
        </>
    );
}
