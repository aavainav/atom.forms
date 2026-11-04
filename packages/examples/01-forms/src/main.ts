import { WorkbenchBootstrapper } from "@forms/workbench";
import { DemoCitationFormBootstrapper } from "@forms/demo-citation";
import { DemoCrashFormBootstrapper } from "@forms/demo-crash";
import { DemoWarningFormBootstrapper } from "@forms/demo-warning";
import { GAUTCFormBootstrapper } from "@forms/ga-utc";
import { OKParkingFormBootstrapper } from "@forms/ok-parking";
import { OKTrafficFormBootstrapper } from "@forms/ok-traffic";
import { PublicContactOrWarningFormBootstrapper } from "@forms/public-contact-or-warning";
import { S438CitationFormBootstrapper } from "@forms/s438";
import { TR310CrashFormBootstrapper } from "@forms/tr310";

import { bootstrapper as AuditDemoBootstrapper } from "./demos/audit";
import { bootstrapper as ChildReportsDemoBootstrapper } from "./demos/child-reports";
import { bootstrapper as DropzoneDemoBootstrapper } from "./demos/dropzone";
import { bootstrapper as EventsDemoBootstrapper } from "./demos/events";
import { bootstrapper as FormModeDemoBootstrapper } from "./demos/form-mode";
import { bootstrapper as HostFailuresDemoBootstrapper } from "./demos/host-failures";
import { bootstrapper as LayoutDemoBootstrapper } from "./demos/layout";
import { bootstrapper as MigrationDemoBootstrapper } from "./demos/migration";
import { bootstrapper as PreferencesDemoBootstrapper } from "./demos/preferences";
import { bootstrapper as PresetsDemoBootstrapper } from "./demos/presets";
import { bootstrapper as ReviewDemoBootstrapper } from "./demos/review";
import { bootstrapper as SnapshotsDemoBootstrapper } from "./demos/snapshots";
import { bootstrapper as WorkflowDemoBootstrapper } from "./demos/workflow";
import { bootstrapper as FormsBootstrapper } from "./forms";
import { bootstrapper as HomeBootstrapper } from "./home";

// Entry point and startup for the forms react app. Better place to do this?
await WorkbenchBootstrapper.start({
    // kept alphabetical
    bootstrappers: [
        AuditDemoBootstrapper,
        ChildReportsDemoBootstrapper,
        DemoCitationFormBootstrapper,
        DemoCrashFormBootstrapper,
        DemoWarningFormBootstrapper,
        DropzoneDemoBootstrapper,
        EventsDemoBootstrapper,
        FormModeDemoBootstrapper,
        FormsBootstrapper,
        GAUTCFormBootstrapper,
        HomeBootstrapper,
        HostFailuresDemoBootstrapper,
        LayoutDemoBootstrapper,
        MigrationDemoBootstrapper,
        OKParkingFormBootstrapper,
        OKTrafficFormBootstrapper,
        PreferencesDemoBootstrapper,
        PresetsDemoBootstrapper,
        PublicContactOrWarningFormBootstrapper,
        ReviewDemoBootstrapper,
        S438CitationFormBootstrapper,
        SnapshotsDemoBootstrapper,
        TR310CrashFormBootstrapper,
        WorkflowDemoBootstrapper,
    ],
    settings: {}
});
