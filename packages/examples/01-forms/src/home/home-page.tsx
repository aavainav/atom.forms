import React from "react";
import { useNavigate } from "react-router";
import { IFormCatalogItem, IFormCatalogService } from "@forms/catalog";
import { FAsyncLoader, FIcon, FListGroup, FListGroupItem } from "@forms/core";

import { setup } from "../report-editor-setup";
import { createExampleDataManager } from "../example-data";
import { getFormDisabledReason, getFormRoutePath } from "../form-routes";

/** The sandbox demos. These are not catalog forms, so unlike the forms they carry their own title and description. */
const demoRoutes: ReadonlyArray<{ readonly description: string; readonly path: string; readonly title: string }> = [
    {
        description: "The demo crash, submitted and opened by the reviewer, beside what the host's assistant was sent and what it suggested: the fake, or Claude.",
        path: "/demo/assistant",
        title: "Assistant"
    },
    {
        description: "What the audit records as a form is edited, validated, printed and saved, listed live beside it.",
        path: "/demo/audit",
        title: "Audit"
    },
    {
        description: "Save the demo crash, then create a citation for one of its people: the citation the report editor builds and the link back, as the host is handed them, listed beside it.",
        path: "/demo/child-reports",
        title: "Child Reports"
    },
    {
        description: "The S438 citation's dropzones. Its mock records, to drag on or apply with a button, come back once a host can add features to the report editor.",
        path: "/demo/dropzone",
        title: "Dropzone"
    },
    {
        description: "Log the hooks and events the report editor offers a host, as the form is worked on. The controllers' own events come back once a host can add features to the report editor.",
        path: "/demo/events",
        title: "Host Events"
    },
    {
        description: "How a form's mode changes what's on screen: fields disabling, placeholders disappearing, and the watermark each status stamps -- everything a printed copy would show too.",
        path: "/demo/form-mode",
        title: "Form Mode"
    },
    {
        description: "Play the agency: a switch for each setting the demo forms have, laid over each form's defaults as the report opens, with every time the report editor asks the host.",
        path: "/demo/form-settings",
        title: "Form Settings"
    },
    {
        description: "The demo citation with a host you can make fail: a report it can't read, numbers it runs out of or finds in use, saves it refuses, background writes that don't land, presets it can't keep -- and what the officer is told of each, with every call beside it.",
        path: "/demo/host-failures",
        title: "Host Failures"
    },
    {
        description: "The demo citation on paper or as a wizard, switched in place: one section per step, with printing and review staying paper.",
        path: "/demo/layout",
        title: "Layout"
    },
    {
        description: "A demo crash report saved on Rev. 07/2024 opens on Rev. 10/2026: brought forward while it is still in progress, kept as filed once it is finished, with what changed, what the audit records, and where its comments went.",
        path: "/demo/migration",
        title: "Migration"
    },
    {
        description: "Star a violation in the S438's selector and see the value IReportEditorComponent.onPreferencesChanged raises, listed live beside it.",
        path: "/demo/preferences",
        title: "Preferences"
    },
    {
        description: "Apply a preset to a report under way, or save one of your own: what it sets, what it leaves alone and why, with the audit records it raises listed beside it.",
        path: "/demo/presets",
        title: "Presets"
    },
    {
        description: "A reviewer comments on a report -- on a field, a page or the whole of it -- and the officer reads and resolves the comments, both working from the same ones.",
        path: "/demo/review",
        title: "Review"
    },
    {
        description: "The report as the officer left it: kept as they work, offered back on reopening, expired past the host's maxAge, out of date once saved elsewhere, and cleared by a save, a discard or signing out.",
        path: "/demo/snapshots",
        title: "Session Snapshots"
    },
    {
        description: "A report reaches the report editor in one status and leaves it in another, moved once: a crash report from draft to approved by the officer and then the reviewer, and a citation from draft to issued.",
        path: "/demo/workflow",
        title: "Workflow"
    }
];

