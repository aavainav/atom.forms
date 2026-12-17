import { describe, expect, it, vi } from "vitest";
import { IFormController, ControllerManager, FormModel } from "@forms/core";
import { IReviewController } from "@forms/feature-review";

import { IReportEditorOption, IReportEditorOptionContext, FeatureService } from "../../src/services/feature";
import { fakeForm } from "../fixtures/fake-form";

const noopOption: Pick<IReportEditorOption, "group" | "title" | "Component"> = { group: "report", title: "Fake option", Component: () => null };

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

describe("FeatureService", () => {
    describe("registerOption / getOptions", () => {
        it("offers an option with no rules and no canShow unconditionally", () => {
            const service = new FeatureService();

            service.registerOption({ id: "always", ...noopOption });

            expect(service.getOptions(context()).map(option => option.id)).toEqual(["always"]);
        });

        it("filters an option by its canShow, in registration order, handing it the context", () => {
            const service = new FeatureService();

            service.registerOption({ id: "editable", ...noopOption, canShow: ({ form }) => form.mode === "editable" });
            service.registerOption({ id: "writes", ...noopOption, canShow: ({ dataManager }) => !!dataManager?.write });

            const withoutManager = service.getOptions(context()).map(option => option.id);
            const withManager = service.getOptions(context({ dataManager: { read: async () => undefined, write: async () => { } } })).map(option => option.id);

            expect(withoutManager).toEqual(["editable"]);
            expect(withManager).toEqual(["editable", "writes"]);
        });

        describe("rules", () => {
            it.each<[string, IReportEditorOptionContext]>([
                ["a role it is not offered to", context({ role: "viewer" })],
                ["a status it is not offered in", context({}, { status: "issued" })],
                ["a form type it is not offered on", context({}, { type: "citation" })]
            ])("withholds the option from %s", (_, given) => {
                const service = new FeatureService();

                service.registerOption({ id: "narrowed", ...noopOption, rules: { formTypes: ["crash"], roles: ["author"], statuses: ["draft"] } });

                expect(service.getOptions(given)).toEqual([]);
                expect(service.getOptions(context()).map(option => option.id)).toEqual(["narrowed"]);
            });

            it("withholds an option that is off until a host turns it on", () => {
                const service = new FeatureService();

                service.registerOption({ id: "off", ...noopOption, rules: { enabled: false } });

                expect(service.getOptions(context())).toEqual([]);
                expect(service.getOptions(context(), { off: { enabled: true } }).map(option => option.id)).toEqual(["off"]);
            });

            it("lays a host's rules over the option's own one key at a time, keeping the rest", () => {
                const service = new FeatureService();

                service.registerOption({ id: "presets", ...noopOption, rules: { roles: ["author"], statuses: ["draft"] } });
                const widened = { presets: { roles: ["author", "reviewer"] as const } };

                expect(service.isOptionShown("presets", context({ role: "reviewer" }), widened)).toBe(true);
                expect(service.isOptionShown("presets", context({ role: "reviewer" }, { status: "issued" }), widened)).toBe(false);
            });

            it("asks canShow only once the rules allow the option", () => {
                const service = new FeatureService();
                const canShow = vi.fn(() => true);

                service.registerOption({ id: "asked", ...noopOption, rules: { roles: ["author"] }, canShow });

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

        it("throws when the same id is registered twice", () => {
            const service = new FeatureService();

            service.registerOption({ id: "dup", ...noopOption });

            expect(() => service.registerOption({ id: "dup", ...noopOption })).toThrow();
        });
    });

    describe("getOptionDependencies", () => {
        it("depends on the form alone when no option names anything else, since the rules read it", () => {
            const service = new FeatureService();

            service.registerOption({ id: "always", ...noopOption });

            expect(service.getOptionDependencies().map(token => token.key)).toEqual([IFormController.key]);
        });

        it("adds what each option depends on, each once", () => {
            const service = new FeatureService();

            service.registerOption({ id: "review", ...noopOption, dependencies: [IReviewController] });
            service.registerOption({ id: "comments", ...noopOption, dependencies: [IReviewController, IFormController] });

            expect(service.getOptionDependencies().map(token => token.key)).toEqual([IFormController.key, IReviewController.key]);
        });
    });
});
