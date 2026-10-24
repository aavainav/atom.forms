import React, { useMemo, useState } from "react";
import { useService } from "@common/react";
import { describeRole, useControllers, FButton, FLabel, FOffCanvas, FTimeline, FTimelineEntry, FTimelineEntryVariant, FTimelineHeading, IControllerManager } from "@forms/core";

import { IAuditController } from "../controllers";
import { AuditCategory, AuditRecord, AuditTone, IAuditRecordDescription } from "../models";
import { IAuditDescriptionService } from "../services";

/** How many fields an entry names before the rest fold away. */
const fieldsShown = 3;

interface IAuditCategoryOption {
    readonly category: AuditCategory;
    /** What its toggle says. */
    readonly title: string;
    /** The colour its entries' dots take. */
    readonly variant: FTimelineEntryVariant;
    /** Whether its entries show when the panel opens. */
    readonly isShown: boolean;
}

/** The categories in the order their toggles sit; activity starts hidden, being who looked rather than what changed. */
const categoryOptions: ReadonlyArray<IAuditCategoryOption> = [
    { category: "changes", isShown: true, title: "Changes", variant: "primary" },
    { category: "workflow", isShown: true, title: "Saves & workflow", variant: "success" },
    { category: "review", isShown: true, title: "Review", variant: "info" },
    { category: "checks", isShown: true, title: "Checks", variant: "warning" },
    { category: "activity", isShown: false, title: "Activity", variant: "secondary" }
];

/** The colour a tone gives an entry's dot, over its category's. */
const toneVariants: Record<AuditTone, FTimelineEntryVariant> = {
    negative: "danger",
    positive: "success"
};

interface IAuditEntry {
    readonly description: IAuditRecordDescription;
    readonly record: AuditRecord;
}

interface IAuditContentsProps {
    /** The controllers belonging to the form whose history is shown. */
    readonly controllers: IControllerManager;
    /** Closes the panel the contents are in. */
    readonly onClose: () => void;
}

/** The day a record fell on: today, yesterday, or its date. */
function describeDay(at: number, now: Date): string {
    const day = new Date(at);
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

    if (day.toDateString() === now.toDateString()) {
        return "Today";
    }

    return day.toDateString() === yesterday.toDateString()
        ? "Yesterday"
        : day.toLocaleDateString([], { day: "numeric", month: "short", year: day.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

interface IAuditFieldsProps {
    readonly fields: ReadonlyArray<string>;
}

/** The fields an entry touched: a few named, the rest folded away until opened. */
const AuditFields = ({ fields }: IAuditFieldsProps): React.JSX.Element => fields.length <= fieldsShown
    ? <div className="f-audit__fields">{fields.join(", ")}</div>
    : (
        <details className="f-audit__fields">
            <summary>{fields.slice(0, fieldsShown).join(", ")}, +{fields.length - fieldsShown} more</summary>
            <ul>{fields.map(field => <li key={field}>{field}</li>)}</ul>
        </details>
    );

/** The report's history as a person reads it: newest first, by day, filtered by category. Whoever mounts it supplies the off-canvas around it. */
export function AuditContents({ controllers, onClose }: IAuditContentsProps): React.JSX.Element {
    const descriptionService = useService<IAuditDescriptionService>(IAuditDescriptionService);
    const history = useControllers(controllers, current => current.getController(IAuditController).history);
    const [shown, setShown] = useState<ReadonlySet<AuditCategory>>(() => new Set(categoryOptions.filter(option => option.isShown).map(option => option.category)));

    // described once per change to the history; diagnostic records are for troubleshooting, not for a person reading the report
    const entries = useMemo(() => history
        .filter(record => !record.isDiagnostic)
        .flatMap((record): Array<IAuditEntry> => {
            const description = descriptionService.describe(record);
            return description ? [{ description, record }] : [];
        })
        .reverse(), [descriptionService, history]);

    const visible = entries.filter(entry => shown.has(entry.description.category));
    const now = new Date();

    const toggle = (category: AuditCategory): void => setShown(current => {
        const next = new Set(current);

        if (next.has(category)) {
            next.delete(category);
        } else {
            next.add(category);
        }

        return next;
    });

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>History</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                <div className="f-audit__categories">
                    {categoryOptions.map(({ category, title }) => (
                        <FButton
                            key={category}
                            id={`audit-category-${category}`}
                            size="small"
                            variant={shown.has(category) ? "secondary" : "outline-secondary"}
                            text={title}
                            onClick={() => toggle(category)}
                        />
                    ))}
                </div>
                {visible.length === 0
                    ? <FLabel margin={{ top: 16 }}>{entries.length === 0 ? "Nothing recorded yet." : "Nothing of the kinds chosen."}</FLabel>
                    : (
                        <FTimeline>
                            {visible.map(({ description, record }, index) => {
                                const day = describeDay(record.at, now);
                                const isNewDay = index === 0 || day !== describeDay(visible[index - 1].record.at, now);

                                return (
                                    <React.Fragment key={record.id}>
                                        {isNewDay && <FTimelineHeading>{day}</FTimelineHeading>}
                                        <FTimelineEntry
                                            at={record.at}
                                            byline={[record.by?.name, describeRole(record.role)].filter(Boolean).join(" · ")}
                                            title={description.title}
                                            variant={description.tone
                                                ? toneVariants[description.tone]
                                                : categoryOptions.find(option => option.category === description.category)?.variant}
                                        >
                                            {description.detail && <div>{description.detail}</div>}
                                            {description.note && <div className="f-audit__note">“{description.note}”</div>}
                                            {description.fields && description.fields.length > 0 && <AuditFields fields={description.fields} />}
                                        </FTimelineEntry>
                                    </React.Fragment>
                                );
                            })}
                        </FTimeline>
                    )}
            </FOffCanvas.Body>
        </>
    );
}