interface IHomeLinkProps {
    /** Sets a row apart from the ones around it, as a template is beneath the form it starts. */
    readonly className?: string;
    readonly description?: string;
    /** Why the form has no route, when that's deliberate rather than a gap -- shown in place of "no route registered". */
    readonly disabledReason?: string;
    /** Marks a row as a template a report can start from, rather than a form's own row, which is what earns it the report icon. */
    readonly isTemplate?: boolean;
    /** The route to navigate to. A catalog form with no entry in the app's route table has none, and lists as unreachable. */
    readonly path?: string;
    readonly title: string;
    readonly version?: string;
}

/** Lists every catalog form with its route and templates; one without a route is listed, not dropped. */
async function getFormLinks(catalogItems: Map<string, IFormCatalogItem>): Promise<Array<IHomeLinkProps>> {
    const links: Array<IHomeLinkProps> = [];

    for (const catalogItem of Array.from(catalogItems.values()).sort((a, b) => a.name.localeCompare(b.name))) {
        const path = getFormRoutePath(catalogItem.name);
        const disabledReason = getFormDisabledReason(catalogItem.name);
        const templates = await createExampleDataManager(catalogItem, new URLSearchParams(), () => undefined)?.readTemplates?.() ?? [];
        const standard = templates.find(entry => entry.isDefault);

        links.push({
            description: catalogItem.description,
            disabledReason,
            // starts every form new, from the default template when there is one
            path: path && `${path}?${standard ? `template=${encodeURIComponent(standard.id)}` : "record=new"}`,
            title: catalogItem.name,
            version: catalogItem.version
        });

        // the default is what the form's own row starts, so it is not listed a second time
        for (const template of templates.filter(entry => entry !== standard)) {
            links.push({ className: "ps-5", description: template.description, disabledReason, isTemplate: true, path: path && `${path}?template=${encodeURIComponent(template.id)}`, title: template.title });
        }
    }

    return links;
}

/** One row in a list: a real anchor routed by react-router, with modified clicks left to the browser. */
function HomeLink({ className, description, disabledReason, isTemplate, path, title, version }: IHomeLinkProps): React.JSX.Element {
    const navigate = useNavigate();

    const handleClick = (event: React.SyntheticEvent<HTMLElement>): void => {
        const { nativeEvent } = event;

        // a modified click opens the link the browser's own way, in a new tab or window
        if ((nativeEvent instanceof MouseEvent || nativeEvent instanceof KeyboardEvent) && (nativeEvent.ctrlKey || nativeEvent.metaKey || nativeEvent.shiftKey)) {
            return;
        }

        event.preventDefault();
        navigate(path!);
    };

    return (
        <FListGroupItem className={className} disabled={!path} href={path} onClick={path ? handleClick : undefined}>
            <div className="d-flex justify-content-between align-items-center">
                <span className="fw-semibold">
                    {isTemplate && <span className="me-2"><FIcon icon="file-earmark-text" size="sm" /></span>}
                    {title}
                    {version && <span className="badge text-bg-light fw-normal ms-2">v{version}</span>}
                </span>
                <span className="text-muted small">{path ? <span className="font-monospace">{path}</span> : (disabledReason ?? "no route registered")}</span>
            </div>
            {description && <div className="text-muted small">{description}</div>}
        </FListGroupItem>
    );
}

/** The sandbox front door: every form registered with the catalog, and the demos, as links into their routes. */
export default function HomePage(): React.JSX.Element {
    const formCatalogService = setup.get<IFormCatalogService>(IFormCatalogService);

    return (
        <div className="container py-4" style={{ maxWidth: 900 }}>
            <h4 className="mb-1">Forms Sandbox</h4>
            <p className="text-muted">Pick a form to start a new one, or a demo to exercise a piece of the report editor.</p>

            <h6 className="text-uppercase text-muted mt-4 mb-2">Forms</h6>
            <FAsyncLoader<Array<IHomeLinkProps>> op={async () => getFormLinks(await formCatalogService.getLatestVersions())}>
                {(links) => (
                    <FListGroup>
                        {links.map(link => <HomeLink key={link.path ?? link.title} {...link} />)}
                    </FListGroup>
                )}
            </FAsyncLoader>

            <h6 className="text-uppercase text-muted mt-4 mb-2">Demos</h6>
            <FListGroup>
                {demoRoutes.map(demo => (
                    <HomeLink key={demo.path} description={demo.description} path={demo.path} title={demo.title} />
                ))}
            </FListGroup>
        </div>
    );
}
