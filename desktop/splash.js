/* What desktop/main.cjs `splash` puts after the #. */
const at = (id) => document.getElementById(id);
let now = {};
function draw() {
  now = JSON.parse(decodeURIComponent(location.hash.slice(1)) || "{}");
  for (const id of ["text", "detail", "note"]) if (at(id).textContent !== (now[id] ?? "")) at(id).textContent = now[id] ?? "";
  if (now.part === undefined) at("bar").removeAttribute("aria-valuenow");
  else at("bar").setAttribute("aria-valuenow", String(Math.floor(now.part * 100)));
  at("fill").style.width = now.part === undefined ? "" : `${now.part * 100}%`;
  tick();
}
/** Minutes and seconds since the step began; a short wait needs no clock. */
function tick() {
  const s = Math.floor((Date.now() - (now.since ?? Date.now())) / 1000);
  at("time").textContent = s < 4 ? "" : now.elapsed.replace("{n}", `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
}
draw();
addEventListener("hashchange", draw);
setInterval(tick, 500);
