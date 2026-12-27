// The films. Every frame holds the picture and beside it the matte, white where the dancers are. The picture is painted below the two big words of a section,
// and the dancers, cut out of the very same frame, above them. So the words stand between the dancers and the place. The place has no edges: it melts into the page (data-pool).
const VERTEX = `#version 300 es
out vec2 at;
void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0, 1); }`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D film;
uniform float part;     // how much of the frame is the picture
uniform bool cut;       // only the dancers
uniform vec4 pool;      // the place lies around the dancers like a pool of light: where it ends above and below them, how much of it is melting, and whether its sides melt too
uniform vec3 page;      // its colour; on the way there the colours of the place become the warm tones between light and shadow of the page
in vec2 at;
out vec4 color;
vec3 picture(vec2 at) { return textureLod(film, vec2(clamp(at.x, .002, .998) * part, at.y), 0.).rgb; }
float matte(vec2 at) { return clamp(textureLod(film, vec2(mix(part, 1., clamp(at.x, .004, .996)), at.y), 0.).r * 1.08 - .04, 0., 1.); }
float most(vec2 far) { return max(max(matte(at - vec2(far.x, 0)), matte(at + vec2(far.x, 0))), max(matte(at - vec2(0, far.y)), matte(at + vec2(0, far.y)))); }      // the matte around a point
void main() {
  vec3 light = picture(at), clean = light, grey = vec3(.3, .59, .11); float whole = matte(at), mixed = whole, rim = 1.;
  vec2 two = 2. / vec2(textureSize(film, 0)) / vec2(part, 1);      // two pixels of the film
  vec4 sides = vec4(matte(at - vec2(two.x, 0)), matte(at + vec2(two.x, 0)), matte(at - vec2(0, two.y)), matte(at + vec2(0, two.y))); vec2 way = sides.xz - sides.yw; float steep = length(way);
  float full = max(max(whole, max(sides.x, sides.y)), max(sides.z, sides.w));      // the matte of the dancers right here: 1, and less while the light goes down
  float dim = whole > 0. && full < 1. ? 1. - smoothstep(.85, 1., max(full, most(8. * two))) : 0.;      // how far it has gone down. In a narrow gap the matte is thin too, but not further away
  vec3 behind = clamp(mix(light, page, dim), (light - whole) / (1.001 - whole), light / (1.001 - whole));      // what lies behind them: in the dark the page, but never more or less than this point can hold
  if (steep > .01) {      // their rim: here the film mixes them with the place, and it is not clean. Its line is calmed along its own direction, and what was filmed sharp gets sharp again
    way /= steep; vec2 along = vec2(-way.y, way.x) * two; way *= two; full = max(full, matte(at - 3. * way));
    float line = min(1., (.5 * whole + .25 * (matte(at + along) + matte(at - along))) / full); steep /= full; float wide = min(2. / steep, 5.);
    vec2 inside = at - wide * (1. - line) * way, outside = at + (1. + wide * line) * way; vec3 place = picture(outside);      // the inner and the outer end of the rim: from there come the clean colours of the dancers and of the place
    float deep = matte(inside), gap = min(1., matte(outside) / full);      // gap: how much the outer end belongs to dancers again, as between an arm and the body
    rim = min(1., (sides.x + sides.y + sides.z + sides.w) / full) * mix(smoothstep(0., .03, dot(light - mix(place, light, gap), grey)), 1., dim); behind = mix(place, behind, gap);      // where the place is darker right at the rim it stays as it is: that is the shadow under a shoe
    if (deep > mixed) { clean = picture(inside); mixed = deep; }
    whole = full * clamp(mix(.5, line, 1. + steep), 0., 1.);
  }
  if (cut) { color = vec4(clamp((clean - (1. - mixed) * behind) / max(mixed, .01), 0., 1.) * whole, whole); return; }      // what the film has mixed into them from the place is taken away again
  light = mix(light, behind, rim);
  vec3 far = abs(light - page); float other = max(far.r, max(far.g, far.b)), bright = dot(light, grey);
  float left = clamp((1. - length(vec2(pool.w * abs(at.x * 2. - 1.), (at.y - .6) / ((at.y < .6 ? pool.x : pool.y) - .6)))) / pool.z, 0., 1.);      // 1 around the dancers, 0 where the page begins
  float a = smoothstep(0., 1., left - (other - .3) * 1.5 * left * (1. - left)) * smoothstep(.012, .06, other);
  light = mix(page.r > .5 ? mix(vec3(.6, .44, .36), page, bright) : mix(page, vec3(.62, .48, .4), bright), light, smoothstep(.05, .85, left));
  float grain = fract(52.983 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));      // too fine to see; without it the melting rim would lie in thin rings around the dancers
  a = floor(a * 255. + grain) / 255.; color = vec4(floor(light * a * 255. + grain) / 255., a);
}`;
const table = document.createElement('canvas'), gl = table.getContext('webgl2', { antialias: false });   // one cutting table for all films; without it the photos stay
let part, cut, pool, page;
const prepare = () => {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program); gl.useProgram(program); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  [part, cut, pool, page] = ['part', 'cut', 'pool', 'page'].map((name) => gl.getUniformLocation(program, name));
};
if (gl) prepare();
table.addEventListener('webglcontextlost', (event) => event.preventDefault()); table.addEventListener('webglcontextrestored', prepare);   // a phone may take the table away and give it back

const paint = (s, frame) => {
  if (gl.isContextLost()) return;
  const { width: w, height: h } = s.place.canvas;
  if (table.width !== w || table.height !== h) { table.width = w; table.height = h; }
  gl.viewport(0, 0, w, h); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, frame);
  gl.uniform1f(part, w / (frame.videoWidth || frame.width)); gl.uniform4fv(pool, s.pool); gl.uniform3fv(page, s.page);
  for (const pen of [s.place, s.dancer]) {
    gl.uniform1i(cut, pen === s.dancer); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    pen.globalCompositeOperation = 'copy'; pen.drawImage(table, 0, 0);
  }
};

// ---------- one scene for every section ----------
let memory = {}; try { memory = localStorage ?? memory; } catch {}   // some browsers keep nothing
let dancing = memory.dancing ? memory.dancing === 'yes' : !(matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData), here;   // who wants less motion or saves data begins with the photos
const buttons = document.querySelectorAll('.where');   // the name of the place; a click stops or starts all films
const menu = document.querySelectorAll('nav > a');   // it underlines where one is; data-menu says to which link a section belongs that has none of its own
const root = document.documentElement, bar = document.querySelector('[name=theme-color]'), upright = matchMedia('(max-aspect-ratio: 7/5), (max-width: 800px)');   // the same windows as in style.css
while (!getComputedStyle(root).getPropertyValue('--field')) await new Promise((soon) => setTimeout(soon, 20));   // Safari runs a script while the style sheets are still on their way, and everything from here on reads its colours and sizes from them
const scenes = [...document.querySelectorAll('section')].map((section) => {
  const colour = getComputedStyle(section).backgroundColor, night = section.classList.contains('night');
  return { section, colour, night, early: section.previousElementSibling?.classList.contains('wide'), photo: section.querySelector(':scope > img'), pool: (section.dataset.pool ?? '0 1.08 .62 1').split(' ').map(Number), page: colour.match(/\d+/g).slice(0, 3).map((v) => v / 255) };
});
root.classList.add('light'); for (const { section } of scenes) section.classList.replace('night', 'dark');   // from now on day and night belong to the whole page; a section only keeps its own weight of letters (dark)
const file = (s, end) => s.photo.src.replace('.webp', end);

const layPhoto = async (s) => {   // the photo and its matte side by side, like a frame of the film
  const matte = Object.assign(new Image(), { src: file(s, '-cut.webp') }); s.photo.loading = 'eager';
  await Promise.all([s.photo.decode(), matte.decode()]);
  if (!gl) return;
  const { naturalWidth: w, naturalHeight: h } = s.photo, half = matte.naturalWidth, pair = Object.assign(document.createElement('canvas'), { width: w + half, height: h }), pen = pair.getContext('2d');
  pen.drawImage(s.photo, 0, 0); pen.drawImage(matte, w, 0, half, h);
  for (const layer of ['place', 'dancer']) { const canvas = Object.assign(document.createElement('canvas'), { className: layer, width: w, height: h, ariaHidden: true }); s[layer] = canvas.getContext('2d'); s.section.append(canvas); }
  paint(s, pair); s.photo.style.opacity = 0;
};
const loadPhoto = (s) => s.ready ??= layPhoto(s).catch(() => { s.ready = null; });

let line = Promise.resolve();   // one film after the other, so the one in view gets here first
const loadFilm = async (s) => {
  if (s.video || !s.near || !dancing || !gl) return;
  const video = s.video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, loop: true }), { signal } = s.stop = new AbortController();
  const film = await (line = line.then(() => signal.aborted || fetch(file(s, '.mp4'), { signal })).then((answer) => answer.ok && answer.blob()).catch(() => {}));   // as a whole: not every server lets a film jump back to its beginning
  await loadPhoto(s);
  if (signal.aborted) return;
  if (!film || !s.dancer) { s.video = null; return; }   // the photo stays, the next visit tries again
  const newest = () => { paint(s, video); video.requestVideoFrameCallback(newest); };
  video.requestVideoFrameCallback(newest); video.src = URL.createObjectURL(film); play();
};
const dropFilm = (s) => { s.stop?.abort(); if (s.video) { URL.revokeObjectURL(s.video.src); s.video.removeAttribute('src'); s.video.load(); s.video = null; } };   // a phone cannot keep them all
const play = () => {
  for (const s of scenes) if (dancing && s.seen) s.video?.play().catch((error) => { if (dancing && error.name === 'NotAllowedError') { dancing = false; play(); } }); else s.video?.pause();   // a phone that saves power waits for a tap
  root.classList.toggle('still', !dancing);
  for (const button of buttons) button.ariaLabel = `${button.textContent}: ${(button.title = dancing ? 'Pause the films' : 'Play the films').toLowerCase()}`;
};

const watch = (margin, act) => { const eye = new IntersectionObserver((list) => list.forEach((e) => act(scenes.find((s) => s.section === e.target), e.isIntersecting)), { root: document, rootMargin: margin }); scenes.forEach((s) => eye.observe(s.section)); };
const soon = (s, time) => { clearTimeout(s.soon); s.soon = setTimeout(loadFilm, time, s); };   // not the films somebody only rushes past
watch('120% 0px', (s, near) => { s.near = near; if (near) { loadPhoto(s); soon(s, 300); } else dropFilm(s); });
watch('-2px 0px', (s, seen) => { s.seen = seen; if (seen) soon(s, 100); play(); });

for (const button of buttons) {
  button.onclick = () => { dancing = !dancing; memory.dancing = dancing ? 'yes' : 'no'; scenes.forEach(loadFilm); play(); };
  button.onfocus = () => { if (button.matches(':focus-visible')) button.parentElement.scrollIntoView({ block: 'nearest' }); };   // what is fixed does not bring its section along
}
addEventListener('pageshow', play);   // back from another page

// a link inside the page: when the other place is ready, this one melts into it
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]'), goal = link && scenes.find((s) => s.section.contains(document.querySelector(link.hash)));
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;   // opened in another tab or window: this page stays as it is
  own = false; link.blur();   // now the page moves, not the visitor. The link lets go of the focus, as it does by itself in Chrome: a menu that holds the focus stays on a phone, over the big word
  if (!goal || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  event.preventDefault(); document.startViewTransition(async () => { location.href = link.href; await loadPhoto(goal); });
});

// When a section has come up to the middle of the window, its film melts in, from its first pose on, and the light changes; a little earlier on a phone, where the film comes from below with its section, and after a wide film, which has already gone up with its text
let before = 0, read = 0, tall, last, own = false;   // tall: the height of the page when it was last read; last: the same for the menu, renewed by the visitor's hand as well. own: the visitor moves the page, with a finger, the wheel or a key. A link, an address with a section and the browser itself move it too
let named = performance.getEntriesByType('navigation')[0]?.type === 'navigate' ? document.getElementById(location.hash.slice(1)) : null, stood;   // an address that names a section: the page stands there before its light is chosen, and again whenever it changes its height, as it does while the letters arrive. Not every browser keeps the place by itself. Who reloads or comes back is put in their place by the browser
const land = () => { if (named) { named.scrollIntoView(); stood = scrollY; tall = root.scrollHeight; } };
for (const type of ['touchstart', 'pointerdown', 'wheel', 'keydown']) addEventListener(type, () => { own = true; named = null; last = root.scrollHeight; }, { passive: true });
const scrolled = () => {
  const now = scenes.findLast((s) => s.section.getBoundingClientRect().top < innerHeight * (upright.matches ? .7 : s.early ? .66 : .5)) ?? scenes[0];
  if (now !== here) { here?.section.classList.remove('here'); here = now; here.section.classList.add('here'); root.classList.toggle('night', here.night); bar.content = here.colour; for (const link of menu) link.ariaCurrent = link.hash === `#${here.section.dataset.menu ?? here.section.id}` || null; if (here.video) here.video.currentTime = 0; }
  if (Math.abs(scrollY - before) > 5 || scrollY < 40) { if (scrollY < 40 || !own || root.scrollHeight === last) root.classList.toggle('up', scrollY < 40 || own && scrollY < before && before - scrollY < innerHeight); before = scrollY; }   // a phone shows the menu at the start and whenever the visitor scrolls up, but not after a jump: there it would cover the big word. Where the page has just changed its height, the browser moves it by itself, and the menu stays as it is
  root.classList.toggle('start', scrollY < 40); const { top, bottom, height } = here.section.getBoundingClientRect();
  root.classList.toggle('passing', top > innerHeight * .51 || bottom < innerHeight * .98 && here !== scenes.at(-1));   // two big words cross the lower edge of the window
  if (root.scrollHeight === tall && Math.abs(scrollY - stood) > 2) named = null;   // until somebody moves the page: it stands elsewhere, and not because its height has changed
  read = -top / height; tall = last = root.scrollHeight;
};
const turned = () => {   // who turns the phone or pulls at the window stays in the same section, about as far down as before
  const { offsetTop: top, offsetHeight: high } = here.section;
  if (root.scrollHeight !== tall) scrollTo(0, top + Math.max(0, Math.min(read * high, high - innerHeight * .8)));
  scrolled(); land();
};
land(); new ResizeObserver(land).observe(document.body);
addEventListener('scroll', scrolled, { passive: true }); addEventListener('resize', turned); scrolled();
document.getAnimations().forEach((fade) => fade.finish());   // the page begins in its own light, or for a second all photos would shine through each other

// how wide the longer of the two words is, see style.css; measured again when the letters arrive
const ruler = new ResizeObserver((list) => {
  for (const words of new Set(list.map((e) => e.target.parentElement))) {
    const ems = Math.max(...[...words.children].map((word) => word.offsetWidth)) / parseFloat(getComputedStyle(words).fontSize);
    if (!(Math.abs(ems / words.ems - 1) < .01)) words.style.setProperty('--ems', words.ems = ems);
  }
  land();
});
document.querySelectorAll('.words span').forEach((word) => ruler.observe(word));
