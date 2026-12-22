import { IEvent, IEventListener, EventEmitter } from "@common/event-emitter";
import { createController, IControllerChangedEventArgs, IFormController, IFormIdentity, IPrintController, ISkippedFormSetting, ISnapshotController, ActivityEventArgs, Controller, FormModel, RegisterController } from "@forms/core";

import { IAuditFormIdentity, IPresetSkip, AuditRecord, AuditRecordDetail, AuditRecordDetailKind, SessionDiscardReason } from "../models/audit-record";
import { getChangedPaths } from "../utils/changed-paths";

declare module "@forms/core" {
    interface IControllerSnapshotMap {
        /** The records the session raised, carried on from when it is resumed. */
        "audit": ReadonlyArray<AuditRecord>;
    }
}

/** How long a form must sit idle, in milliseconds, before its edits are recorded together. */
export const editQuietPeriod = 1500;

/** The most records held for the next listener while nothing is listening; the oldest are dropped. */
export const maxPendingRecords = 100;

/** The kinds kept for troubleshooting a session rather than read as the report's history. */
const diagnosticKinds: ReadonlySet<AuditRecordDetailKind> = new Set(["layout-changed", "page-focused", "print-ended", "setting-skipped", "step-focused"]);

/** The form being watched, as last seen. */
interface IWatchedForm {
    readonly form: FormModel<any>;
    readonly identity: IAuditFormIdentity;
}

/** Defines the controller that turns what happens to a form into records. */
export interface IAuditController extends ISnapshotController<"audit"> {
    /** The history of the report the form is: what was loaded for it, then the records raised for it since. The same array until a record is added, so a subscriber can take it as its snapshot. */
    readonly history: ReadonlyArray<AuditRecord>;
    /** Raised for each record. Any raised while nothing listens are held for the next listener. */
    readonly onRecord: IEvent<AuditRecord>;
    /** Every record raised since the controller started, for whichever form, in the order they were raised. The same array until a record is added. */
    readonly session: ReadonlyArray<AuditRecord>;

    /** Records any edits still waiting out the quiet period. */
    flush(): void;
    /** Loads the history the host holds for the report, ahead of the records raised since. */
    load(records: ReadonlyArray<AuditRecord>): void;
    /** Records that the form was closed, once for each form opened. Edits still pending are recorded first. */
    recordClosed(): void;
    /** Records that report data was copied, naming the tab. */
    recordDataCopied(tab: string): void;
    /** Records that report data was shown, naming the tab. */
    recordDataViewed(tab: string): void;
    /** Records that a preset was deleted. */
    recordPresetDeleted(preset: string): void;
    /** Records that a preset was saved from the report, naming the fields it was saved from. */
    recordPresetSaved(preset: string, fields: ReadonlyArray<string>): void;
    /** Records each field a preset left alone, and why, one record for each. */
    recordPresetSkipped(preset: string, skipped: ReadonlyArray<IPresetSkip>): void;
    /** Records that another report was created for a person on the report, by their page's lasting id, on the form named. */
    recordReportCreated(page: string, reportForm: Required<IFormIdentity>): void;
    /** Records that the form was saved. */
    recordSaved(): void;
    /** Records that saving the form failed. */
    recordSaveFailed(): void;
    /** Records that a session the host kept was discarded: declined by the user, expired, or out of date. */
    recordSessionDiscarded(takenAt: number, reason: SessionDiscardReason): void;
    /** Records each of the host's settings the form left out, one record for each. */
    recordSettingsSkipped(skipped: ReadonlyArray<ISkippedFormSetting>): void;
}

/** Names the audit controller; its key matches its snapshot's, "audit". */
export const IAuditController = createController<IAuditController>("audit");

/** What the audit controller holds. */
interface IAuditControllerState {
    /** What is shown and exported: the records loaded for the report, then the session's for the form now on screen. */
    readonly history: ReadonlyArray<AuditRecord>;
    /** The history the host held for the report. */
    readonly loaded: ReadonlyArray<AuditRecord>;
    /** Every record raised since the controller started, for whichever form. */
    readonly session: ReadonlyArray<AuditRecord>;
}

/** Records what the form and print controllers report, and any other controller's activity; edits are found by diffing the mapper's extract. */
@RegisterController(IAuditController, { eager: true })
export class AuditController extends Controller<IAuditControllerState> implements IAuditController {
    protected readonly initialState: IAuditControllerState = { history: [], loaded: [], session: [] };

    private readonly _record = new EventEmitter<AuditRecord>(`${this.key}:record`, { onFirstListenerAdd: () => this.deliverPending() });

    private activityListener?: IEventListener;
    private baseline?: unknown;
    private closedListener?: IEventListener;
    private editTimer?: ReturnType<typeof setTimeout>;
    private isClosed = false;
    private isPrinting = false;
    private listener?: IEventListener;
    private openedListener?: IEventListener;
    private pending: Array<AuditRecord> = [];
    private watched?: IWatchedForm;

