import { CitationForm } from "../../src/models/citation-form";
import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";

/** A real citation, so its additional pages lock as every citation's do: one charge page that repeats, the stop shared across them and the charge its own. */
export class LockingCitationForm extends CitationForm<any> {
    public setDateOfViolation(): this { return this; }
    public setIssuedDate(): this { return this; }
    public setIssuedTime(): this { return this; }
    public setTicketNumber(): this { return this; }
    public setTimeOfViolation(): this { return this; }
}

export class LockingPage extends PageModel { }
export class StopSection extends SectionModel { }
export class OwnChargeSection extends SectionModel { }

export const lockingForm = DefinitionFactory.form("test-locking-citation", LockingCitationForm, {});
export const lockingPage = DefinitionFactory.page("charge", lockingForm, LockingPage, { isRepeating: true });
export const stopSection = DefinitionFactory.section("stop", lockingPage, StopSection, { isShared: true });
export const ownChargeSection = DefinitionFactory.section("charge", lockingPage, OwnChargeSection);

export const stopFields = defineFields(stopSection, {
    firstName: { label: "First name", ctor: StringFieldModel }
});

export const ownChargeFields = defineFields(ownChargeSection, {
    offense: { label: "Offense", ctor: StringFieldModel }
});

/** A fresh citation with its first page. */
export function createLockingForm(): Promise<LockingCitationForm> {
    return new LockingCitationForm().initialize();
}
