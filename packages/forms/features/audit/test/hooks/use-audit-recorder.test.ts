import { createElement, StrictMode } from "react";
import { describe, expect, it } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager } from "@forms/core";

import { useAuditRecorder } from "../../src/hooks/use-audit-recorder";
import { IAuditController } from "../../src/controllers/audit-controller";
import { AuditRecord } from "../../src/models/audit-record";
import { AuditService, IAuditService } from "../../src/services/audit";
import { fakeForm, IFakeFormOptions } from "../fixtures/fake-form";

interface IMount {
    readonly manager: ControllerManager;
    readonly records: Array<AuditRecord>;
    /** Hands the hook a different manager, as a host that opens another report does. */
    render(controllers: ControllerManager): void;
    unmount(): void;
}

/** A component whose only job is to call the hook, since no testing library is installed to render a bare hook. */
function Harness({ controllers }: { controllers: ControllerManager }): null {
    useAuditRecorder(controllers);
    return null;
}

function kinds(records: ReadonlyArray<AuditRecord>): Array<string> {
    return records.map(record => record.kind);
}

/** Mounts the hook for a freshly loaded form, with the records it forwards collected off a real service. */
function mount(options?: IFakeFormOptions, isStrict = false): IMount {
    const manager = new ControllerManager();
    manager.loadForm(fakeForm({ name: "Dana" }, options));

    const service = new AuditService();
    const records: Array<AuditRecord> = [];
    service.onRecord(record => records.push(record));

    const services = createServices(registration => registration.registerInstance(IAuditService, service));
    const recorder = (controllers: ControllerManager) => {
        const tree = createElement(ServicesContext.Provider, { value: services }, createElement(Harness, { controllers }));

        // React only sets effects up twice for a StrictMode that is the outermost element
        return isStrict ? createElement(StrictMode, undefined, tree) : tree;
    };

    const mounted = mountElement(recorder(manager));
    const { unmount } = mounted;
    const render = (controllers: ControllerManager): void => mounted.render(recorder(controllers));

    return { manager, records, render, unmount };
}

describe("useAuditRecorder", () => {
    it("forwards what was recorded while the form loaded, before it mounted", () => {
        const { records } = mount();

        expect(kinds(records)).toEqual(["form-opened"]);
    });

    it("marks the opening with the form's mode, and no other record", () => {
        expect(mount({ mode: "viewable" }).records[0]).toMatchObject({ kind: "form-opened", mode: "viewable" });
        expect(mount().records[0]).toMatchObject({ kind: "form-opened", mode: "editable" });

        const { manager, records } = mount({ mode: "viewable" });
        manager.getController<IAuditController>(IAuditController).recordSaved();

        expect(records[1]).not.toHaveProperty("mode");
    });

    it("forwards what is recorded while it is mounted", () => {
        const { manager, records } = mount();

        manager.getController<IAuditController>(IAuditController).recordSaved();

        expect(kinds(records)).toEqual(["form-opened", "saved"]);
    });

    it("forwards the pending edits and then the close when the manager closes", () => {
        const { manager, records } = mount();
        manager.getFormController().setForm(fakeForm({ name: "Riley" }));

        manager.close();

        expect(kinds(records)).toEqual(["form-opened", "fields-edited", "form-closed"]);
    });

    it("keeps forwarding after the manager closes, so a page restored from the cache is still recorded", () => {
        const { manager, records } = mount();

        manager.close();
        manager.reopen();
        manager.getController<IAuditController>(IAuditController).recordSaved();

        expect(kinds(records)).toEqual(["form-opened", "form-closed", "form-restored", "saved"]);
    });

    it("stops forwarding once the manager is let go", async () => {
        const { manager, records } = mount();

        manager.retain();
        manager.release();
        await Promise.resolve();
        manager.getController<IAuditController>(IAuditController).recordSaved();

        expect(kinds(records)).toEqual(["form-opened", "form-closed"]);
    });

    it("keeps forwarding after it unmounts, since it lasts as long as the manager does", () => {
        const { manager, records, unmount } = mount();

        unmount();
        manager.getController<IAuditController>(IAuditController).recordSaved();

        expect(kinds(records)).toEqual(["form-opened", "saved"]);
    });

    /** In development React sets an effect up, cleans it up and sets it up again at once. */
    it("forwards each record once for the remount React's StrictMode does in development", () => {
        const { manager, records } = mount(undefined, true);

        manager.getController<IAuditController>(IAuditController).recordSaved();

        expect(kinds(records)).toEqual(["form-opened", "saved"]);
    });

    it("forwards each record once when it renders again", () => {
        const { manager, records, render } = mount();

        render(manager);
        manager.getController<IAuditController>(IAuditController).recordSaved();

        expect(kinds(records)).toEqual(["form-opened", "saved"]);
    });

    it("forwards the records of a different manager when it is handed one", () => {
        const { records, render } = mount();
        const next = new ControllerManager();
        next.loadForm(fakeForm({ name: "Riley" }, { id: "form-2" }));

        render(next);
        next.getController<IAuditController>(IAuditController).recordSaved();

        expect(records.map(record => [record.kind, record.form.id])).toEqual([["form-opened", "form-1"], ["form-opened", "form-2"], ["saved", "form-2"]]);
    });
});
