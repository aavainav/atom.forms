import { SetURLSearchParams } from "react-router";
import { importKey } from "@common/crypto";
import { userPreferenceSchema, IFormIdentity, IReportData, IReportReference, IUserPreferences, FormType, ReadOnlyFields } from "@forms/core";
import { IDemoCitationData } from "@forms/demo-citation";
import { IDemoCrash202610Data } from "@forms/demo-crash";
import { IDemoWarningData } from "@forms/demo-warning";
import { IGAUTCData } from "@forms/ga-utc";
import { IPublicContactOrWarningData } from "@forms/public-contact-or-warning";
import { AuditRecord, IReadDataResult, IReportEditorDataManager, IReportPreset, IReportTemplate, IReviewComment } from "@forms/report-editor";
import { IS438Data } from "@forms/s438";
import { ITR310Data } from "@forms/tr310";

import { getCitationReport, getCrashReport, getDraftCitationReport, getWarningReport, IHeldReport } from "./example-held-reports";
import { mockCitations } from "./mock-citation-data";
import { mockDemoCitationRecords } from "./mock-demo-citation-data";
import { mockDemoCrashRecords } from "./mock-demo-crash-data";
import { mockDemoWarningRecords } from "./mock-demo-warning-data";
import { mockGAUTCRecords } from "./mock-ga-utc-data";
import { mockPublicContactOrWarningRecords } from "./mock-public-contact-or-warning-data";
import { mockTR310Records } from "./mock-tr310-data";

/** How the host writes a number it deals, from its place in the sequence. */
type NumberFormat = (sequence: number) => string;

/** A starting point for a new report: the presets it names, laid down in order, and then its own data on top. */
interface IExampleTemplate<TData extends object> extends IReportTemplate {
    readonly data?: Partial<TData>;
    /** The ids of the form's presets to start from, in the order they are laid down. */
    readonly presets?: ReadonlyArray<string>;
    readonly readOnlyFields?: ReadOnlyFields<TData>;
}

/** The fixtures for one form, in that form's own published data contract. */
interface IExampleForm<TData extends object> {
    /** The form the fixtures belong to. A record is stamped with this, since a contract carries no identity of its own. */
    readonly identity: Required<IFormIdentity>;
    /** The form type a record loaded for this form is stamped with. */
    readonly type: FormType;
    /** The fixtures, keyed by the scenario the `?record=` query param names. */
    readonly records: Record<string, TData>;
    /** The pieces the templates are built from, which an officer can also apply to a report already under way. Typed against the form's own contract, so a misspelled key in a preset's `readOnlyFields` is a compile error, not a silent no-op lock. */
    readonly presets?: ReadonlyArray<IReportPreset<TData>>;
    /** What a new report can start from. The one flagged as the default replaces the form's own, so it is where a settled value is locked for every report. */
    readonly templates?: ReadonlyArray<IExampleTemplate<TData>>;
    /** How the host writes the numbers it deals for this form, by the page each is for, each such page counting on its own; any other page takes a ticket number, the year and ten digits, from the form's one sequence. */
    readonly numberFormats?: Readonly<Record<string, NumberFormat>>;
    /** Tells the report this form holds for `?record=held`, as of the given time: its own id, where it stands, and the history and comments the people who worked on it left. */
    readonly held?: (now: number) => IHeldReport;
    /** The forms a person on this report can have another report started on; a form without any is not offered "Start a report for a person". */
    readonly childForms?: ReadonlyArray<Required<IFormIdentity>>;
}

/** What the host keeps beside a record, apart from the record itself. */
type Kept = "audit" | "comments";

/** Declares one form's fixtures, pinning the contract its records and defaults are typed against. */
function defineForm<TData extends object>(form: IExampleForm<TData>): IExampleForm<any> {
    return form;
}

