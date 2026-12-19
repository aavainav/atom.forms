import { lazy } from "react";
import { DemoCitation } from "@forms/demo-citation";
import { DemoCrash } from "@forms/demo-crash";
import { DemoWarning } from "@forms/demo-warning";
import { GAUTC } from "@forms/ga-utc";
import { OKParking } from "@forms/ok-parking";
import { OKTraffic } from "@forms/ok-traffic";
import { PublicContactOrWarning } from "@forms/public-contact-or-warning";
import { setupReportEditor } from "@forms/report-editor";
import { S438Citation } from "@forms/s438";
import { TR310Crash } from "@forms/tr310";

import { hasExampleHeldReport } from "./example-data";
import { SandboxReportAssistant } from "./forms/sandbox-report-assistant";
import { createSketchPad } from "./forms/sketch-pad-editor";
import { createWebSpeechRecognizer } from "./forms/web-speech-recognizer";

/** The host's assistant: the fake, unless .env.development.local asks for Claude (which needs Console credits). The assistant demo switches it while open. */
export const assistant = new SandboxReportAssistant(import.meta.env.VITE_SANDBOX_ASSISTANT === "claude" ? "claude" : "fake");

/** The report editor, set up once for the whole sandbox: every form it ships, and the host's own assistant, features, editors and recognizer. */
export const setup = await setupReportEditor({
    assistant,
    // stand-ins for Easy Street Draw and Crash Designer; two, so a new drawing asks which
    editors: [createSketchPad("sandbox-pencil", "Sketch pad (pencil)", "#212529"), createSketchPad("sandbox-marker", "Sketch pad (marker)", "#0d6efd")],
    features: [{
        id: "load-test-data",
        options: [{
            id: "load-test-data",
            title: "Load test data",
            group: "entry",
            Component: lazy(() => import("./forms/load-test-data-option").then(module => ({ default: module.LoadTestDataOption }))),
            canShow: ({ form }) => hasExampleHeldReport({ name: form.name, version: form.version })
        }]
    }, {
        // the dropzone demo's mock records, off unless a page turns them on, as that demo does
        id: "records",
        options: [{
            id: "records",
            title: "Records",
            group: "entry",
            Component: lazy(() => import("./demos/dropzone/records-option").then(module => ({ default: module.RecordsOption }))),
            rules: { enabled: false }
        }],
        panels: [{
            id: "records",
            loadingMessage: "Loading records...",
            Component: lazy(() => import("./demos/dropzone/records-contents").then(module => ({ default: module.RecordsContents })))
        }]
    }],
    // kept alphabetical
    forms: [DemoCitation, DemoCrash, DemoWarning, GAUTC, OKParking, OKTraffic, PublicContactOrWarning, S438Citation, TR310Crash],
    // a stand-in for whatever engine an agency chooses: the browser's own, where it has one
    recognizer: createWebSpeechRecognizer()
});
