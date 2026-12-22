// Marker detection off the main thread, so the camera and dragging stay smooth.
importScripts('measure.js', 'opencv.js');
// never resolve a promise with `cv` itself: it has a .then and would loop forever
const ready = new Promise(ok => (cv.Mat ? ok() : (cv.onRuntimeInitialized = () => ok())));
onmessage = async ({ data: { id, buffer, width, height } }) => {
  await ready;
  try { postMessage({ id, markers: detectMarkers(cv, { data: new Uint8ClampedArray(buffer), width, height }) }); }
  catch (e) { postMessage({ id, error: String(e?.message ?? e) }); }
};