/** The fixtures each form is served from; a form with none gets no data manager. */
const forms: ReadonlyArray<IExampleForm<any>> = [
    defineForm<IDemoCitationData>({
        identity: { name: "Demo Citation", version: "1.0" },
        type: "citation",
        records: mockDemoCitationRecords,
        templates: [
            { id: "standard", title: "Citation", description: "A blank demo citation, sent to the demo court.", isDefault: true, data: { courtName: "Demo Municipal Court" } }
        ]
        // its citation numbers come through the data manager's numbers store, one for each charge
    }),
    defineForm<IDemoCrash202610Data>({
        identity: { name: "Demo Crash Report", version: "2026-10" },
        type: "crash",
        records: mockDemoCrashRecords,
        numberFormats: {
            // numbered like SCDPS's: the year's last two digits and five more, 2600001
            "collision-page": sequence => `${String(new Date().getFullYear()).slice(-2)}${String(sequence).padStart(5, "0")}`
        },
        templates: [
            { id: "standard", title: "Crash report", description: "A blank demo crash report, investigated by the demo officer.", isDefault: true, data: { officerName: "Sgt. Rivera", officerBadgeNumber: "4471" } }
        ],
        // a person on it can be cited on the demo citation, or warned on the demo warning
        childForms: [{ name: "Demo Citation", version: "1.0" }, { name: "Demo Warning", version: "1.0" }]
    }),
    defineForm<IDemoWarningData>({
        identity: { name: "Demo Warning", version: "1.0" },
        type: "warning",
        records: mockDemoWarningRecords,
        numberFormats: {
            // a W, the year's last two digits and five more: W2600001
            "warning-page": sequence => `W${String(new Date().getFullYear()).slice(-2)}${String(sequence).padStart(5, "0")}`
        },
        templates: [
            { id: "standard", title: "Warning", description: "A blank demo warning, issued by the demo officer.", isDefault: true, data: { officerName: "Sgt. Rivera", officerBadgeNumber: "4471" } }
        ]
    }),
    defineForm<IGAUTCData>({
        identity: { name: "GA Uniform Traffic Citation", version: "1.0" },
        type: "citation",
        records: mockGAUTCRecords,
        // no default of its own, so a new citation starts as the form makes it; a template needs no presets either
        templates: [
            {
                id: "georgia-driver",
                title: "Georgia driver",
                description: "A Georgia license, address and plates.",
                data: {
                    vehicleRegistrationState: { value: "GA", description: "GEORGIA" },
                    violatorLicenseState: { value: "GA", description: "GEORGIA" },
                    violatorState: { value: "GA", description: "GEORGIA" }
                }
            }
        ],
        held: getDraftCitationReport
    }),
    defineForm<IPublicContactOrWarningData>({
        identity: { name: "SC Form 432 - Public Contact / Warning", version: "1.0" },
        type: "none",
        records: mockPublicContactOrWarningRecords,
        presets: [
            // the agency name is settled and locked; the city stays editable
            {
                id: "columbia-pd",
                title: "Columbia Police Department",
                data: { agencyCity: "Columbia", agencyName: "Columbia Police Department" },
                readOnlyFields: { agencyName: true }
            }
        ],
        templates: [
            { id: "standard", title: "Public contact", description: "The agency's own record, with nothing else chosen.", isDefault: true, presets: ["columbia-pd"] },
            { id: "speeding-stop", title: "Speeding stop", description: "A moving violation, stopped for speeding.", presets: ["columbia-pd"], data: { natureSpeeding: true, primaryReasonMovingViolation: true } },
            { id: "motorist-assistance", title: "Motorist assistance", description: "Contact only, to help a motorist.", presets: ["columbia-pd"], data: { natureContactOnly: true, primaryReasonMotoristAssistance: true } }
        ],
        held: getWarningReport
    }),
    defineForm<ITR310Data>({
        identity: { name: "SC TR-310 - Traffic Collision Report", version: "1.0" },
        type: "crash",
        records: mockTR310Records,
        numberFormats: {
            // SCDPS numbers a crash report by the year's last two digits and five more: 2600001
            "collision-page": sequence => `${String(new Date().getFullYear()).slice(-2)}${String(sequence).padStart(5, "0")}`,
            // and each unit's FR-10 as XX and six digits: XX-000001
            "unit-page": sequence => `XX-${String(sequence).padStart(6, "0")}`
        },
        // no default of its own; these two are built wholly from presets, to show a template needing no data beside them
        presets: [
            {
                id: "rear-end",
                title: "Rear-end collision",
                group: "Collisions",
                data: {
                    conditionsMannerOfCollision: { value: "20", description: "FRONT TO REAR" },
                    harmfulEventFirst: { value: "22", description: "MOVING MOTOR VEHICLE" },
                    harmfulEventLocation: { value: "05", description: "ROADWAY" }
                }
            },
            {
                id: "wet-daylight",
                title: "Wet road, rain, daylight",
                group: "Conditions",
                data: {
                    conditionsLight: { value: "01", description: "DAYLIGHT" },
                    conditionsRoadSurface: { value: "02", description: "WET" },
                    conditionsWeatherFirst: { value: "02", description: "RAIN" }
                }
            },
            // sets data on several pages, paired by position; the form numbers them, and headerUnitCount is left to the officer.
            // a report opens with its first person and unit linked, so only the second pair carries ids
            {
                id: "mv-and-pedestrian",
                title: "Motor vehicle and pedestrian",
                group: "Collisions",
                description: "One vehicle, its driver, and a pedestrian.",
                data: {
                    units: [
                        { unitTypeUnit: { value: "01", description: "AUTOMOBILE" } },
                        { unitHeaderUnitId: "unit-2" }
                    ],
                    persons: [
                        { personHeaderPersonType: { value: "1", description: "MV DRIVER" } },
                        { personHeaderUnitId: "unit-2", personHeaderPersonType: { value: "3", description: "NON-MOTORIST" }, nonMotoristUnitType: { value: "64", description: "PEDESTRIAN" } }
                    ]
                }
            }
        ],
        templates: [
            { id: "rear-end-collision", title: "Rear-end collision", description: "One vehicle into the back of another, on the roadway.", presets: ["rear-end"] },
            { id: "rear-end-collision-rain", title: "Rear-end collision in the rain", description: "The same, on a wet road in daylight.", presets: ["rear-end", "wet-daylight"] },
            { id: "mv-and-pedestrian-collision", title: "Motor vehicle and pedestrian", description: "A collision between a vehicle and a pedestrian, with a page for each.", presets: ["mv-and-pedestrian"] }
        ],
        held: getCrashReport,
        // a person on it can be cited on the S438, or warned on SC 432
        childForms: [{ name: "S438 Citation", version: "1.0" }, { name: "SC Form 432 - Public Contact / Warning", version: "1.0" }]
    }),
    defineForm<IS438Data>({
        identity: { name: "S438 Citation", version: "1.0" },
        type: "citation",
        records: mockCitations,
        presets: [
            // the court is stamped and locked, under either blank form; the trial date and time stay editable
            {
                id: "columbia-court",
                title: "Columbia Municipal Court",
                variants: ["court", "trial"],
                data: {
                    courtName: "Columbia Municipal Court", courtCity: "Columbia", courtState: { value: "SC", description: "SOUTH CAROLINA" },
                    trialCourtName: "Columbia Municipal Court", trialCourtCity: "Columbia", trialCourtState: { value: "SC", description: "SOUTH CAROLINA" }
                },
                readOnlyFields: { courtName: true, trialCourtName: true }
            },
            // the trial copy alone holds the time the court sits, so this one is for trial citations and greyed out on a court one
            {
                id: "morning-session",
                title: "Morning session",
                description: "The court sits at 0900.",
                variants: ["trial"],
                data: { trialCourtTimeOfTrial: "0900" }
            }
        ],
        templates: [
            { id: "standard", title: "Citation", description: "The agency's own citation, with nothing else chosen.", isDefault: true, presets: ["columbia-court"] },
            {
                id: "speeding-15-over",
                title: "Speeding, 15 over",
                description: "Fifteen miles per hour over the posted limit.",
                presets: ["columbia-court"],
                data: { violationDescription: "Speeding, 15 mph over posted limit", violationScPoints: 4, violationSectionNumber: "56-05-1520" }
            },
            {
                id: "stop-sign",
                title: "Failure to stop at a stop sign",
                presets: ["columbia-court"],
                data: { violationDescription: "Failure to stop at a stop sign", violationSectionNumber: "56-05-2110" }
            }
        ],
        held: getCitationReport
    })
];

