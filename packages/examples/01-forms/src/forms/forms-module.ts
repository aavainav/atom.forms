import { lazy } from "react";
import { IDictationService, IExternalEditorService, IReportViewerOptionRegistrationService, ReportViewerModule } from "@forms/report-viewer";
import { IModuleBootstrapper, IWorkbenchConfiguration, WorkbenchModule } from "@forms/workbench";
import { IModule, IModuleConfigurator } from "@shrub/core";

import { formRoutes } from "../form-routes";
import { hasExampleHeldReport } from "../example-data";
import { createSketchPad } from "./sketch-pad-editor";
import { createWebSpeechRecognizer } from "./web-speech-recognizer";

/** Registers one route per catalog form, all rendered by the same component. */
export class FormsModule implements IModule {
    readonly name = "forms-routes";
    readonly dependencies = [ReportViewerModule, WorkbenchModule];

    async configure({ config, services }: IModuleConfigurator): Promise<void> {
        const workbench = config.get<IWorkbenchConfiguration>(IWorkbenchConfiguration);

        for (const { path } of formRoutes) {
            workbench.registerRoute({
                path,
                lazy: () => import("./form-route-page").then(module => ({ Component: module.default }))
            });
        }

        // a host's own option, registered after the built-ins
        const options = services.get<IReportViewerOptionRegistrationService>(IReportViewerOptionRegistrationService);
        options.registerOption({
            id: "load-test-data",
            title: "Load test data",
            group: "entry",
            Component: lazy(() => import("./load-test-data-option").then(module => ({ default: module.LoadTestDataOption }))),
            canShow: ({ form }) => hasExampleHeldReport({ name: form.name, version: form.version })
        });

        // stand-ins for Easy Street Draw and Crash Designer; two, so a new drawing asks which
        const editors = services.get<IExternalEditorService>(IExternalEditorService);
        editors.registerEditor(createSketchPad("sandbox-pencil", "Sketch pad (pencil)", "#212529"));
        editors.registerEditor(createSketchPad("sandbox-marker", "Sketch pad (marker)", "#0d6efd"));

        // a stand-in for whatever engine an agency chooses: the browser's own, where it has one
        const recognizer = createWebSpeechRecognizer();
        if (recognizer) {
            services.get<IDictationService>(IDictationService).registerRecognizer(recognizer);
        }
    }
}

export const bootstrapper: IModuleBootstrapper = () => () => Promise.resolve(FormsModule);
