/* Depth-aware, requestAnimationFrame orbital system. No remote 3D dependency.
 * A rendered sculpture plane floats and follows the cursor; spheres follow a
 * tilted ellipse with depth-dependent perspective and front/back compositing.
 */
const hero = document.querySelector(".hero");
const scene = document.querySelector(".orbit-scene");
const balls = [...document.querySelectorAll(".orbit-ball")];
const motionToggle = document.getElementById("motionToggle");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches, visible = true, frame = 0, elapsed = 0, previous = 0;
let width = scene?.clientWidth || 400, height = scene?.clientHeight || width;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const inclination = -25 * Math.PI / 180;
const phases = [2.65, .4, 5];
const speeds = [.48, .48, -.32];

function positionBalls(time) {
  balls.forEach((ball, i) => {
    const theta = phases[i] + time * speeds[i];
    const secondary = i === 2;
    const angle = secondary ? 26 * Math.PI / 180 : inclination;
    const rx = width * (secondary ? .47 : .495);
    const ry = height * (secondary ? .24 : .185);
    const x = Math.cos(theta) * rx, y = Math.sin(theta) * ry;
    const depth = Math.sin(theta); // front half passes in front of sculptural bust
    const rx2 = x * Math.cos(angle) - y * Math.sin(angle);
    const ry2 = x * Math.sin(angle) + y * Math.cos(angle);
    const scale = .83 + (depth + 1) * .18;
    ball.style.transform = `translate3d(${rx2}px, ${ry2 + (secondary ? -height * .025 : 0)}px, 0) scale(${scale})`;
    ball.style.zIndex = depth >= 0 ? "6" : "2";
    ball.style.opacity = String(.82 + .18 * (depth + 1) / 2);
  });
}
function tick(now) {
  frame = 0;
  if (paused || !visible || document.hidden) { previous = 0; return; }
  if (previous) elapsed += Math.min((now - previous) / 1000, .08);
  previous = now;
  positionBalls(elapsed);
  frame = requestAnimationFrame(tick);
}
function syncMotion() {
  hero?.classList.toggle("motion-paused", paused || !visible || document.hidden);
  if (motionToggle) {
    motionToggle.textContent = paused ? "Play motion" : "Pause motion";
    motionToggle.setAttribute("aria-pressed", String(paused));
  }
  if (frame) cancelAnimationFrame(frame);
  frame = 0; previous = 0;
  if (scene && !paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
}
if (scene) {
  positionBalls(0);
  if ("ResizeObserver" in window) new ResizeObserver(() => {
    width = scene.clientWidth;
    height = scene.clientHeight;
    positionBalls(elapsed);
  }).observe(scene);
  if ("IntersectionObserver" in window && hero) new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    syncMotion();
  }, {threshold: .02}).observe(hero);
  if (matchMedia("(pointer: fine)").matches) {
    hero?.addEventListener("pointermove", event => {
      if (paused || reduced.matches) return;
      const rect = hero.getBoundingClientRect();
      const x = clamp((event.clientX - rect.left) / rect.width - .5, -.5, .5);
      const y = clamp((event.clientY - rect.top) / rect.height - .5, -.5, .5);
      scene.style.setProperty("--tilt-x", `${-y * 10}deg`);
      scene.style.setProperty("--tilt-y", `${x * 12}deg`);
    });
    hero?.addEventListener("pointerleave", () => {
      scene.style.setProperty("--tilt-x", "0deg");
      scene.style.setProperty("--tilt-y", "0deg");
    });
    document.querySelectorAll(".project-showcase").forEach(card => {
      const laptop = card.querySelector(".laptop");
      card.addEventListener("pointermove", event => {
        if (paused || reduced.matches) return;
        const r = card.getBoundingClientRect(), x = (event.clientX-r.left)/r.width-.5, y = (event.clientY-r.top)/r.height-.5;
        laptop?.style.setProperty("--laptop-x", `${-y*10}deg`);
        laptop?.style.setProperty("--laptop-y", `${x*12}deg`);
      });
      card.addEventListener("pointerleave", () => {
        laptop?.style.setProperty("--laptop-x", "0deg");
        laptop?.style.setProperty("--laptop-y", "0deg");
      });
    });
  }
}
motionToggle?.addEventListener("click", () => {
  paused = !paused;
  scene?.style.setProperty("--tilt-x", "0deg");
  scene?.style.setProperty("--tilt-y", "0deg");
  syncMotion();
});
reduced.addEventListener?.("change", event => {paused = event.matches; syncMotion();});
document.addEventListener("visibilitychange", syncMotion);
syncMotion();