/** Builds the data manager for one form from fixtures and sessionStorage, with `?record=`, `?template=` and `&reset=1` picking what it reads. */
export function createExampleDataManager(identity: IFormIdentity, searchParams: URLSearchParams, setSearchParams: SetURLSearchParams, keepsHistory = false): IReportEditorDataManager | undefined {
    const form = findForm(identity);

    if (!form) {
        return undefined;
    }

    const { childForms, templates } = form;

    return {
        // the sandbox plays no agency; /demo/form-settings does
        formSettings: null,
        preferences: {
            read: async () => readPreferences(),
            write: async preferences => sessionStorage.setItem(preferencesKey, JSON.stringify(preferences))
        },
        // the report as the officer left it, kept encrypted beside the record so a reload offers to resume it
        snapshots: {
            maxAge: snapshotMaxAge,
            delete: async () => sessionStorage.removeItem(getSnapshotKey(form.identity)),
            getKey: getSandboxKey,
            read: async () => sessionStorage.getItem(getSnapshotKey(form.identity)) ?? undefined,
            write: async text => sessionStorage.setItem(getSnapshotKey(form.identity), text)
        },
        record: {
            read: async (reason, template) => {
                if (searchParams.has("reset")) {
                    clearExampleData(form.identity);
                }

                const scenario = searchParams.get("record") ?? searchParams.get("citation");

                if (reason === "new" || scenario === "new") {
                    if (reason === "new") {
                        // stamps the url with what is on screen, so a refresh reads the same new form back
                        const stamped = new URLSearchParams(searchParams);
                        stamped.set("record", "new");

                        if (template) {
                            stamped.set("template", template);
                        }
                        else {
                            stamped.delete("template");
                        }

                        if (stamped.toString() !== searchParams.toString()) {
                            setSearchParams(stamped, { replace: true });
                        }
                    }

                    // a new report has no history, and what was kept belonged to the one it replaces
                    if (keepsHistory) {
                        setKept(form.identity, "audit", []);
                        setKept(form.identity, "comments", []);
                    }

                    // a new record starts from the asked or default template, never a stale saved record
                    return resolveTemplate(form, template ?? templates?.find(entry => entry.isDefault)?.id);
                }

                const saved = getSavedData(form.identity);
                if (saved) {
                    // the status, workflow history, audit and comments are kept beside the record
                    return {
                        ...(keepsHistory ? { audit: getKept<AuditRecord>(form.identity, "audit"), comments: getKept<IReviewComment>(form.identity, "comments") } : {}),
                        data: saved,
                        status: saved.status,
                        workflow: saved.workflow
                    };
                }

                if (!scenario) {
                    return undefined;
                }

                const held = scenario === "held" ? form.held?.(Date.now()) : undefined;

                if (held) {
                    // what the host keeps starts as what the report's people left, and grows as it is worked on
                    if (keepsHistory) {
                        setKept(form.identity, "audit", held.audit);
                        setKept(form.identity, "comments", held.comments);
                    }

                    return {
                        audit: held.audit,
                        comments: held.comments,
                        data: { ...stamp(form, form.records.full), id: held.id, revision: held.revision, status: held.status },
                        status: held.status,
                        workflow: held.workflow
                    };
                }

                return { data: stamp(form, form.records[scenario] ?? form.records.full) };
            },
            write: async data => sessionStorage.setItem(getStorageKey(form.identity), JSON.stringify(data))
        },
        numbers: {
            // deals the next number from the sequence kept for the form, for each box it numbers: a new report's first charge, and each one added;
            // the number may be for a report another starts, so the format is that form's own
            assign: async (identity, page) => nextNumber(identity, page.page, findForm(identity)?.numberFormats?.[page.page]),
            // a real host voids or returns it as its rules say; the sandbox only says so
            release: async (identity, number, page) => console.info(`${identity.name}: number ${number} released from ${page.page} ${page.pageOrdinal + 1}`)
        },
        childReports: childForms ? {
            // kept as the child form's saved record, replacing any before it; the link goes into this report's record too
            create: async (report: IReportData, link: IReportReference): Promise<void> => {
                sessionStorage.setItem(getStorageKey(report), JSON.stringify(report));

                // into the record as well as the open form, so a report closed to editing keeps it too
                const saved = getSavedData(form.identity);
                if (saved && saved.id === report.source?.id) {
                    sessionStorage.setItem(getStorageKey(form.identity), JSON.stringify({ ...saved, linkedReports: [...(saved.linkedReports ?? []), link] }));
                }
            },
            // each starts from its own default template, as a new report on it would
            forms: childForms.map(child => ({ identity: child, read: async () => readChildStart(child) }))
        } : null,
        // the presets are the host's own and the officer's, the officer's first; the officer's are kept apart from the record, so a reset does not lose them
        presets: {
            create: async preset => setPersonalPresets(form.identity, [...getPersonalPresets(form.identity).filter(kept => kept.id !== preset.id), preset]),
            delete: async id => setPersonalPresets(form.identity, getPersonalPresets(form.identity).filter(preset => preset.id !== id)),
            read: async () => [...getPersonalPresets(form.identity), ...(form.presets ?? [])]
        },
        // what the picker lists, without the data each is built from -- that comes with `read`, when one is chosen
        templates: templates ? { read: async (): Promise<ReadonlyArray<IReportTemplate>> => templates.map(({ description, group, id, isDefault, title }) => ({ description, group, id, isDefault, title })) } : null,
        audit: keepsHistory ? {
            // append-only: the records are new to the host, matched by id, so a record handed over twice is kept once
            write: async (records: ReadonlyArray<AuditRecord>): Promise<void> => {
                const kept = getKept<AuditRecord>(form.identity, "audit");
                const known = new Set(kept.map(record => record.id));

                setKept(form.identity, "audit", [...kept, ...records.filter(record => !known.has(record.id))]);
            }
        } : null,
        comments: keepsHistory ? {
            // all of them each time, since a comment can be resolved as well as added
            write: async (comments: ReadonlyArray<IReviewComment>): Promise<void> => setKept(form.identity, "comments", comments)
        } : null
    };
}

