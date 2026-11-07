import { WorkbenchBootstrapper } from "@forms/workbench";
import { DemoCitation } from "@forms/demo-citation";
import { DemoCrash } from "@forms/demo-crash";
import { DemoWarning } from "@forms/demo-warning";
import { GAUTC } from "@forms/ga-utc";
import { OKParking } from "@forms/ok-parking";
import { OKTraffic } from "@forms/ok-traffic";
import { PublicContactOrWarning } from "@forms/public-contact-or-warning";
import { S438Citation } from "@forms/s438";
import { TR310Crash } from "@forms/tr310";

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
        DropzoneDemoBootstrapper,
        EventsDemoBootstrapper,
        FormModeDemoBootstrapper,
        FormsBootstrapper,
        HomeBootstrapper,
        HostFailuresDemoBootstrapper,
        LayoutDemoBootstrapper,
        MigrationDemoBootstrapper,
        PreferencesDemoBootstrapper,
        PresetsDemoBootstrapper,
        ReviewDemoBootstrapper,
        SnapshotsDemoBootstrapper,
        WorkflowDemoBootstrapper,
    ],
    // kept alphabetical
    forms: [
        DemoCitation,
        DemoCrash,
        DemoWarning,
        GAUTC,
        OKParking,
        OKTraffic,
        PublicContactOrWarning,
        S438Citation,
        TR310Crash,
    ],
    settings: {}
});
