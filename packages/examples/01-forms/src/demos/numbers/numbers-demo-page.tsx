import React, { useCallback, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { IDemoCitationData } from "@forms/demo-citation";
import { AuditRecord, IReportViewerDataManager, ReportViewer } from "@forms/report-viewer";

import NumbersHostPanel, { IHostCall, NextSave, NumberState } from "./numbers-host-panel";
import AuditLog from "../audit/audit-log";
import { fry } from "../../example-actors";
import { clearExampleData, createExampleDataManager } from "../../example-data";

const identity = { name: "Demo Citation", version: "1.0" };

/** No record named: the report the host saved, or a new one when it holds none. */
const params = new URLSearchParams();

/** The records that say what became of a number, and of a save. */
const numberKinds: ReadonlyArray<AuditRecord["kind"]> = ["number-released", "saved", "save-failed"];

/** The ticket number on each charge of a demo citation, in order. */
function getTicketNumbers(data: IDemoCitationData): Array<string> {
    return [data.chargeCitationNumber, ...(data.additionalCharges ?? []).map(charge => charge.chargeCitationNumber)].filter((number): number is string => !!number);
}

/** Demonstrates numbers the host deals: refused, reported in use, refused with the host's own reason, and released. */
export default function NumbersDemoPage(): React.JSX.Element {
    const [, setSearchParams] = useSearchParams();
    const [areNumbersOut, setAreNumbersOut] = useState(false);
    const [calls, setCalls] = useState<ReadonlyArray<IHostCall>>([]);
    const [doReleasesFail, setDoReleasesFail] = useState(false);
    const [hostMessage, setHostMessage] = useState("The court is closed on the date of the hearing.");
    const [nextSave, setNextSave] = useState<NextSave>("keep");
    const [numbers, setNumbers] = useState<ReadonlyMap<string, NumberState>>(new Map());
    const [session, setSession] = useState(0);
    const nextCallId = useRef(0);
    // read when the host answers a save, which happens after the render that chose it
    const nextSaveRef = useRef(nextSave);
    nextSaveRef.current = nextSave;

    const logCall = useCallback((call: IHostCall["call"], asked: string, answered: string, isRefused = false) => {
        setCalls(current => [{ answered, asked, at: Date.now(), call, id: nextCallId.current++, isRefused }, ...current]);
    }, []);

    const mark = useCallback((marked: ReadonlyArray<string>, state: NumberState) => {
        setNumbers(current => new Map([...current, ...marked.map(number => [number, state] as const)]));
    }, []);

    // the sandbox's own manager, made to refuse or fail on demand, with every number call and save logged
    const dataManager = useMemo((): IReportViewerDataManager | undefined => {
        const manager = createExampleDataManager(identity, params, setSearchParams);

        return manager && {
            ...manager,
            assignNumber: async (formIdentity, page) => {
                const asked = `${page.page} ${page.pageOrdinal + 1}`;

                if (areNumbersOut) {
                    logCall("assignNumber", asked, "refused: out of numbers", true);
                    throw new Error("Out of numbers.");
                }

                const number = await manager.assignNumber!(formIdentity, page);
                logCall("assignNumber", asked, number);
                mark([number], "dealt");

                return number;
            },
            releaseNumber: async (_, number, page) => {
                const asked = `${number} from ${page.page} ${page.pageOrdinal + 1}`;

                if (doReleasesFail) {
                    logCall("releaseNumber", asked, "refused: unreachable", true);
                    throw new Error("The host is unreachable.");
                }

                logCall("releaseNumber", asked, "released");
                mark([number], "released");
            },
            write: async data => {
                const held = getTicketNumbers(data as IDemoCitationData);
                const answer = nextSaveRef.current;
                // each failure is for one save, so the next shows the recovery
                setNextSave("keep");

                switch (answer) {
                    case "in-use":
                        logCall("write", held.join(", "), "numbers in use", true);
                        mark(held, "in use");
                        return { errors: [{ kind: "numbers-in-use", message: `Ticket number ${held.join(", ")} has already been used.`, numbers: held }] };
                    case "host":
                        logCall("write", held.join(", "), "host error", true);
                        return { errors: [{ kind: "host", message: hostMessage }] };
                    case "fail":
                        logCall("write", held.join(", "), "rejected: unreachable", true);
                        throw new Error("The report could not be saved: the host is unreachable.");
                    default:
                        await manager.write!(data);
                        logCall("write", held.join(", "), "kept");
                        mark(held, "saved");
                }
            }
        };
    }, [areNumbersOut, doReleasesFail, hostMessage, logCall, mark, setSearchParams]);

    /** Opens the report again, as a crash or a reload would: the saved one, or a new one when nothing was saved. */
    const reopen = (): void => setSession(current => current + 1);

    /** Forgets the saved report and its snapshot, and starts a new one; the host's sequence carries on, as a real one does. */
    const startOver = (): void => {
        clearExampleData(identity);
        setCalls([]);
        setNumbers(new Map());
        reopen();
    };

    return (
        <div className="d-flex flex-column">
            <div className="text-muted mb-3">
                The demo citation, with a host whose numbers you control. Choose what the host does on the right, then work the
                report: <strong>Add Page</strong> asks for a number, <strong>Save</strong> and <strong>Issue</strong> ask for any
                still missing, and <strong>Try again</strong> on the banner asks on demand. <strong>The next save</strong> applies
                to one save, then goes back to keeping it.
            </div>
            <div className="d-flex align-items-start" style={{ gap: "1rem" }}>
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    {/* keyed so reopening reads the report, and the snapshot, as a host opening it does */}
                    <ReportViewer key={session} identity={identity} dataManager={dataManager} role="author" settings={{ showOptions: true, user: fry }} />
                </div>
                <div style={{ width: 380, flexShrink: 0 }}>
                    <NumbersHostPanel
                        areNumbersOut={areNumbersOut}
                        calls={calls}
                        doReleasesFail={doReleasesFail}
                        hostMessage={hostMessage}
                        nextSave={nextSave}
                        numbers={numbers}
                        onAreNumbersOutChange={setAreNumbersOut}
                        onClearCalls={() => setCalls([])}
                        onDoReleasesFailChange={setDoReleasesFail}
                        onHostMessageChange={setHostMessage}
                        onNextSaveChange={setNextSave}
                        onReopen={reopen}
                        onStartOver={startOver}
                    />
                    <AuditLog kinds={numberKinds} />
                </div>
            </div>
        </div>
    );
}