/** Forgets the record saved for the given form, and the audit history and comments kept beside it, so that it is read from its fixture again. */
export function clearExampleData(identity: IFormIdentity): void {
    sessionStorage.removeItem(getStorageKey(identity));
    sessionStorage.removeItem(getStorageKey(identity, "audit"));
    sessionStorage.removeItem(getStorageKey(identity, "comments"));
    sessionStorage.removeItem(getSnapshotKey(identity));
}

/** Forgets the presets the officer saved for the given form. They outlive a reset of the record, so this is the only thing that clears them. */
export function clearExamplePresets(identity: IFormIdentity): void {
    sessionStorage.removeItem(getPresetsKey(identity));
}

/** Whether this host holds a report to load for the given form, which is how the "Load test data" option knows whether to offer itself. */
export function hasExampleHeldReport(identity: IFormIdentity): boolean {
    return !!forms.find(entry => entry.identity.name === identity.name && entry.identity.version === identity.version)?.held;
}

/** The key this host keeps the user's preferences under: one sandbox user's worth, across every form. */
const preferencesKey = "example-data:preferences";

/** The preferences this host keeps, validated as they come back; nothing when there are none or they no longer fit. */
function readPreferences(): IUserPreferences | undefined {
    const stored = sessionStorage.getItem(preferencesKey);
    const result = stored ? userPreferenceSchema.safeParse(JSON.parse(stored)) : undefined;

    return result?.success ? result.data : undefined;
}

