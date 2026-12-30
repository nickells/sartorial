// Runs a drawing in the background, so it stays smooth while the page is busy dressing the men.
type Draws<A extends unknown[]> = (...args: A) => void;
/** Starts it and returns a way to send it messages. The drawing is handed over as text, so it can use nothing from outside itself. Older browsers that can't do this go without. */
export const drawBehind = <Told extends object, A extends unknown[]>(canvas: HTMLCanvasElement, drawing: Draws<A>, ...args: A) => {
  if (!('transferControlToOffscreen' in canvas)) return () => {};
  const w = new Worker(URL.createObjectURL(new Blob([`(${drawing.toString()})(...${JSON.stringify(args)})`], { type: 'text/javascript' }))), drawn = canvas.transferControlToOffscreen();
  w.postMessage({ canvas: drawn }, [drawn]); return (told: Told) => w.postMessage(told);
};
