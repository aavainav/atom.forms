import { useRef } from "react";
import { IEvent } from "@common/event-emitter";

import { ISectionBinding, ISectionCollectionBinding } from "../controllers/form-controller";
import { SectionCollection } from "../models/section-collection";
import { SectionModel } from "../models/section";
import { useEventValue } from "./use-event-value";

/** What a binding a section hook can observe holds: one section, or a collection of rows. */
type ObservableModel = SectionModel | SectionCollection<SectionModel>;

/** What a section binding and a section collection binding both offer a hook: their change, and what they bind. */
interface IObservableBinding<TModel extends ObservableModel> {
    /** Raised whenever the form controller changes; find the model again to see whether it did. */
    readonly onChanged: IEvent<void>;

    /** The model as it stands, or undefined once its page has been removed. */
    find(): TModel | undefined;
    /** The model as it stands; throws once its page has been removed. */
    get(): TModel;
}

/** Subscribes to one section, re-rendering only when that section changes: an edit to another section leaves it alone. */
export function useSection<TSection extends SectionModel>(binding: ISectionBinding<TSection>): TSection {
    return useObservable(binding);
}

/** Subscribes to one section collection, re-rendering only when one of its rows changes. */
export function useSectionCollection<TSection extends SectionModel>(binding: ISectionCollectionBinding<TSection>): SectionCollection<TSection> {
    return useObservable(binding);
}

/** What the binding holds now; once its page is removed, the last it held, until the component unmounts. */
function useObservable<TModel extends ObservableModel>(binding: IObservableBinding<TModel>): TModel {
    // a page being removed is asked once more before its sections unmount, so the last one shown stands in
    const last = useRef<TModel>(undefined);

    return useEventValue<TModel>(binding.onChanged, () => {
        last.current = binding.find() ?? last.current ?? binding.get();
        return last.current;
    });
}
