import { FormModel, PageModel, SectionDefinition } from "@forms/core";
import { DemoCitationFormSchema } from "../demo-citation-schema";
import { CourtSectionModel } from "./court-section";

export interface INoticePage {
}

export interface INoticePageModel extends INoticePage {
}

/** The demo citation's notice page, once per citation: what the violator must do, and the court they answer to. */
export class NoticePageModel extends PageModel implements INoticePageModel {
    private schema: DemoCitationFormSchema = FormModel.getSchema<DemoCitationFormSchema>(NoticePageModel);

    public readonly courtSection: SectionDefinition<CourtSectionModel> = this.schema.courtSection;

    public getCourtSection(): CourtSectionModel { return this.get<CourtSectionModel>(this.courtSection); }
}
