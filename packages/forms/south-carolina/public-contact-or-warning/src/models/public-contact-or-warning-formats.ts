import { IInputMask } from "@forms/core";

/** How the public contact / warning form writes an officer's SCCJA number: eight digits, 1234-5678. */
export const publicContactOrWarningSccjaNumberMask: IInputMask = { inputMode: "numeric", pattern: "####-####" };