/** How long this host keeps unsaved changes to resume: half a day, so a demo session never trips it. A real agency chooses its own; about 72 hours covers days off. */
const snapshotMaxAge = 12 * 60 * 60 * 1000;

/** Stands in for the key an agency's server hands an officer after sign-in, held in memory only; a real key never sits in code. */
const sandboxKeyBytes = new Uint8Array([
    0x3a, 0x91, 0x5c, 0x0e, 0xd2, 0x47, 0xb8, 0x16, 0x6f, 0xe3, 0x29, 0x84, 0x0b, 0xc5, 0x72, 0x9d,
    0x58, 0x1e, 0xa6, 0x33, 0xfb, 0x04, 0x8c, 0x67, 0xd9, 0x20, 0x4e, 0xb1, 0x95, 0x7a, 0x13, 0xec
]);

let sandboxKey: Promise<CryptoKey> | undefined;

/** The sandbox's key, imported once. */
function getSandboxKey(): Promise<CryptoKey> {
    sandboxKey ??= importKey(sandboxKeyBytes);
    return sandboxKey;
}

/** The fixtures for the given form, or nothing for a form this host doesn't serve. */
function findForm(identity: IFormIdentity): IExampleForm<any> | undefined {
    return forms.find(entry => entry.identity.name === identity.name && entry.identity.version === identity.version);
}

/** Returns what was kept beside the record for the given form, or nothing when nothing has been. */
function getKept<T>(identity: IFormIdentity, kept: Kept): ReadonlyArray<T> {
    const stored = sessionStorage.getItem(getStorageKey(identity, kept));
    return stored ? JSON.parse(stored) as ReadonlyArray<T> : [];
}

/** Returns the presets the officer saved for the given form. They have a key of their own and are never cleared with the record, since they belong to the officer, not to the report. */
function getPersonalPresets(identity: IFormIdentity): ReadonlyArray<IReportPreset<any>> {
    const stored = sessionStorage.getItem(getPresetsKey(identity));
    return stored ? JSON.parse(stored) as ReadonlyArray<IReportPreset<any>> : [];
}

/** The key the officer's presets for the given form are kept under. */
function getPresetsKey({ name, version }: IFormIdentity): string {
    return `example-data:${name}@${version}:presets`;
}

/** Returns the record last saved for the given form, or undefined when nothing has been saved for it. */
function getSavedData(identity: IFormIdentity): IReportData | undefined {
    const saved = sessionStorage.getItem(getStorageKey(identity));
    return saved ? JSON.parse(saved) as IReportData : undefined;
}

