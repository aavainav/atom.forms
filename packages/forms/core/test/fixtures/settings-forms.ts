import { CitationForm } from "../../src/models/citation-form";
import { DefinitionFactory } from "../../src/models/definition-factory";
import { WarningForm } from "../../src/models/warning-form";

/** A citation and a warning, each with no pages, to read their settings off. */
export class SettingsCitationForm extends CitationForm<any> {
    public setDateOfViolation(): this { return this; }
    public setIssuedDate(): this { return this; }
    public setIssuedTime(): this { return this; }
    public setTicketNumber(): this { return this; }
    public setTimeOfViolation(): this { return this; }
}

export class SettingsWarningForm extends WarningForm<any> {
    public setIssuedDate(): this { return this; }
    public setIssuedTime(): this { return this; }
    public setTicketNumber(): this { return this; }
}

DefinitionFactory.form("test-settings-citation", SettingsCitationForm, {});
DefinitionFactory.form("test-settings-warning", SettingsWarningForm, {});
