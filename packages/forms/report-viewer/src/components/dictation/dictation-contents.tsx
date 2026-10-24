import React from "react";
import { useControllers, IDictationController, FListGroup, FListGroupHeading, FListGroupItem, FOffCanvas, IControllerManager } from "@forms/core";

interface IDictationContentsProps {
    /** The controllers of the report being dictated into. */
    readonly controllers: IControllerManager;
    /** Closes the panel the contents are in. */
    readonly onClose: () => void;
}

interface IDictationPhraseProps {
    /** What to say. */
    readonly phrase: string;
}

/** One thing to say, and what it does. */
const DictationPhrase = ({ phrase, children }: React.PropsWithChildren<IDictationPhraseProps>): React.JSX.Element => (
    <FListGroupItem>
        <div className="f-dictation-help__row">
            <span className="f-dictation-help__phrase">{phrase}</span>
            <span className="f-dictation-help__description">{children}</span>
        </div>
    </FListGroupItem>
);

/** What dictation understands: how to fill boxes, the commands, and the box names on the page showing. Whoever mounts it supplies the off-canvas around it. */
export function DictationContents({ controllers, onClose }: IDictationContentsProps): React.JSX.Element {
    const dictation = controllers.getController(IDictationController);
    // each box as its label and its other names, joined, so it only redraws when the names change
    const labels = useControllers(controllers, current => current.getController(IDictationController).getDictationNames()
        .map(box => box.names.length > 0 ? `${box.label} (${box.names.join(", ")})` : box.label)
        .join("\n")).split("\n").filter(Boolean);

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>Dictation</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                <FListGroup>
                    <FListGroupHeading>Filling boxes</FListGroupHeading>
                    <DictationPhrase phrase="plate 4471 KD">Say a box's name, then its value; several in one breath</DictationPhrase>
                    <DictationPhrase phrase="4471 KD">Or click a box, then speak</DictationPhrase>
                    <DictationPhrase phrase="seat belt">A checkbox's name alone ticks it; add "no" to untick</DictationPhrase>
                    <DictationPhrase phrase="plate erase">Empty a box by name; "erase plate" works too</DictationPhrase>
                    <DictationPhrase phrase="page two">Go to a page by its number</DictationPhrase>

                    <FListGroupHeading>Commands</FListGroupHeading>
                    {dictation.commands.map(command => (
                        <DictationPhrase key={command.phrase} phrase={command.phrase}>{command.description}</DictationPhrase>
                    ))}

                    <FListGroupHeading>Box names on this page</FListGroupHeading>
                    {labels.length > 0
                        ? <FListGroupItem><span className="f-dictation-help__labels">{labels.join(" · ")}</span></FListGroupItem>
                        : <FListGroupItem><span className="text-muted fst-italic">No page showing.</span></FListGroupItem>}
                </FListGroup>
            </FOffCanvas.Body>
        </>
    );
}
