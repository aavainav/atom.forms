import { beforeEach, describe, expect, it } from "vitest";
import { IFormPackage } from "@forms/catalog";
import { ControllerManager } from "@forms/core";
import { IPrintingOptions } from "@forms/printing";
import { IModule, IOptionsService } from "@shrub/core";

import { setupReportViewer, IReportViewerSetup } from "../src/setup";
import { IAssistantService, IDictationService, IExternalEditor, IExternalEditorService, IFeatureService, IReportViewerOption, IReportViewerService } from "../src/services";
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

/** A host's own option. */
function optionOf(id: string): IReportViewerOption {
    return { id, title: id, group: "report", Component: () => null };
}

/** A host's editor, for the vendor named. */
function editorOf(vendor: string): IExternalEditor {
    return { kind: "diagram", title: vendor, vendor, mount: () => Promise.reject(new Error("Not opened in these tests.")) };
}

/** The ids of the options offered an author on a draft, in the order the bar shows them. */
function shown(setup: IReportViewerSetup): Array<string> {
    const service = setup.get<IFeatureService>(IFeatureService);
    const controllers = new ControllerManager();
    controllers.setRole("author");
    controllers.loadForm(fakeForm());

    return service.getOptions(service.getOptionContext(controllers)).map(option => option.id);
}

describe("setupReportViewer", () => {
    beforeEach(() => {
        FakeFormModule.configured = 0;
        FakeFormModule.disposed = 0;
    });

    it("loads each form's module beside the report viewer", async () => {
        const setup = await setupReportViewer({ forms: [form] });

        expect(FakeFormModule.configured).toBe(1);
        expect(setup.get<IReportViewerService>(IReportViewerService)).toBeDefined();
    });

    it("registers the host's options after the built-ins", async () => {
        const setup = await setupReportViewer({ forms: [form], options: [optionOf("host-option")] });
        const ids = shown(setup);

        expect(ids).toContain("validate");
        expect(ids.at(-1)).toBe("host-option");
    });

    it("rejects an option that repeats a built-in's id, leaving nothing loaded", async () => {
        await expect(setupReportViewer({ forms: [form], options: [optionOf("validate")] })).rejects.toThrow("validate");

        expect(FakeFormModule.disposed).toBe(1);
    });

    it("registers the host's editors, in order", async () => {
        const setup = await setupReportViewer({ editors: [editorOf("easy-street-draw"), editorOf("crash-designer")], forms: [form] });

        expect(setup.get<IExternalEditorService>(IExternalEditorService).editors.map(editor => editor.vendor)).toEqual(["easy-street-draw", "crash-designer"]);
    });

    it("registers the recognizer the host gives, and none when it gives none", async () => {
        const { recognizer } = fakeRecognizer();

        expect((await setupReportViewer({ forms: [form], recognizer })).get<IDictationService>(IDictationService).recognizer).toBe(recognizer);
        expect((await setupReportViewer({ forms: [form] })).get<IDictationService>(IDictationService).recognizer).toBeUndefined();
    });

    it("registers the assistant the host gives, and none when it gives none", async () => {
        const { assistant } = fakeAssistant();

        expect((await setupReportViewer({ assistant, forms: [form] })).get<IAssistantService>(IAssistantService).assistant).toBe(assistant);
        expect((await setupReportViewer({ forms: [form] })).get<IAssistantService>(IAssistantService).assistant).toBeUndefined();
    });

    it("hands the printing defaults to printing", async () => {
        const setup = await setupReportViewer({ forms: [form], printing: { margin: 0.5 } });

        expect(setup.get<IOptionsService>(IOptionsService).getOptions<IPrintingOptions>(IPrintingOptions).margin).toBe(0.5);
    });

    it("unloads the forms' modules with its own on dispose", async () => {
        const setup = await setupReportViewer({ forms: [form] });

        await setup.dispose();

        expect(FakeFormModule.disposed).toBe(1);
    });
});
