import React, { memo } from "react";
import { useSectionCollection, ISectionCollectionBinding, FBorder, FLabel, FSection } from "@forms/core";

import { AdditionalPassengersSectionModel } from "../../models/narrative-page/additional-passengers-section";
import { PassengerRows } from "../passenger-rows";

interface IAdditionalPassengersSectionProps {
    /** Binds the four additional passenger rows to the form controller, supplying each row's current values and applying changes back to the form. */
    readonly binding: ISectionCollectionBinding<AdditionalPassengersSectionModel>;
}

/** Defines the additional passengers section of the narrative page, which takes the same columns as the person page's own passenger rows. */
export const AdditionalPassengersSection = memo(function AdditionalPassengersSection({ binding }: IAdditionalPassengersSectionProps): React.JSX.Element {
    const rows = useSectionCollection<AdditionalPassengersSectionModel>(binding).getSections<AdditionalPassengersSectionModel>().map((_, index) => binding.getSection(index));

    return (
        <FSection>
            <FBorder background="black" borderEdges={["top", "left", "right"]}>
                <FLabel fontSize="6" fontWeight="bold" textAlignment="center" textColor="white">ADDITIONAL PASSENGERS</FLabel>
            </FBorder>
            <PassengerRows canTypeUnitNumber rows={rows} />
        </FSection>
    );
});