    get history(): ReadonlyArray<AuditRecord> {
        return this.current.history;
    }

    get onRecord(): IEvent<AuditRecord> {
        return this._record.event;
    }

    get session(): ReadonlyArray<AuditRecord> {
        return this.current.session;
    }

    public dispose(): void {
        this.flush();

        this.activityListener?.remove();
        this.activityListener = undefined;
        this.closedListener?.remove();
        this.closedListener = undefined;
        this.listener?.remove();
        this.listener = undefined;
        this.openedListener?.remove();
        this.openedListener = undefined;
        this.pending = [];
        super.dispose();
    }

    public flush(): void {
        if (this.editTimer === undefined || !this.watched) {
            return;
        }

        clearTimeout(this.editTimer);
        this.editTimer = undefined;

        const after = this.watched.form.mapper?.extract(this.watched.form);
        const fields = getChangedPaths(this.baseline, after);

        // the next diff starts here
        this.baseline = after;

        if (fields.length) {
            this.raise({ kind: "fields-edited", fields });
        }
    }

    public load(records: ReadonlyArray<AuditRecord>): void {
        this.refresh({ loaded: records });
    }

    public recordClosed(): void {
        this.flush();

        if (!this.watched || this.isClosed) {
            return;
        }

        const { form } = this.watched;

        this.isClosed = true;
        this.raise({ kind: "form-closed", isDirty: form.getIsDirty(), mode: form.mode, status: form.status });
    }

    public recordDataCopied(tab: string): void {
        this.flush();
        this.raise({ kind: "report-data-copied", tab });
    }

    public recordDataViewed(tab: string): void {
        this.flush();
        this.raise({ kind: "report-data-viewed", tab });
    }

    public recordPresetDeleted(preset: string): void {
        this.flush();
        this.raise({ kind: "preset-deleted", preset });
    }

    public recordPresetSaved(preset: string, fields: ReadonlyArray<string>): void {
        this.flush();
        this.raise({ kind: "preset-saved", preset, fields });
    }

    public recordPresetSkipped(preset: string, skipped: ReadonlyArray<IPresetSkip>): void {
        this.flush();

        for (const { field, reason } of skipped) {
            this.raise({ kind: "preset-skipped", preset, field, reason });
        }
    }

    public recordReportCreated(page: string, reportForm: Required<IFormIdentity>): void {
        this.flush();
        this.raise({ kind: "report-created", page, reportForm });
    }

    public recordSaved(): void {
        this.flush();
        this.raise({ kind: "saved" });
    }

    public recordSaveFailed(): void {
        this.flush();
        this.raise({ kind: "save-failed" });
    }

    public recordSessionDiscarded(takenAt: number, reason: SessionDiscardReason): void {
        this.raise({ kind: "session-discarded", reason, takenAt });
    }

    public recordSettingsSkipped(skipped: ReadonlyArray<ISkippedFormSetting>): void {
        for (const { key, reason } of skipped) {
            this.raise({ kind: "setting-skipped", key, reason });
        }
    }

    /** Follows a swapped form itself, and the next report's history is handed to load as it opens. */
    public reset(): void {
    }

    public restore(records: ReadonlyArray<AuditRecord>): void {
        // what the host already holds is not carried twice
        const known = new Set(this.current.loaded.map(record => record.id));
        this.load([...this.current.loaded, ...records.filter(record => !known.has(record.id))]);
    }

    public snapshot(): ReadonlyArray<AuditRecord> | undefined {
        return this.session.length > 0 ? this.session : undefined;
    }

    public start(): void {
        this.listener = this.manager.onControllerChanged(event => this.observe(event));
        this.activityListener = this.manager.onActivity(args => this.observeActivity(args));
        this.closedListener = this.manager.onClosed(() => this.recordClosed());
        this.openedListener = this.manager.onOpened(() => this.reopen());
        this.open(this.manager.getFormController().form);
    }

    private deliverPending(): void {
        const held = this.pending;
        this.pending = [];

        for (const record of held) {
            this._record.emit(record);
        }
    }

    /** Says how the form arrived when whoever loaded it said so for this form, and only that it was opened when nobody did. */
    private getOpening(form: FormModel<any>): AuditRecordDetail {
        const { arrival } = this.manager;
        const shown = { mode: form.mode, status: form.status };

        if (!arrival || arrival.formId !== (form.id ?? "")) {
            return { kind: "form-opened", ...shown };
        }

        return arrival.kind === "loaded"
            ? { kind: "form-loaded", ...shown, auditRecords: arrival.auditRecords, comments: arrival.comments, transitions: arrival.transitions }
            : { kind: "form-started", ...shown, reason: arrival.reason, ...(arrival.template ? { template: arrival.template } : {}) };
    }

    /** Names the form as its records do: the report's id and revision, the form's name and version, and the report's number once it has one. */
    private identify(form: FormModel<any>): IAuditFormIdentity {
        const reportNumber = form.getReportNumber();

        return { id: form.id ?? "", name: form.name, revision: form.revision ?? 0, version: form.version, ...(reportNumber ? { reportNumber } : {}) };
    }

