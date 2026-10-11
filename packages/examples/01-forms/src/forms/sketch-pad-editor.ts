import { IExternalEditor, IExternalEditorSession } from "@forms/report-viewer";

/** A stand-in diagram editor: a canvas to sketch on, in one colour. It keeps no document of its own, so its picture is what reopens. */
export function createSketchPad(vendor: string, title: string, colour: string): IExternalEditor {
    return {
        kind: "diagram",
        title,
        vendor,
        mount: async (container, current): Promise<IExternalEditorSession> => {
            const canvas = document.createElement("canvas");
            canvas.width = 960;
            canvas.height = 600;
            canvas.className = "border bg-white d-block mx-auto mw-100";
            canvas.style.touchAction = "none";
            container.append(canvas);

            const context = canvas.getContext("2d")!;
            context.lineWidth = 3;
            context.lineCap = "round";
            context.strokeStyle = colour;

            if (current) {
                const image = new Image();
                image.src = current.image;
                await image.decode();
                context.drawImage(image, 0, 0);
            }

            // a stroke follows the pointer while it is down; the canvas may be drawn smaller than it is
            let isDrawing = false;
            const at = (event: PointerEvent): [number, number] => [event.offsetX * canvas.width / canvas.clientWidth, event.offsetY * canvas.height / canvas.clientHeight];

            canvas.addEventListener("pointerdown", event => {
                isDrawing = true;
                context.beginPath();
                context.moveTo(...at(event));
            });
            canvas.addEventListener("pointermove", event => {
                if (isDrawing) {
                    context.lineTo(...at(event));
                    context.stroke();
                }
            });
            canvas.addEventListener("pointerup", () => { isDrawing = false; });
            canvas.addEventListener("pointerleave", () => { isDrawing = false; });

            return {
                dispose: () => canvas.remove(),
                save: async () => ({ image: canvas.toDataURL("image/png"), vendor })
            };
        }
    };
}
