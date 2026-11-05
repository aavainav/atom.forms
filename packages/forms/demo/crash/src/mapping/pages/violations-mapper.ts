import { FieldMapper, FormValues, SectionCollection } from "@forms/core";

import { ViolationsSectionModel } from "../../models/unit-page/violations-section";
import { IDemoCrashViolationData } from "../demo-crash-data";

/** Maps a unit page's violation rows to and from their records; every edition's unit page mapper hands its rows here. */
export class ViolationsMapper extends FieldMapper {
    public extract(rows: SectionCollection<ViolationsSectionModel>): Array<IDemoCrashViolationData> {
        return rows.getSections<ViolationsSectionModel>().map(row => {
            const data: FormValues<IDemoCrashViolationData> = {};

            this.read(data, "charge", row.getCharge());
            this.read(data, "statute", row.getStatute());

            return data;
        });
    }

    public populate(rows: SectionCollection<ViolationsSectionModel>, data: ReadonlyArray<IDemoCrashViolationData> = []): SectionCollection<ViolationsSectionModel> {
        return data.reduce((updated, record, index) => {
            const row = updated.getSections<ViolationsSectionModel>()[index];
            return row ? updated.replace(index, this.write(this.write(row, row.charge, record, "charge"), row.statute, record, "statute")) : updated;
        }, rows);
    }
}
