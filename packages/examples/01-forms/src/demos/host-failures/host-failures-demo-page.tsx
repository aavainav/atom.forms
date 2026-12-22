import React, { useCallback, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { IDemoCitationData } from "@forms/demo-citation";
import { AuditRecord, IReportEditorDataManager, ReportEditor } from "@forms/report-editor";

import { setup } from "../../report-editor-setup";
import HostFailuresPanel, { slowSaveSeconds, IHostCall, HostFailure, NextSave, NumberState } from "./host-failures-panel";
import AuditLog from "../audit/audit-log";
import { fry } from "../../example-actors";
import { clearExampleData, createExampleDataManager } from "../../example-data";

const demoCitation = { name: "Demo Citation", version: "1.0" };

/** A form the catalog holds no entry for, to open one that can't be. */
const unregistered = { name: "Unregistered Form", version: "1.0" };

/** No record named: the report the host saved, or a new one when it holds none. */
const params = new URLSearchParams();

/** The records that say what became of a number, and of a save. */
const failureKinds: ReadonlyArray<AuditRecord["kind"]> = ["number-released", "saved", "save-failed"];

/** The ticket number on each charge of a demo citation, in order. */
function getTicketNumbers(data: IDemoCitationData): Array<string> {
    return [data.chargeCitationNumber, ...(data.additionalCharges ?? []).map(charge => charge.chargeCitationNumber)].filter((number): number is string => !!number);
}

/** Demonstrates every failure a host can cause, and what the officer is told of each. */
export default function HostFailuresDemoPage(): React.JSX.Element {
    const [, setSearchParams] = useSearchParams();
    const [calls, setCalls] = useState<ReadonlyArray<IHostCall>>([]);
    const [failures, setFailures] = useState<ReadonlySet<HostFailure>>(new Set());
    const [hostMessage, setHostMessage] = useState("The court is closed on the date of the hearing.");
    const [isSlowSave, setIsSlowSave] = useState(false);
    const [isUnregistered, setIsUnregistered] = useState(false);
    const [nextSave, setNextSave] = useState<NextSave>("keep");
    const [numbers, setNumbers] = useState<ReadonlyMap<string, NumberState>>(new Map());
    const [session, setSession] = useState(0);
    const nextCallId = useRef(0);

    // read as the host answers, so the manager is built once and switching a failure doesn't hand the report editor a new one
    const failuresRef = useRef(failures);
    failuresRef.current = failures;
    const hostMessageRef = useRef(hostMessage);
    hostMessageRef.current = hostMessage;
    const isSlowSaveRef = useRef(isSlowSave);
    isSlowSaveRef.current = isSlowSave;
    const nextSaveRef = useRef(nextSave);
    nextSaveRef.current = nextSave;

    const logCall = useCallback((call: string, asked: string, answered: string, isRefused = false) => {
        setCalls(current => [{ answered, asked, at: Date.now(), call, id: nextCallId.current++, isRefused }, ...current]);
    }, []);

    const mark = useCallback((marked: ReadonlyArray<string>, state: NumberState) => {
        setNumbers(current => new Map([...current, ...marked.map(number => [number, state] as const)]));
    }, []);

    // the sandbox's own manager, keeping history, with each call logged and refused while its failure is switched on
    const dataManager = useMemo((): IReportEditorDataManager | undefined => {
        const manager = createExampleDataManager(demoCitation, params, setSearchParams, true);

        if (!manager) {
            return undefined;
        }

        /** Makes a call on the host, logged, refused in the host's words while the failure is switched on. */
        const attempt = async <TResult,>(failure: HostFailure, call: string, asked: string, run: () => Promise<TResult>, describe: (result: TResult) => string = () => "done"): Promise<TResult> => {
            if (failuresRef.current.has(failure)) {
                logCall(call, asked, "refused: unreachable", true);
                throw new Error("The host is unreachable.");
            }

            const result = await run();
            logCall(call, asked, describe(result));

            return result;
        };

        const audit = manager.audit!;
        const numbers = manager.numbers!;
        const preferences = manager.preferences!;
        const presets = manager.presets!;
        const snapshots = manager.snapshots!;

        return {
            ...manager,
            preferences: {
                read: () => attempt("preferences-read", "preferences.read", "the user's", () => preferences.read(), stored => stored ? "kept ones" : "none yet"),
                write: updated => attempt("preferences-write", "preferences.write", "the user's", () => preferences.write(updated))
            },
            snapshots: {
                ...snapshots,
                getKey: () => failuresRef.current.has("snapshot-key") ? Promise.reject(new Error("The key is unavailable.")) : snapshots.getKey(),
                write: text => attempt("snapshot-write", "snapshots.write", `${text.length} characters, encrypted`, () => snapshots.write(text))
            },
            record: {
                read: (reason, template) => attempt("read", "record.read", reason, () => manager.record.read(reason, template), result => result ? "a record" : "nothing"),
                write: async data => {
                    const held = getTicketNumbers(data as IDemoCitationData);
                    const answer = nextSaveRef.current;
                    // each failure is for one save, so the next shows the recovery
                    setNextSave("keep");

                    // a slow connection: whatever the host answers, it takes a while to say it
                    if (isSlowSaveRef.current) {
                        logCall("record.write", held.join(", "), `waiting ${slowSaveSeconds}s`);
                        await new Promise<void>(resolve => setTimeout(resolve, slowSaveSeconds * 1000));
                    }

                    switch (answer) {
                        case "in-use":
                            logCall("record.write", held.join(", "), "numbers in use", true);
                            mark(held, "in use");
                            return { errors: [{ kind: "numbers-in-use", message: `Ticket number ${held.join(", ")} has already been used.`, numbers: held }] };
                        case "host":
                            logCall("record.write", held.join(", "), "host error", true);
                            return { errors: [{ kind: "host", message: hostMessageRef.current }] };
                        case "fail":
                            logCall("record.write", held.join(", "), "rejected: unreachable", true);
                            throw new Error("The report could not be saved: the host is unreachable.");
                        default:
                            await manager.record.write!(data);
                            logCall("record.write", held.join(", "), "kept");
                            mark(held, "saved");
                            return undefined;
                    }
                }
            },
            numbers: {
                assign: async (formIdentity, page) => {
                    const number = await attempt("numbers", "numbers.assign", `${page.page} ${page.pageOrdinal + 1}`, () => numbers.assign(formIdentity, page), dealt => dealt);
                    mark([number], "dealt");

                    return number;
                },
                release: async (formIdentity, number, page) => {
                    await attempt("release", "numbers.release", `${number} from ${page.page} ${page.pageOrdinal + 1}`, () => numbers.release!(formIdentity, number, page), () => "released");
                    mark([number], "released");
                }
            },
            audit: {
                write: records => attempt("audit-write", "audit.write", `${records.length} record(s)`, () => audit.write(records))
            },
            presets: {
                create: preset => attempt("preset-write", "presets.create", preset.title, () => presets.create!(preset)),
                delete: id => attempt("preset-delete", "presets.delete", id, () => presets.delete!(id)),
                read: () => attempt("presets-read", "presets.read", "the list", () => presets.read(), listed => `${listed.length} preset(s)`)
            }
        };
    }, [logCall, mark, setSearchParams]);

    const switchFailure = (failure: HostFailure, isOn: boolean): void => {
        setFailures(current => {
            const next = new Set(current);

            if (isOn) {
                next.add(failure);
            } else {
                next.delete(failure);
            }

            return next;
        });
    };

    /** Opens the demo citation again, as a crash or a reload would: the saved report, or a new one when nothing was saved. */
    const reopen = (): void => {
        setIsUnregistered(false);
        setSession(current => current + 1);
    };

    /** Forgets the saved report and its snapshot, and starts a new one; the host's sequence carries on, as a real one does. */
    const startOver = (): void => {
        clearExampleData(demoCitation);
        setCalls([]);
        setNumbers(new Map());
        reopen();
    };

    /** Asks for a form the catalog doesn't hold, which can't be opened. */
    const openUnregistered = (): void => {
        setIsUnregistered(true);
        setSession(current => current + 1);
    };

    return (
        <div className="d-flex flex-column">
            <div className="text-muted mb-3">
                The demo citation, with a host you can make fail. Switch a failure on, then do what calls on it: <strong>Close and
                reopen</strong> for the opening failures; Add Page, Save, Issue and <strong>Try again</strong> for numbers; type and
                wait a few seconds for the background writes; the Presets panel for presets. Switch on slow saves, then type while one
                is under way, to see what was typed stay unsaved. Review comments aren't covered: they are only written for a report
                under review.
            </div>
            <div className="d-flex align-items-start" style={{ gap: "1rem" }}>
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    {/* keyed so reopening reads the report, and the snapshot, as a host opening it does */}
                    <ReportEditor
                        key={session}
                        setup={setup}
                        identity={isUnregistered ? unregistered : demoCitation}
                        dataManager={isUnregistered ? undefined : dataManager}
                        role="author"
                        settings={{ showOptions: true, user: fry }}
                    />
                </div>
                <div style={{ width: 380, flexShrink: 0 }}>
                    <HostFailuresPanel
                        calls={calls}
                        failures={failures}
                        hostMessage={hostMessage}
                        isSlowSave={isSlowSave}
                        nextSave={nextSave}
                        numbers={numbers}
                        onClearCalls={() => setCalls([])}
                        onFailureChange={switchFailure}
                        onHostMessageChange={setHostMessage}
                        onNextSaveChange={setNextSave}
                        onOpenUnregistered={openUnregistered}
                        onReopen={reopen}
                        onSlowSaveChange={setIsSlowSave}
                        onStartOver={startOver}
                    />
                    <AuditLog kinds={failureKinds} />
                </div>
            </div>
        </div>
    );
}