/** The key the report as the officer left it is kept under for the given form. */
function getSnapshotKey({ name, version }: IFormIdentity): string {
    return `example-data:${name}@${version}:snapshot`;
}

/** Keyed by identity so a record saved for one form is never read back into another. What is kept beside it has a key of its own. */
function getStorageKey({ name, version }: IFormIdentity, kept?: Kept): string {
    return `example-data:${name}@${version}${kept ? `:${kept}` : ""}`;
}

/** The key the ticket sequence for the given form is kept under. It belongs to the host, not to a report, so a reset of the record does not rewind it. */
function getTicketKey({ name, version }: IFormIdentity): string {
    return `example-data:${name}@${version}:ticket`;
}

/** Whether the value is an object that holds others by key, as a value in a record is, rather than an array of them or nothing. */
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Lays `next` over `base`: objects merge key by key, and anything else -- a value, or a list of pages -- is replaced by the later. */
function merge<T extends Record<string, unknown>>(base: T, next: T): T {
    const merged: Record<string, unknown> = { ...base };

    for (const [key, value] of Object.entries(next)) {
        const current = merged[key];
        merged[key] = isRecord(current) && isRecord(value) ? merge(current, value) : value;
    }

    return merged as T;
}

/** A citation's ticket number: the year, then a count of ten digits, as the mock records carry. */
function formatTicketNumber(sequence: number): string {
    return `${new Date().getFullYear()}${String(sequence).padStart(10, "0")}`;
}

/** Deals the next number in a sequence the host keeps for the given form: a page with a format of its own counts on its own, written that way; the rest share the form's ticket sequence. */
function nextNumber(identity: IFormIdentity, page?: string, format?: NumberFormat): string {
    const key = format && page ? `${getTicketKey(identity)}:${page}` : getTicketKey(identity);
    const next = Number(sessionStorage.getItem(key) ?? 0) + 1;

    sessionStorage.setItem(key, String(next));

    return (format ?? formatTicketNumber)(next);
}

/** What a new report on the given form starts from, when another report starts one: its default template, or nothing when it has none. */
function readChildStart(identity: IFormIdentity): IReadDataResult | undefined {
    const child = findForm(identity);
    return child && resolveTemplate(child, child.templates?.find(entry => entry.isDefault)?.id);
}

/** Puts together what a new report starts with: the presets the template names, in order, and then its own data on top. Nothing without a template, so the form starts as it makes itself. */
function resolveTemplate(form: IExampleForm<any>, id?: string): IReadDataResult | undefined {
    const template = id === undefined ? undefined : form.templates?.find(entry => entry.id === id);

    if (id !== undefined && !template) {
        throw new Error(`"${form.identity.name}" has no template called "${id}".`);
    }

    if (!template) {
        return undefined;
    }

    let data: Record<string, unknown> = {};
    let readOnlyFields: ReadOnlyFields<any> = {};

    for (const presetId of template.presets ?? []) {
        const preset = form.presets?.find(entry => entry.id === presetId);

        if (!preset) {
            throw new Error(`The "${id}" template of "${form.identity.name}" names a preset, "${presetId}", that it has not got.`);
        }

        data = merge(data, preset.data);
        readOnlyFields = merge(readOnlyFields, preset.readOnlyFields ?? {});
    }

    return { data: stamp(form, merge(data, template.data ?? {})), readOnlyFields: merge(readOnlyFields, template.readOnlyFields ?? {}) };
}

/** Keeps what the host holds beside the record for the given form, replacing what was kept. */
function setKept(identity: IFormIdentity, kept: Kept, values: ReadonlyArray<unknown>): void {
    sessionStorage.setItem(getStorageKey(identity, kept), JSON.stringify(values));
}

/** Keeps the presets the officer saved for the given form, replacing what was kept. Every one of them is theirs, so each is marked as personal. */
function setPersonalPresets(identity: IFormIdentity, presets: ReadonlyArray<IReportPreset<any>>): void {
    sessionStorage.setItem(getPresetsKey(identity), JSON.stringify(presets.map(preset => ({ ...preset, isPersonal: true }))));
}

/** A fixture is the target form's own contract, which carries no identity of its own, so the host stamps the one it is loading -- the same identity a save is stamped with. */
function stamp(form: IExampleForm<any>, data: object): IReportData {
    return { ...data, ...form.identity, status: "draft", type: form.type };
}
