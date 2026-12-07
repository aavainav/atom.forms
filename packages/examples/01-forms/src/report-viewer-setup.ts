import { lazy } from "react";
import { DemoCitation } from "@forms/demo-citation";
import { DemoCrash } from "@forms/demo-crash";
import { DemoWarning } from "@forms/demo-warning";
import { GAUTC } from "@forms/ga-utc";
import { OKParking } from "@forms/ok-parking";
import { OKTraffic } from "@forms/ok-traffic";
import { PublicContactOrWarning } from "@forms/public-contact-or-warning";
import { setupReportViewer } from "@forms/report-viewer";
import { S438Citation } from "@forms/s438";
import { TR310Crash } from "@forms/tr310";

import { hasExampleHeldReport } from "./example-data";
import { createClaudeReportAssistant } from "./forms/claude-report-assistant";
import { createFakeReportAssistant } from "./forms/fake-report-assistant";
import { createSketchPad } from "./forms/sketch-pad-editor";
import { createWebSpeechRecognizer } from "./forms/web-speech-recognizer";

/** The report viewer, set up once for the whole sandbox: every form it ships, and the host's own assistant, option, editors and recognizer. */
export const setup = await setupReportViewer({
    // the fake, unless .env.development.local asks for Claude (which needs Console credits)
    assistant: import.meta.env.VITE_SANDBOX_ASSISTANT === "claude" ? createClaudeReportAssistant() : createFakeReportAssistant(),
    // stand-ins for Easy Street Draw and Crash Designer; two, so a new drawing asks which
    editors: [createSketchPad("sandbox-pencil", "Sketch pad (pencil)", "#212529"), createSketchPad("sandbox-marker", "Sketch pad (marker)", "#0d6efd")],
    // kept alphabetical
    forms: [DemoCitation, DemoCrash, DemoWarning, GAUTC, OKParking, OKTraffic, PublicContactOrWarning, S438Citation, TR310Crash],
    options: [{
        id: "load-test-data",
        title: "Load test data",
        group: "entry",
        Component: lazy(() => import("./forms/load-test-data-option").then(module => ({ default: module.LoadTestDataOption }))),
        canShow: ({ form }) => hasExampleHeldReport({ name: form.name, version: form.version })
    }],
    // a stand-in for whatever engine an agency chooses: the browser's own, where it has one
    recognizer: createWebSpeechRecognizer()
});
