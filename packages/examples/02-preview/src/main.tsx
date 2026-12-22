import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { DemoCitation } from "@forms/demo-citation";
import { DemoCrash } from "@forms/demo-crash";
import { DemoWarning } from "@forms/demo-warning";
import { setupReportEditor, IReportEditorSettings, IThemeService, ReportEditor } from "@forms/report-editor";

import { createDemoDataManager, officer } from "./demo-data";
import { followParentTheme } from "./parent-theme";
import "./preview-theme.scss";

const container = document.getElementById("root");
if (!container) {
    throw new Error("The preview renders into the element with the id 'root' that index.html defines.");
}

// the forms the report editor can open, loaded once, and what the host adds: nothing here
const setup = await setupReportEditor({
    // reads a submitted crash report for the supervisor
    assistant: null,
    // drawing tools, such as for a crash diagram
    editors: [],
    forms: [DemoCitation, DemoCrash, DemoWarning],
    // hears the officer, for dictation
    recognizer: null
});

// day or night is for the page framing this one to choose, so the report editor's own switch is left off
followParentTheme(setup.get<IThemeService>(IThemeService));

// the form to open: try "Demo Crash Report" or "Demo Warning"
const form = "Demo Citation";

// how the report is shown: change these and the preview follows
const settings: IReportEditorSettings = {
    // "paper", or "wizard" for a section at a time
    layout: "paper",
    // "editable", "reviewable" for a reviewer, or "viewable"
    mode: "editable",
    // the options bar's buttons, each on or off
    optionRules: {
        // the charges, from the citation's list
        "violations": { enabled: true },
        // a preset to fill it in from (needs more from the host)
        "presets": { enabled: true },
        // filling it in by voice (needs more from the host)
        "dictation": { enabled: true },
        // checking it for what's missing
        "validate": { enabled: true },
        // a reviewer's comments, on a crash report
        "review": { enabled: true },
        // starting a new report
        "new-form": { enabled: true },
        // a report for someone in a crash (needs more from the host)
        "create-report": { enabled: true },
        // the data a save sends: off unless turned on
        "report-data": { enabled: false },
        // what the report is, and how it stands
        "details": { enabled: true },
        // what's been done to it
        "audit": { enabled: true },
        // printing it
        "print": { enabled: true },
        // paper or the wizard (citations and warnings)
        "layout": { enabled: true },
        // day or night, left to the site
        "day-night-mode": { enabled: false }
    },
    // the options bar
    showOptions: true,
    // the bar along the bottom
    showStatusBar: true,
    // who is writing it, whom its history names
    user: officer
};

// the report: which form, where its data lives, and who is writing it
createRoot(container).render(
    <StrictMode>
        <ReportEditor
            dataManager={createDemoDataManager(form)}
            identity={{ name: form }}
            // who the user is: "author", "reviewer" or "viewer"
            role="author"
            settings={settings}
            setup={setup}
        />
    </StrictMode>
);
