import { IFormPackage } from "@forms/catalog";
import { ISpeechRecognizer } from "@forms/core";
import { IPrintingOptions } from "@forms/feature-printing";
import { IService, IServiceCollection, ModuleLoader } from "@shrub/core";

import { ReportEditorModule } from "./module";
import { IAssistantService, IDictationService, IExternalEditor, IExternalEditorService, IFeatureService, IReportAssistant, IReportEditorOption } from "./services";

/** What a host sets the report editor up with, once, before it renders one. */
export interface IReportEditorSetupOptions {
    /** The host's assistant, which reads a submitted crash report for the supervisor reviewing it; without one, nothing is suggested. */
    readonly assistant?: IReportAssistant;
    /** The host's third-party editors, such as a crash diagram vendor's. */
    readonly editors?: ReadonlyArray<IExternalEditor>;
    /** The forms the host ships. */
    readonly forms: ReadonlyArray<IFormPackage>;
    /** The host's own entries on the options bar, after the built-ins. */
    readonly options?: ReadonlyArray<IReportEditorOption>;
    /** The defaults a copy is printed with when it names none of its own. */
    readonly printing?: IPrintingOptions;
    /** What hears the officer for dictation; without one, dictation isn't offered. */
    readonly recognizer?: ISpeechRecognizer;
}

/** The report editor, set up: what a `ReportEditor` is rendered with. */
export interface IReportEditorSetup {
    /** The services a report editor is rendered with. */
    readonly services: IServiceCollection;

    /** Unloads everything the setup loaded. */
    dispose(): Promise<void>;
    /** Gets one of the report editor's services, for code outside a report editor: the audit, the theme, ... */
    get<T>(service: IService<T>): T;
}

/** Loads the report editor with the host's forms, then registers what the host gives it. */
export async function setupReportEditor({ assistant, editors = [], forms, options = [], printing, recognizer }: IReportEditorSetupOptions): Promise<IReportEditorSetup> {
    // the loader takes constructors, so each form's code is fetched first
    const formModules = await Promise.all(forms.map(form => form.load()));
    const modules = await ModuleLoader.load({ modules: [ReportEditorModule, ...formModules], settings: { printing: { ...printing } } });
    const { services } = modules;

    try {
        // after the built-ins, which the report editor's module registered while loading
        const registration = services.get<IFeatureService>(IFeatureService);
        options.forEach(option => registration.registerOption(option));

        const editorService = services.get<IExternalEditorService>(IExternalEditorService);
        editors.forEach(editor => editorService.registerEditor(editor));

        if (recognizer) {
            services.get<IDictationService>(IDictationService).registerRecognizer(recognizer);
        }

        if (assistant) {
            services.get<IAssistantService>(IAssistantService).registerAssistant(assistant);
        }
    }
    catch (error) {
        // a bad registration (a repeated option id) leaves nothing loaded behind it
        await modules.dispose();
        throw error;
    }

    return {
        services,
        dispose: () => modules.dispose(),
        get: <T>(service: IService<T>) => services.get<T>(service)
    };
}
