import { beforeEach, describe, expect, it } from "vitest";
import { IFormPackage } from "@forms/catalog";
import { ControllerManager } from "@forms/core";
import { IPrintingOptions } from "@forms/feature-printing";
import { IAssistantService } from "@forms/feature-review";
import { IModule, IOptionsService } from "@shrub/core";

import { setupReportEditor, IReportEditorSetup } from "../src/setup";
import { IDictationService, IExternalEditor, IExternalEditorService, IFeatureService, IReportEditorFeature, IReportEditorService } from "../src/services";
import { fakeAssistant } from "./fixtures/fake-assistant";
import { fakeForm } from "./fixtures/fake-form";
import { fakeRecognizer } from "./fixtures/fake-recognizer";

/** Stands in for a form package's module, noting what happens to it. */
class FakeFormModule implements IModule {
    static configured = 0;
    static disposed = 0;
    readonly name = "fake-form";

    configure(): void {
        FakeFormModule.configured++;
    }

    dispose(): void {
        FakeFormModule.disposed++;
    }
}

const form: IFormPackage = { load: () => Promise.resolve(FakeFormModule) };

/** A host's own feature, adding the one option. */
function featureOf(id: string, optionId = id): IReportEditorFeature {
    return { id, options: [{ id: optionId, title: optionId, group: "report", Component: () => null }] };
}

/** A host's editor, for the vendor named. */
function editorOf(vendor: string): IExternalEditor {
    return { kind: "diagram", title: vendor, vendor, mount: () => Promise.reject(new Error("Not opened in these tests.")) };
}

/** The ids of the options offered an author on a draft, in the order the bar shows them. */
function shown(setup: IReportEditorSetup): Array<string> {
    const service = setup.get<IFeatureService>(IFeatureService);
    const controllers = new ControllerManager();
    controllers.setRole("author");
    controllers.loadForm(fakeForm());

    return service.getOptions(service.getOptionContext(controllers)).map(option => option.id);
}

describe("setupReportEditor", () => {
    beforeEach(() => {
        FakeFormModule.configured = 0;
        FakeFormModule.disposed = 0;
    });

    it("loads each form's module beside the report editor", async () => {
        const setup = await setupReportEditor({ forms: [form] });

        expect(FakeFormModule.configured).toBe(1);
        expect(setup.get<IReportEditorService>(IReportEditorService)).toBeDefined();
    });

    it("registers the host's features after the built-ins", async () => {
        const setup = await setupReportEditor({ features: [featureOf("host-feature")], forms: [form] });
        const ids = shown(setup);

        expect(ids).toContain("validate");
        expect(ids.at(-1)).toBe("host-feature");
    });

    it("rejects a feature that repeats a built-in's option id, leaving nothing loaded", async () => {
        await expect(setupReportEditor({ features: [featureOf("host-feature", "validate")], forms: [form] })).rejects.toThrow("validate");

        expect(FakeFormModule.disposed).toBe(1);
    });

    it("registers the host's editors, in order", async () => {
        const setup = await setupReportEditor({ editors: [editorOf("easy-street-draw"), editorOf("crash-designer")], forms: [form] });

        expect(setup.get<IExternalEditorService>(IExternalEditorService).editors.map(editor => editor.vendor)).toEqual(["easy-street-draw", "crash-designer"]);
    });

    it("registers the recognizer the host gives, and none when it gives none", async () => {
        const { recognizer } = fakeRecognizer();

        expect((await setupReportEditor({ forms: [form], recognizer })).get<IDictationService>(IDictationService).recognizer).toBe(recognizer);
        expect((await setupReportEditor({ forms: [form] })).get<IDictationService>(IDictationService).recognizer).toBeUndefined();
    });

    it("registers the assistant the host gives, and none when it gives none", async () => {
        const { assistant } = fakeAssistant();

        expect((await setupReportEditor({ assistant, forms: [form] })).get<IAssistantService>(IAssistantService).assistant).toBe(assistant);
        expect((await setupReportEditor({ forms: [form] })).get<IAssistantService>(IAssistantService).assistant).toBeUndefined();
    });

    it("hands the printing defaults to printing", async () => {
        const setup = await setupReportEditor({ forms: [form], printing: { margin: 0.5 } });

        expect(setup.get<IOptionsService>(IOptionsService).getOptions<IPrintingOptions>(IPrintingOptions).margin).toBe(0.5);
    });

    it("unloads the forms' modules with its own on dispose", async () => {
        const setup = await setupReportEditor({ forms: [form] });

        await setup.dispose();

        expect(FakeFormModule.disposed).toBe(1);
    });
});
