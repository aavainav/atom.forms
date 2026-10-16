import React from "react";
import { IPageBinding, FBorder, FLabel, FSection } from "@forms/core";

import { NoticePageModel } from "../../models/notice-page/notice-page";
import { CourtSection } from "./court-section";

interface INoticePageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<NoticePageModel>;
}

/** The notice handed to the violator: what they must do, and the court they answer to. */
export default function NoticePage({ binding }: INoticePageProps): React.JSX.Element {
    const page = binding.get();

    return (
        <>
            <FSection>
                <FBorder borderEdges={["top", "left", "right"]} padding={16}>
                    <FLabel fontSize="5" textAlignment="center"><span className="fw-bold">NOTICE</span></FLabel>
                    <p className="mb-2">
                        You are charged with the violations on this citation. Pay the fines shown before the court date,
                        or appear before the court below on that date.
                    </p>
                    <p className="mb-0">Failing to do either may suspend your license.</p>
                </FBorder>
            </FSection>
            <CourtSection binding={binding.getSection(page.courtSection)} />
        </>
    );
}
