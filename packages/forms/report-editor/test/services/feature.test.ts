import { describe, expect, it, vi } from "vitest";
import { IFormController, ControllerManager, FormModel } from "@forms/core";
import { IReviewController } from "@forms/feature-review";

import { IReportEditorFeature, IReportEditorOption, IReportEditorOptionContext, IReportEditorPanel, FeatureService } from "../../src/services/feature";
import { dataManagerWith } from "../fixtures/data-manager";
import { fakeForm } from "../fixtures/fake-form";

const noopOption: Pick<IReportEditorOption, "group" | "title" | "Component"> = { group: "report", title: "Fake option", Component: () => null };
const noopPanel: Pick<IReportEditorPanel, "Component"> = { Component: () => null };

/** A controller manager over a fake form. */
function fakeControllers(): ControllerManager {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm());

    return controllers;
}

/** The context options are decided in: a draft crash report and an author, with what is given laid over them. */
function context(overrides: Partial<IReportEditorOptionContext> = {}, form: Partial<FormModel<any>> = {}): IReportEditorOptionContext {
    return { controllers: fakeControllers(), form: fakeForm(form), role: "author", ...overrides };
}

/** A feature adding the one option, under the option's id. */
function featureWith(option: IReportEditorOption): IReportEditorFeature {
    return { id: option.id, options: [option] };
}

