import React, { useState } from "react";

import { IExternalEditorController } from "../../controllers/external-editor-controller";
import { useEventValue } from "../../hooks/use-event-value";
import { ExternalFieldModel } from "../../models/external-field";
import { IExternalContent } from "../../models/field";
import { buildClasses } from "../../utils/class-names";
import { getIssueClass } from "../../utils/issue-class";
import { IFMargin, FMarginSize } from "../../utils/spacing";

import { FControlBorderEdges, FControlBorderVisibility, FControlLabelFontSize, FControlLabelFontWeight, FControlLabelTextColor, FFieldControl } from "../field-control";
import { FRedaction } from "../print";

interface IFExternalFieldProps {
    /** Whether the box's border is drawn at all; defaults to visible. */
    readonly border?: FControlBorderVisibility;
    /** Which edges of the border are drawn; defaults to the whole border. */
    readonly borderEdges?: FControlBorderEdges;
    /** Asked whether an editor can open, and to open it. */
    readonly controller: IExternalEditorController;
    /** Shown in place of a picture while the field is empty and can be opened. */
    readonly emptyText?: string;
    /** The field the box holds. */
    readonly field: ExternalFieldModel;
    /** Exact height in pixels. */
    readonly height?: number;
    /** Which editor it opens, e.g. "diagram". */
    readonly kind: string;
    /** The label printed above the box; defaults to the field's own label. */
    readonly label?: string;
    /** The size of the label's font, largest (1) to smallest (6); defaults to 6. */
    readonly labelFontSize?: FControlLabelFontSize;
    /** How heavy the label is drawn; defaults to normal. */
    readonly labelFontWeight?: FControlLabelFontWeight;
    /** The colour of the label, from the form's palette; defaults to the page's text colour. A box on a black band takes white. */
    readonly labelTextColor?: FControlLabelTextColor;
    /** The margin around the box, outside its border. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** Whether the label is shown; defaults to true. */
    readonly showLabel?: boolean;

    onChange: (content: IExternalContent) => void;
}

/** A box showing what a third-party editor made, which opens that editor while the field can be changed. */
export default function FExternalField({ border, borderEdges, controller, emptyText = "Click to add.", field, height, kind, label, labelFontSize, labelFontWeight, labelTextColor, margin, showLabel = true, onChange }: IFExternalFieldProps): React.JSX.Element {
    const content = field.getValue();
    const canEdit = useEventValue<boolean>(controller.onChanged, () => controller.canEdit(kind, content?.vendor));
    const isOpen = field.getIsEnabled() && canEdit;
    // blacked out: a bar in place of the picture, and no issue or hints about it
    const isRedacted = field.getIsRedacted();

    const issueClass = getIssueClass(field.getIssueSeverity());

    const [isOpening, setIsOpening] = useState(false);

    const edit = async (): Promise<void> => {
        setIsOpening(true);

        try {
            const edited = await controller.edit({ current: content ?? undefined, kind, title: field.label });
            if (edited) {
                onChange(edited);
            }
        } finally {
            setIsOpening(false);
        }
    };

    const picture = content?.image
        ? <img className="f-external-field__image" src={content.image} alt={field.label} />
        : isOpen && <span className="f-external-field__empty">{emptyText}</span>;

    return (
        <FFieldControl border={border} borderEdges={borderEdges} height={height} margin={margin} hints={field.getIsEnabled() && !isRedacted ? field.getHints() : undefined} issue={isRedacted ? undefined : field.getIssue()} label={showLabel ? (label ?? field.label) : undefined} labelFor={field.id} labelFontSize={labelFontSize} labelFontWeight={labelFontWeight} labelTextColor={labelTextColor}>
            {isRedacted ? <FRedaction /> : isOpen
                ? <button type="button" id={field.id} className={buildClasses("f-external-field f-external-field--open", issueClass)} disabled={isOpening} onClick={edit}>{picture}</button>
                : (
                    <div id={field.id} className={buildClasses("f-external-field", issueClass)}>
                        {picture}
                        {/* a drawing the field could change, but its vendor isn't here */}
                        {content && field.getIsEnabled() && !canEdit && controller.editors.length > 0 && (
                            <small className="f-external-field__note">Only the editor that made this drawing can change it.</small>
                        )}
                    </div>
                )}
        </FFieldControl>
    );
}
