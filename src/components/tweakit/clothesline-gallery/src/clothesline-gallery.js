import { attachNativeCarouselScroll, carouselKeyAllowed, carouselWheelPixels } from './carousel-input.js';
import { normalize, selectedMedia } from "./configuration.js";

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const wrap = (value, length) => ((value % length) + length) % length;
const formats = [[1, 1], [1.02, .86], [.88, .93], [.84, .82], [.86, .92], [.92, .89], [1.02, .91]];

export function mountClotheslineGallery(host, initial = {}) {
  if (!host?.ownerDocument) throw new TypeError("Clothesline Gallery needs a host element.");
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const original = [...host.childNodes];
  const events = new AbortController();
  const listener = { signal: events.signal };
  const quiet = win.matchMedia("(prefers-reduced-motion: reduce)");
  function part(tag, name) {
    const node = doc.createElement(tag);
    node.className = name;
    return node;
  }

  const root = part("div", "clothesline-gallery");
  root.tabIndex = 0;
  root.setAttribute("role", "region");
  root.setAttribute("aria-roledescription", "carousel");
  root.setAttribute("aria-description", "Arrow keys select a print. Home and End select the first and last prints.");
  const track = part("div", "clothesline-gallery__track");
  const stage = part("div", "clothesline-gallery__stage");
  stage.setAttribute("aria-hidden", "true");
  const ns = "http://www.w3.org/2000/svg";
  const cord = doc.createElementNS(ns, "svg");
  cord.classList.add("clothesline-gallery__cord");
  cord.setAttribute("focusable", "false");
  const curve = doc.createElementNS(ns, "path");
  cord.append(curve);
  stage.append(cord);
  track.append(stage);
  const status = part("span", "clothesline-gallery__status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-atomic", "true");
  root.append(track, status);
  host.replaceChildren(root);

  let options = normalize(initial), requested = options, pictures = [];
  let width = 0, height = 0, paperWidth = 0, paperHeight = 0, pitch = 0;
  let sag = 0, centerY = 0, scrollPitch = 200, units = 1;
  let target = 0, position = 0, activeIndex = -1, frame = 0, lastTime = 0;
  let grab = null, dragMoved = false;
  let generation = 0, pending, state = "loading", destroyed = false;
  const holders = [];
  // Each peg has its own spring, including when the same image appears twice.
  const springs = new Map();

  function makeHolder() {
    const paper = part("div", "clothesline-gallery__print");
    const img = part("img", "clothesline-gallery__image");
    img.alt = "";
    img.draggable = false;
    paper.append(img);
    stage.append(paper);
    return { paper, img, picture: null };
  }

  function draw() {
    if (!pictures.length || !width || !height) return;
    const middle = Math.round(position);
    const side = (holders.length - 1) / 2;
    const first = middle - side, last = middle + side;
    for (const slot of springs.keys()) {
      if (slot < first || slot > last) springs.delete(slot);
    }
    for (let slot = first; slot <= last; slot++) {
      // Recycle the holder that just left the viewport, keeping every visible print mounted.
      const holder = holders[wrap(slot, holders.length)];
      const index = wrap(slot, pictures.length);
      const picture = pictures[index];
      if (holder.picture !== picture) {
        if (holder.img.getAttribute("src") !== picture.src) holder.img.src = picture.src;
        holder.img.style.objectPosition = picture.position;
        holder.paper.dataset.index = String(index);
        holder.picture = picture;
      }
      const x = (slot - position) * pitch;
      const u = 2 * x / width;
      const y = centerY - sag * u * u;
      const scale = 1 - .21 * Math.min(1, u * u);
      const [w, h] = formats[index];
      const sheetWidth = paperWidth * w, sheetHeight = paperHeight * h;
      // Use the displayed sheet size before rotation, including the taper near the ends of the cord.
      const span = scale * Math.sqrt(sheetWidth * sheetHeight);
      const periodSeconds = .18 + .0023 * span;
      let spring = springs.get(slot);
      if (!spring) {
        spring = { angle: 0, velocity: 0 };
        springs.set(slot, spring);
      }
      spring.frequency = 2 * Math.PI / periodSeconds;
      const angle = Math.atan(-4 * sag * u / width) * 180 / Math.PI + spring.angle;
      holder.paper.style.width = sheetWidth + "px";
      holder.paper.style.height = sheetHeight + "px";
      holder.paper.style.zIndex = String(Math.max(1, 100 - Math.round(20 * Math.abs(slot - position))));
      holder.paper.style.transform = `translate3d(${width / 2 + x - sheetWidth / 2}px, ${y}px, 0) rotate(${angle}deg) scale(${scale})`;
    }
    if (middle !== activeIndex) {
      activeIndex = middle;
      status.textContent = `Print ${middle + 1} of ${pictures.length}. ${pictures[middle].alt}`;
    }
  }

  function layout() {
    width = root.clientWidth;
    height = root.clientHeight;
    if (!width || !height || !pictures.length) return;
    units = Math.min(1.6, Math.max(.66, width / 1120), height * .9 / (options.printHeight + options.lineSag));
    paperWidth = options.printWidth * units;
    paperHeight = options.printHeight * units;
    pitch = paperWidth * options.spacing / 100;
    sag = options.lineSag * units * Math.min(1, width / 720);
    centerY = (height - paperHeight + sag) / 2;
    scrollPitch = Math.max(128, pitch * 1.35);
    const desired = 2 * Math.ceil((width / 2 + paperWidth) / pitch) + 1;
    while (holders.length < desired) holders.push(makeHolder());
    while (holders.length > desired) holders.pop().paper.remove();
    stage.style.height = height + "px";
    track.style.height = height + Math.ceil(scrollPitch * (pictures.length - 1)) + "px";
    stage.style.setProperty("--cl-radius", options.cornerRadius * units + "px");
    stage.style.setProperty("--cl-peg", Math.max(3, 4.5 * units) + "px");
    stage.style.setProperty("--cl-cord", options.lineColor);
    curve.setAttribute("d", `M0 ${centerY - sag} Q${width / 2} ${centerY + sag} ${width} ${centerY - sag}`);
    target = Math.min(target, pictures.length - 1);
    position = Math.min(position, pictures.length - 1);
    root.scrollTop = target * scrollPitch;
    draw();
  }

  function kick(distance) {
    if (quiet.matches || !options.swing) return;
    for (const spring of springs.values()) {
      const limit = options.swing * 1.5 * spring.frequency;
      spring.velocity = clamp(spring.velocity - distance * limit, -limit, limit);
    }
  }

  function tick(time) {
    frame = 0;
    if (destroyed || !pictures.length) return;
    const dt = lastTime ? clamp((time - lastTime) / 1000, .001, .05) : 1 / 60;
    const before = position;
    position = quiet.matches || dragMoved ? target : target + (position - target) * Math.exp(-dt * 17);
    dragMoved = false;
    if (Math.abs(position - target) < .0003) position = target;
    kick(position - before);
    let moving = position !== target;
    const steps = Math.ceil(dt * 120);
    const step = dt / steps;
    for (const spring of springs.values()) {
      if (quiet.matches || !options.swing || (Math.abs(spring.angle) < .015 && Math.abs(spring.velocity) < .08)) {
        spring.angle = spring.velocity = 0;
        continue;
      }
      const stiffness = spring.frequency * spring.frequency;
      const damping = spring.frequency / options.settleTime;
      for (let j = 0; j < steps; j++) {
        spring.velocity -= (stiffness * spring.angle + damping * spring.velocity) * step;
        spring.angle += spring.velocity * step;
      }
      moving = true;
    }
    draw();
    lastTime = moving ? time : 0;
    if (moving) wake();
  }
  function wake() {
    if (!frame && !destroyed) frame = win.requestAnimationFrame(tick);
  }

  function readScroll() {
    if (!pictures.length) return;
    target = clamp(root.scrollTop / scrollPitch, 0, pictures.length - 1);
    wake();
  }
  function moveTo(index) {
    if (!pictures.length) return;
    root.scrollTop = clamp(index, 0, pictures.length - 1) * scrollPitch;
    readScroll();
  }
  attachNativeCarouselScroll(root, { axis: "y", options: () => options, signal: listener.signal });
  root.addEventListener("scroll", readScroll, { ...listener, passive: true });

  function endGrab() {
    if (!grab) return;
    const { id } = grab;
    grab = null;
    delete root.dataset.grabbed;
    if (root.hasPointerCapture(id)) root.releasePointerCapture(id);
  }
  function dragTo(clientX) {
    grab.position = clamp(grab.position + (grab.lastX - clientX) / grab.pitch, 0, pictures.length - 1);
    grab.lastX = clientX;
    root.scrollTop = grab.position * scrollPitch;
    // Use the same scroll position and springs as the wheel, with the peg following the pointer directly.
    dragMoved = true;
    readScroll();
  }
  root.addEventListener("pointerdown", event => {
    if ((event.pointerType === "mouse" && !options.mouseDrag) || grab || !event.isPrimary || event.button !== 0 || !pitch || !event.target.closest(".clothesline-gallery__print")) return;
    const screenPitch = pitch * root.getBoundingClientRect().width / width;
    grab = { id: event.pointerId, type: event.pointerType, lastX: event.clientX, startY: event.clientY, position, pitch: screenPitch, active: false };
    root.setPointerCapture(event.pointerId);
    root.dataset.grabbed = "true";
  }, listener);
  root.addEventListener("pointermove", event => {
    if (event.pointerId !== grab?.id) return;
    if (!grab.active) {
      const dx = Math.abs(event.clientX - grab.lastX), dy = Math.abs(event.clientY - grab.startY);
      if (event.pointerType !== "mouse" && dy >= 5 && dy > dx) { endGrab(); return; }
      if (dx < 5) return;
      grab.active = true;
    }
    dragTo(event.clientX);
  }, listener);
  root.addEventListener("pointerup", event => {
    if (event.pointerId !== grab?.id) return;
    if (grab.active) dragTo(event.clientX);
    endGrab();
  }, listener);
  root.addEventListener("pointercancel", event => { if (event.pointerId === grab?.id) endGrab(); }, listener);
  root.addEventListener("lostpointercapture", event => {
    if (event.target === root && event.pointerId === grab?.id) endGrab();
  }, listener);
  win.addEventListener("blur", endGrab, listener);
  root.addEventListener("keydown", event => {
    if (!carouselKeyAllowed(event, root, options) || !pictures.length) return;
    const current = Math.round(target);
    const indices = { ArrowRight: current + 1, ArrowDown: current + 1, ArrowLeft: current - 1,
      ArrowUp: current - 1, Home: 0, End: pictures.length - 1 };
    if (!(event.key in indices)) return;
    event.preventDefault();
    moveTo(indices[event.key]);
  }, listener);
  // Both wheel axes use the vertical track. Touch retains its native pan.
  root.addEventListener("wheel", event => {
    const delta = carouselWheelPixels(event, root, options);
    if (!delta) return;
    const before = root.scrollTop;
    root.scrollTop += delta;
    if (root.scrollTop !== before) event.preventDefault();
  }, { ...listener, passive: false });

  let pageY = win.scrollY;
  win.addEventListener("scroll", () => {
    const delta = win.scrollY - pageY;
    pageY = win.scrollY;
    const box = root.getBoundingClientRect();
    if (delta && box.bottom > 0 && box.top < win.innerHeight) {
      kick(clamp(delta / scrollPitch, -1, 1));
      wake();
    }
  }, { ...listener, passive: true });
  quiet.addEventListener("change", wake, listener);
  const resize = new win.ResizeObserver(layout);
  resize.observe(root);

  async function apply(patch) {
    const next = normalize({ ...requested, ...patch });
    requested = next;
    const token = ++generation;
    const upcoming = selectedMedia(next);
    const readySources = new Set(pictures.map(picture => picture.src));
    try {
      const missing = [...new Set(upcoming.map(picture => picture.src))].filter(src => !readySources.has(src));
      await Promise.all(missing.map(src => {
        const image = new win.Image();
        image.src = src;
        return image.decode();
      }));
    } catch (error) {
      if (token !== generation || destroyed) return;
      requested = options;
      if (!pictures.length) state = "error";
      throw error;
    }
    if (token !== generation || destroyed) return;
    options = next;
    if (!options.mouseDrag && grab?.type === "mouse") endGrab();
    pictures = upcoming;
    root.setAttribute("aria-label", options.ariaLabel);
    activeIndex = -1;
    state = "ready";
    layout();
    wake();
  }
  function update(patch = {}) {
    if (destroyed) return Promise.reject(new Error("Clothesline Gallery has been destroyed."));
    pending = apply(patch);
    return pending;
  }
  update(initial);
  return {
    get ready() { return pending; },
    update,
    next: () => moveTo(Math.round(target) + 1),
    previous: () => moveTo(Math.round(target) - 1),
    getState: () => ({
      status: state, activeIndex, position, options: structuredClone(options),
      swingAngles: pictures.map((_, index) => {
        // Report the copy of each image nearest the centre of the stage.
        const slot = index + pictures.length * Math.round((position - index) / pictures.length);
        return springs.get(slot)?.angle ?? 0;
      }),
    }),
    destroy() {
      if (destroyed) return;
      destroyed = true;
      state = "destroyed";
      endGrab();
      events.abort();
      resize.disconnect();
      win.cancelAnimationFrame(frame);
      host.replaceChildren(...original);
    },
  };
}
