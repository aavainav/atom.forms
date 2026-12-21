import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { DemoCitation } from "@forms/demo-citation";
import { IThemeService, ReportEditor, setupReportEditor } from "@forms/report-editor";

import { createDemoDataManager, officer } from "./demo-data";
import { followParentTheme } from "./parent-theme";
import "./preview-theme.scss";

const container = document.getElementById("root");
if (!container) {
    throw new Error("The preview renders into the element with the id 'root' that index.html defines.");
}

// the forms the report editor can open, loaded once
const setup = await setupReportEditor({ forms: [DemoCitation] });

// day or night is for the page framing this one to choose, so the report editor's own switch is left off
followParentTheme(setup.get<IThemeService>(IThemeService));

// the report: which form, where its data lives, and who is writing it
createRoot(container).render(
    <StrictMode>
        <ReportEditor
            dataManager={createDemoDataManager()}
            identity={{ name: "Demo Citation" }}
            role="author"
            settings={{
                optionRules: { "day-night-mode": { enabled: false } },
                showOptions: true,
                user: officer
            }}
            setup={setup}
        />
    </StrictMode>
);
