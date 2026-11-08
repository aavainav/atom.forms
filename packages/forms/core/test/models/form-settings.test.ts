import { describe, expect, it } from "vitest";

import { IFormSettingsOverrides } from "../../src/models/form-settings";
import { SettingsCitationForm, SettingsWarningForm } from "../fixtures/settings-forms";

describe("form settings", () => {
    it("starts a citation locking its additional pages", () => {
        expect(new SettingsCitationForm().settings).toEqual({ locksAdditionalPages: true });
    });

    it("lays the host's overrides over the defaults", () => {
        const { form, skipped } = new SettingsCitationForm().applySettings({ locksAdditionalPages: false });

        expect(form.settings).toEqual({ locksAdditionalPages: false });
        expect(skipped).toEqual([]);
    });

    it("keeps the defaults when nothing is overridden", () => {
        const empty = new SettingsCitationForm().applySettings({});
        const unset = new SettingsCitationForm().applySettings({ locksAdditionalPages: undefined });

        expect(empty.form.settings).toEqual({ locksAdditionalPages: true });
        expect(empty.skipped).toEqual([]);
        expect(unset.form.settings).toEqual({ locksAdditionalPages: true });
        expect(unset.skipped).toEqual([]);
    });

    it("skips a setting the form does not have", () => {
        const { form, skipped } = new SettingsWarningForm().applySettings({ locksAdditionalPages: false });

        expect(form.settings).toEqual({});
        expect(skipped).toEqual([{ key: "locksAdditionalPages", reason: "unknown" }]);
    });

    it("skips a value of the wrong kind and keeps the default", () => {
        // what a host reading its settings from JSON could hand over
        const overrides: IFormSettingsOverrides = JSON.parse(`{ "locksAdditionalPages": "yes" }`);
        const { form, skipped } = new SettingsCitationForm().applySettings(overrides);

        expect(form.settings).toEqual({ locksAdditionalPages: true });
        expect(skipped).toEqual([{ key: "locksAdditionalPages", reason: "invalid" }]);
    });

    it("leaves the form it was called on as it was", () => {
        const original = new SettingsCitationForm();
        const { form } = original.applySettings({ locksAdditionalPages: false });

        expect(form).not.toBe(original);
        expect(original.settings).toEqual({ locksAdditionalPages: true });
    });
});