    private observe(event: IControllerChangedEventArgs): void {
        switch (event.key) {
            case IFormController.key:
                this.observeForm();
                break;
            case IPrintController.key:
                this.observePrint(event.controller as IPrintController);
                break;
        }
    }

    private observeForm(): void {
        const form = this.manager.getFormController().form;

        if (!this.watched) {
            return;
        }

        // a different form replaced the watched one
        if (form.id !== this.watched.identity.id) {
            this.recordClosed();
            this.open(form);
            return;
        }

        // the manager announcing the form we started on
        if (form === this.watched.form) {
            return;
        }

        const previous = this.watched.form;

        // a form's history only grows, so what is past the length it had is what was done since
        const transitions = form.history.slice(previous.history.length);

        // a status the transitions account for is recorded as them, not a second time as a change of status
        const explained = transitions.at(-1)?.to ?? previous.status;

        if (transitions.length || form.status !== previous.status) {
            // edits made under the old status come first
            this.flush();
        }

        for (const { from, note, to, transition } of transitions) {
            const title = form.workflow?.transitions[transition]?.title;
            this.raise({ kind: "workflow-transition", from, to, transition, ...(note ? { note } : {}), ...(title ? { title } : {}) });
        }

        if (form.status !== explained) {
            this.raise({ kind: "status-changed", from: explained, to: form.status });
        }

        // revision and the report's number move independently of id -- a save or a number dealt between two observations must not leave either stale
        this.watched = { ...this.watched, form, identity: this.identify(form) };

        if (form.mapper) {
            this.scheduleEdit();
        }
    }

    /** Something reported through the manager, recorded as it came and after the edits that preceded it. One that came with a change to the form also names the fields the change touched. */
    private observeActivity(args: ActivityEventArgs): void {
        if (!this.watched) {
            return;
        }

        if (!("form" in args)) {
            this.flush();
            this.raise(args.activity);
            return;
        }

        const { activity, form } = args;

        // with no mapper there is nothing to diff, so nothing to say about what changed
        if (!form.mapper) {
            return;
        }

        // one atomic change, not a burst to coalesce: edits before it are a separate episode, and it is diffed and recorded now, ahead of observe for the same change
        this.flush();

        const after = form.mapper.extract(form);
        const fields = getChangedPaths(this.baseline, after);
        this.baseline = after;

        this.raise({ ...activity, fields });
    }

    private observePrint(controller: IPrintController): void {
        const state = controller.state;

        // begin fires twice per print (the second adds the scale), so only the edges count
        if (state && !this.isPrinting) {
            this.isPrinting = true;
            this.flush();
            this.raise({ kind: "print-started", copyId: state.copyId, copyName: state.copyName, layout: state.layout, pageNames: state.pageNames, redacts: state.redacts });
        }
        else if (!state && this.isPrinting) {
            this.isPrinting = false;
            this.raise({ kind: "print-ended" });
        }
    }

    private open(form: FormModel<any>): void {
        this.isClosed = false;
        this.watched = { form, identity: this.identify(form) };
        // what was loaded is the history of the report the last form was, which this one is not
        this.refresh({ loaded: [] });
        this.baseline = form.mapper?.extract(form);

        this.raise(this.getOpening(form));
    }

    private raise(detail: AuditRecordDetail): void {
        if (!this.watched) {
            return;
        }

        const record: AuditRecord = { ...detail, at: Date.now(), by: this.manager.user, form: this.watched.identity, id: crypto.randomUUID(), isDiagnostic: diagnosticKinds.has(detail.kind), role: this.manager.role };

        this.refresh({ session: [...this.session, record] });

        if (this._record.count > 0) {
            this._record.emit(record);
        }
        else {
            // held for the next listener, such as a recorder about to be mounted again
            this.pending.push(record);

            if (this.pending.length > maxPendingRecords) {
                this.pending.shift();
            }
        }
    }

    /** Lays the changes over what is loaded and kept, and works the history out again from them. */
    private refresh(changes: Partial<Pick<IAuditControllerState, "loaded" | "session">>): void {
        const loaded = changes.loaded ?? this.current.loaded;
        const session = changes.session ?? this.current.session;
        // a form swapped in after this one leaves its records in the session, for whoever is writing them, but not in this history
        const current = this.watched?.identity.id;

        this.setState({ ...changes, history: [...loaded, ...session.filter(record => record.form.id === current)] });
    }

    private reopen(): void {
        if (!this.watched || !this.isClosed) {
            return;
        }

        const { form } = this.watched;

        // the same report shown again, so what was loaded for it stays; `open` would drop it
        this.isClosed = false;
        this.raise({ kind: "form-restored", mode: form.mode, status: form.status });
    }

    private scheduleEdit(): void {
        clearTimeout(this.editTimer);
        this.editTimer = setTimeout(() => this.flush(), editQuietPeriod);
    }
}
