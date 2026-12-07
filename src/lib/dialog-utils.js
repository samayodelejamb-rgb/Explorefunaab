/**
 * Progressive backdrop light-dismiss fallback for browsers without native <dialog closedby="any">.
 * Checks pointer coordinates on pointerdown+pointerup so dragging text across a backdrop edge does not close.
 */
export function attachLightDismiss(dialog) {
  if (!dialog || typeof HTMLDialogElement === "undefined" || "closedBy" in HTMLDialogElement.prototype) {
    return () => {};
  }

  let pressedOutside = false;
  const isOutside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  const onDown = (e) => {
    pressedOutside = isOutside(e);
  };
  const onUp = (e) => {
    if (pressedOutside && isOutside(e)) dialog.close();
  };
  dialog.addEventListener("pointerdown", onDown);
  dialog.addEventListener("pointerup", onUp);
  return () => {
    dialog.removeEventListener("pointerdown", onDown);
    dialog.removeEventListener("pointerup", onUp);
  };
}
