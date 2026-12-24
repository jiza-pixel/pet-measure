// Marker detection off the main thread, so the camera and dragging stay smooth.
importScripts('measure.js', 'work.js', 'opencv.js');
// never resolve a promise with `cv` itself: it has a .then and would loop forever
const ready = new Promise(ok => (cv.Mat ? ok() : (cv.onRuntimeInitialized = () => ok())));
onmessage = async ({ data: { id, buffer, width, height, box, not } }) => { // one byte a pixel, see toGrey(); with a box: four
  await ready;
  try { if (box) return postMessage({ id, edge: cutOut(cv, { data: new Uint8Array(buffer), width, height }, box, not) }); const grey = { data: new Uint8Array(buffer), width, height }, found = detectMarkers(cv, grey), blurs = found.map(m => m.blur).filter(b => b != null); postMessage({ id, markers: found.map(({ id, corners }) => ({ id, corners })), flaw: assessImage(grey, found), blur: blurs.length ? median(blurs) : null }); }
  catch (e) { postMessage({ id, error: String(e?.message ?? e) }); }
};
