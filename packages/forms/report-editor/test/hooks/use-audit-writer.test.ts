import { act, createElement } from "react";
import { describe, expect, it, vi, Mock } from "vitest";
import { fake, mount as mountElement, unmountAll } from "@common/testing";
import { ControllerManager, PageModel, RuleCollection } from "@forms/core";
import { IAuditController, AuditRecord } from "@forms/feature-audit";

import { useAuditWriter } from "../../src/hooks/use-audit-writer";
import { IReportEditorDataManager } from "../../src/services/report-editor";
import { dataManagerWith } from "../fixtures/data-manager";
import { fakeForm } from "../fixtures/fake-form";

/** How the host is handed the audit records. */
type WriteAudit = NonNullable<IReportEditorDataManager["writeAudit"]>;

const loaded: AuditRecord = { at: 1, form: { id: "form-0", name: "Fake Form", revision: 0, version: "1.0" }, id: "loaded-1", isDiagnostic: false, kind: "saved", role: "author" };

/** A component whose only job is to call the hook, since no testing library is installed to render a bare hook. */
function Harness({ controllers, dataManager, onError }: { readonly controllers: ControllerManager; readonly dataManager?: Partial<IReportEditorDataManager<any>>; readonly onError: (message: string) => void }): null {
    useAuditWriter(controllers, dataManager && dataManagerWith(dataManager), onError);
    return null;
}

/** Mounts the hook over a form the audit controller records, with the data manager given. */
function mount(dataManager?: Partial<IReportEditorDataManager<any>>) {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm({ getRuleCollection: () => new RuleCollection([]), getPagesFor: () => [fake<PageModel>(PageModel)] }));

    const audit = controllers.getController<IAuditController>(IAuditController);
    const onError = vi.fn();
    const harness = (next = dataManager, handler: (message: string) => void = onError) => createElement(Harness, { controllers, dataManager: next, onError: handler });
    const mounted = mountElement(harness());
    const render = (next = dataManager, handler: (message: string) => void = onError): void => mounted.render(harness(next, handler));

    return { audit, controllers, onError, render };
}

/** Every record the data manager has been handed, in order. */
function written(writeAudit: Mock<WriteAudit>): Array<string> {
    return writeAudit.mock.calls.flatMap(call => call[0].map(record => record.kind));
}

describe("useAuditWriter", () => {
    it("hands over what was raised before it mounted, such as the form opening", async () => {
        const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
        mount({ writeAudit });

        await act(async () => { await Promise.resolve(); });

        expect(written(writeAudit)).toEqual(["form-opened"]);
    });

    it("hands over each record once, only the ones it has not handed over yet", async () => {
        const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
        const { audit } = mount({ writeAudit });

        await act(async () => { audit.recordSaved(); });
        await act(async () => { audit.recordSaveFailed(); });

        expect(written(writeAudit)).toEqual(["form-opened", "saved", "save-failed"]);
    });

    it("does not hand back the history that was loaded for the report", async () => {
        const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
        const { audit } = mount({ writeAudit });

        await act(async () => { audit.load([loaded]); });
        await act(async () => { audit.recordSaved(); });

        const ids = writeAudit.mock.calls.flatMap(call => call[0].map(record => record.id));

        expect(ids).not.toContain("loaded-1");
        expect(ids).toHaveLength(2);
    });

    it("writes one at a time, following records that land mid-write with one write of them all", async () => {
        const finishes: Array<() => void> = [];
        const writeAudit = vi.fn((_records: ReadonlyArray<AuditRecord>) => new Promise<void>(resolve => { finishes.push(resolve); }));
        const { audit } = mount({ writeAudit });

        await act(async () => { audit.recordSaved(); });
        await act(async () => { audit.recordSaveFailed(); });

        expect(writeAudit).toHaveBeenCalledTimes(1);

        await act(async () => { finishes[0](); });

        expect(writeAudit).toHaveBeenCalledTimes(2);
        expect(writeAudit.mock.calls[1][0].map(record => record.kind)).toEqual(["saved", "save-failed"]);

        await act(async () => { finishes[1](); });

        expect(writeAudit).toHaveBeenCalledTimes(2);
    });

    it("reports records that cannot be written, and hands them over again with the next", async () => {
        const writeAudit = vi.fn<WriteAudit>().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
        const { audit, onError } = mount({ writeAudit });

        await act(async () => { await Promise.resolve(); });

        expect(onError).toHaveBeenCalledWith("The audit history could not be saved.");

        await act(async () => { audit.recordSaved(); });

        expect(writeAudit.mock.calls[1][0].map((record: AuditRecord) => record.kind)).toEqual(["form-opened", "saved"]);
    });

    it("holds records for a data manager that cannot write them, and hands them over once one can", async () => {
        const { audit, render } = mount({});
        const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);

        await act(async () => { audit.recordSaved(); });
        render({ writeAudit });
        await act(async () => { audit.recordSaveFailed(); });

        expect(written(writeAudit)).toEqual(["form-opened", "saved", "save-failed"]);
    });

    it("does not hand records over a second time when the host gives it a new error handler", async () => {
        const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
        const { audit, render } = mount({ writeAudit });

        await act(async () => { audit.recordSaved(); });
        render({ writeAudit }, vi.fn());
        await act(async () => { audit.recordSaveFailed(); });

        expect(written(writeAudit)).toEqual(["form-opened", "saved", "save-failed"]);
    });

    it("hands over the form's close when the manager closes, and its restoring when it is reopened, without repeating anything", async () => {
        const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
        const { controllers } = mount({ writeAudit });
        await act(async () => { await Promise.resolve(); });
        writeAudit.mockClear();

        await act(async () => { controllers.close(); });
        await act(async () => { controllers.reopen(); });

        expect(written(writeAudit)).toEqual(["form-closed", "form-restored"]);
    });

    it("hands over the form's close when the manager is let go, and then stops writing", async () => {
        const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
        const { audit, controllers } = mount({ writeAudit });
        await act(async () => { await Promise.resolve(); });
        writeAudit.mockClear();

        await act(async () => {
            controllers.retain();
            controllers.release();
            await Promise.resolve();
        });
        await act(async () => { audit.recordSaved(); });

        expect(written(writeAudit)).toEqual(["form-closed"]);
    });

    it("keeps writing after it unmounts, since it lasts as long as the manager does", async () => {
        const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
        const { audit } = mount({ writeAudit });
        await act(async () => { await Promise.resolve(); });
        writeAudit.mockClear();

        unmountAll();
        audit.recordSaved();
        await Promise.resolve();

        expect(written(writeAudit)).toEqual(["saved"]);
    });
});
