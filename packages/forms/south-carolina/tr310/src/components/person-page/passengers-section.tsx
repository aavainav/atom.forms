import React, { memo } from "react";
import { useSectionCollection, ISectionCollectionBinding, FBorder, FLabel, FSection } from "@forms/core";

import { PassengersSectionModel } from "../../models/person-page/passengers-section";
import { PassengerRows } from "../passenger-rows";

interface IPassengersSectionProps {
    /** Binds the four passenger rows to the form controller, supplying each row's current values and applying changes back to the form. */
    readonly binding: ISectionCollectionBinding<PassengersSectionModel>;
}

/** Defines the passengers section of the person page; a fifth passenger goes on the narrative page's additional passengers. */
export const PassengersSection = memo(function PassengersSection({ binding }: IPassengersSectionProps): React.JSX.Element {
    const rows = useSectionCollection<PassengersSectionModel>(binding).getSections<PassengersSectionModel>().map((_, index) => binding.getSection(index));

    return (
        <FSection>
            <FBorder background="black" borderEdges={["top", "left", "right"]}>
                <FLabel fontSize="6" fontWeight="bold" textAlignment="center" textColor="white">PASSENGERS</FLabel>
            </FBorder>
            <PassengerRows rows={rows} />
        </FSection>
    );
});