describe("FeatureService", () => {
    describe("registerFeature / getOptions", () => {
        it("offers an option with no rules and no canShow unconditionally", () => {
            const service = new FeatureService();

            service.registerFeature(featureWith({ id: "always", ...noopOption }));

            expect(service.getOptions(context()).map(option => option.id)).toEqual(["always"]);
        });

        it("filters an option by its canShow, in registration order, handing it the context", () => {
            const service = new FeatureService();

            service.registerFeature(featureWith({ id: "editable", ...noopOption, canShow: ({ form }) => form.mode === "editable" }));
            service.registerFeature(featureWith({ id: "writes", ...noopOption, canShow: ({ dataManager }) => !!dataManager?.record.write }));

            const withoutManager = service.getOptions(context()).map(option => option.id);
            const withManager = service.getOptions(context({ dataManager: dataManagerWith({ record: { write: async () => { } } }) })).map(option => option.id);

            expect(withoutManager).toEqual(["editable"]);
            expect(withManager).toEqual(["editable", "writes"]);
        });

        it("offers the options feature by feature, each feature's in its own order", () => {
            const service = new FeatureService();

            service.registerFeature({ id: "first", options: [{ id: "a", ...noopOption }, { id: "b", ...noopOption }] });
            service.registerFeature({ id: "second", options: [{ id: "c", ...noopOption }] });

            expect(service.getOptions(context()).map(option => option.id)).toEqual(["a", "b", "c"]);
        });

        describe("rules", () => {
            it.each<[string, IReportEditorOptionContext]>([
                ["a role it is not offered to", context({ role: "viewer" })],
                ["a status it is not offered in", context({}, { status: "issued" })],
                ["a form type it is not offered on", context({}, { type: "citation" })]
            ])("withholds the option from %s", (_, given) => {
                const service = new FeatureService();

                service.registerFeature(featureWith({ id: "narrowed", ...noopOption, rules: { formTypes: ["crash"], roles: ["author"], statuses: ["draft"] } }));

                expect(service.getOptions(given)).toEqual([]);
                expect(service.getOptions(context()).map(option => option.id)).toEqual(["narrowed"]);
            });

            it("withholds an option that is off until a host turns it on", () => {
                const service = new FeatureService();

                service.registerFeature(featureWith({ id: "off", ...noopOption, rules: { enabled: false } }));

                expect(service.getOptions(context())).toEqual([]);
                expect(service.getOptions(context(), { off: { enabled: true } }).map(option => option.id)).toEqual(["off"]);
            });

            it("lays a host's rules over the option's own one key at a time, keeping the rest", () => {
                const service = new FeatureService();

                service.registerFeature(featureWith({ id: "presets", ...noopOption, rules: { roles: ["author"], statuses: ["draft"] } }));
                const widened = { presets: { roles: ["author", "reviewer"] as const } };

                expect(service.isOptionShown("presets", context({ role: "reviewer" }), widened)).toBe(true);
                expect(service.isOptionShown("presets", context({ role: "reviewer" }, { status: "issued" }), widened)).toBe(false);
            });

            it("asks canShow only once the rules allow the option", () => {
                const service = new FeatureService();
                const canShow = vi.fn(() => true);

                service.registerFeature(featureWith({ id: "asked", ...noopOption, rules: { roles: ["author"] }, canShow }));

                service.getOptions(context({ role: "viewer" }));
                expect(canShow).not.toHaveBeenCalled();

                const given = context();
                service.getOptions(given);
                expect(canShow).toHaveBeenCalledWith(given);
            });

            it("answers that an option never registered is not shown", () => {
                expect(new FeatureService().isOptionShown("missing", context())).toBe(false);
            });
        });

        it("decides in the form as it stands and the role the user was given", () => {
            const service = new FeatureService();
            const controllers = fakeControllers();
            controllers.setRole("reviewer");

            const given = service.getOptionContext(controllers);

            expect(given.form).toBe(controllers.getFormController().form);
            expect(given.role).toBe("reviewer");
        });

        it("throws when the same feature id is registered twice", () => {
            const service = new FeatureService();

            service.registerFeature({ id: "dup", options: [{ id: "first", ...noopOption }] });

            expect(() => service.registerFeature({ id: "dup", options: [{ id: "second", ...noopOption }] })).toThrow("dup");
        });

        it("throws when an option id is registered twice, by another feature or by the same one", () => {
            const service = new FeatureService();

            service.registerFeature(featureWith({ id: "taken", ...noopOption }));

            expect(() => service.registerFeature({ id: "other", options: [{ id: "taken", ...noopOption }] })).toThrow("taken");
            expect(() => service.registerFeature({ id: "twice", options: [{ id: "same", ...noopOption }, { id: "same", ...noopOption }] })).toThrow("same");
        });

        it("keeps nothing of a feature that repeats an id", () => {
            const service = new FeatureService();

            service.registerFeature(featureWith({ id: "taken", ...noopOption }));
            expect(() => service.registerFeature({ id: "partly", options: [{ id: "fresh", ...noopOption }, { id: "taken", ...noopOption }] })).toThrow();

            expect(service.getOptions(context()).map(option => option.id)).toEqual(["taken"]);
            // its id is still free
            expect(() => service.registerFeature({ id: "partly", options: [{ id: "fresh", ...noopOption }] })).not.toThrow();
        });
    });

    describe("getOptionDependencies", () => {
        it("depends on the form alone when no option names anything else, since the rules read it", () => {
            const service = new FeatureService();

            service.registerFeature(featureWith({ id: "always", ...noopOption }));

            expect(service.getOptionDependencies().map(token => token.key)).toEqual([IFormController.key]);
        });

        it("adds what each option depends on, each once", () => {
            const service = new FeatureService();

            service.registerFeature(featureWith({ id: "review", ...noopOption, dependencies: [IReviewController] }));
            service.registerFeature(featureWith({ id: "comments", ...noopOption, dependencies: [IReviewController, IFormController] }));

            expect(service.getOptionDependencies().map(token => token.key)).toEqual([IFormController.key, IReviewController.key]);
        });
    });

    describe("getPanel / isPanelOffered", () => {
        it("answers the panel registered under an id, and nothing for one never registered", () => {
            const service = new FeatureService();
            const notes: IReportEditorPanel = { id: "notes", ...noopPanel };

            service.registerFeature({ id: "notes", panels: [notes] });

            expect(service.getPanel("notes")).toBe(notes);
            expect(service.getPanel("missing")).toBeUndefined();
        });

        it("offers a panel where its feature's option of the same id is shown", () => {
            const service = new FeatureService();

            service.registerFeature({ id: "presets", options: [{ id: "presets", ...noopOption, rules: { roles: ["author"] } }], panels: [{ id: "presets", ...noopPanel }] });

            expect(service.isPanelOffered("presets", context())).toBe(true);
            expect(service.isPanelOffered("presets", context({ role: "viewer" }))).toBe(false);
            expect(service.isPanelOffered("presets", context(), { presets: { enabled: false } })).toBe(false);
        });

        it("always offers a panel whose feature has no option of its id, as validation's", () => {
            const service = new FeatureService();

            service.registerFeature({ id: "validation", options: [{ id: "validate", ...noopOption, rules: { enabled: false } }], panels: [{ id: "validation", ...noopPanel }] });

            expect(service.isPanelOffered("validation", context({ role: "viewer" }))).toBe(true);
        });

        it("leaves a panel to its own feature, whatever another feature's option of its id says", () => {
            const service = new FeatureService();

            service.registerFeature({ id: "notes", panels: [{ id: "notes", ...noopPanel }] });
            service.registerFeature({ id: "other", options: [{ id: "notes", ...noopOption, rules: { enabled: false } }] });

            expect(service.isPanelOffered("notes", context())).toBe(true);
        });

        it("does not offer a panel never registered", () => {
            expect(new FeatureService().isPanelOffered("missing", context())).toBe(false);
        });

        it("throws when a panel id is registered twice, by another feature or by the same one", () => {
            const service = new FeatureService();

            service.registerFeature({ id: "first", panels: [{ id: "taken", ...noopPanel }] });

            expect(() => service.registerFeature({ id: "other", panels: [{ id: "taken", ...noopPanel }] })).toThrow("taken");
            expect(() => service.registerFeature({ id: "twice", panels: [{ id: "same", ...noopPanel }, { id: "same", ...noopPanel }] })).toThrow("same");
        });
    });
});
