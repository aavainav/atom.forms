import { IPopulateData, FormMapper } from "@forms/core";

import { CollisionPageMapper } from "../../../mapping/pages/collision-page-mapper";
import { NarrativePageMapper } from "../../../mapping/pages/narrative-page-mapper";
import { PersonPageMapper } from "../../../mapping/pages/person-page-mapper";
import { CollisionPageModel } from "../../../models/collision-page/collision-page";
import { NarrativePageModel } from "../../../models/narrative-page/narrative-page";
import { PersonPageModel } from "../../../models/person-page/person-page";
import { UnitPageModel } from "../../../models/unit-page/unit-page";
import { DemoCrashFormModel } from "../models/demo-crash-form";
import { IDemoCrashData } from "./demo-crash-data";
import { UnitPageMapper } from "./unit-page-mapper";

/** Maps Rev. 10/2026 of the demo crash report to and from its data contract: the base's page mappers, and its own for the unit page. */
export class DemoCrashMapper extends FormMapper<DemoCrashFormModel, IDemoCrashData> {
    private readonly collision = new CollisionPageMapper();
    private readonly narrative = new NarrativePageMapper();
    private readonly person = new PersonPageMapper();
    private readonly unit = new UnitPageMapper();

    /** Returns the report's current values as its data contract. */
    public extract(form: DemoCrashFormModel): IDemoCrashData {
        return {
            ...this.collision.extract(form.getCollisionPage()),
            ...this.narrative.extract(form.getNarrativePage()),
            persons: form.getPersonPages().map(page => this.person.extract(page)),
            units: form.getUnitPages().map(page => this.unit.extract(page))
        };
    }

    /** Returns a new form with the data applied, adding person and unit pages as needed; a page beyond the data is left alone. */
    public async populate(form: DemoCrashFormModel, { data, readOnlyFields }: IPopulateData<IDemoCrashData>): Promise<DemoCrashFormModel> {
        const persons = data.persons ?? [];
        const units = data.units ?? [];

        // a mapper creates its pages itself, so the pairs a record lists are added here rather than through the controller
        const paged = await (await form.ensurePageCount(form.personPage, persons.length)).ensurePageCount(form.unitPage, units.length);

        return paged
            .mapPages(paged.collisionPage, (page: CollisionPageModel) => this.collision.populate(page, data, readOnlyFields))
            .mapPages(paged.narrativePage, (page: NarrativePageModel) => this.narrative.populate(page, data, readOnlyFields))
            .mapPages(paged.personPage, (page: PersonPageModel, index) => index < persons.length ? this.person.populate(page, persons[index]) : page)
            .mapPages(paged.unitPage, (page: UnitPageModel, index) => index < units.length ? this.unit.populate(page, units[index]) : page);
    }
}
