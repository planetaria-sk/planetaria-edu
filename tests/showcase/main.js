// Kit showcase: composes every part of the shared interface kit with a running clock and a
// star field. A test fixture for the browser tests and the screenshot checkpoint. Not part of
// the published site. Every user-facing string comes from a locale file.
import { createClock } from '../../site/lib/core/clock.js';
import { createI18n } from '../../site/lib/i18n/i18n.js';
import { fitCanvas } from '../../site/lib/render/canvas.js';
import { drawStars, generateStars } from '../../site/lib/render/starfield.js';
import { createFrameDriver } from '../../site/lib/ui/frame-driver.js';
import { createNumericPanel } from '../../site/lib/ui/panel.js';
import { createPlaybackControls } from '../../site/lib/ui/playback.js';
import { createLabeledSlider } from '../../site/lib/ui/slider.js';

const STAR_SEED = 20261201;
const STAR_COUNT = 400;
const INITIAL_RATE = 1;
const INITIAL_MAGNITUDE_EXPONENT = 3;
const INITIAL_MAGNITUDE = 10 ** INITIAL_MAGNITUDE_EXPONENT;

const params = new URLSearchParams(location.search);
const end = Number(params.get('end') ?? 60);

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('showcase', new URL('./locales/', import.meta.url));
const t = i18n.t;

const text = (selector, key) => {
  document.querySelector(selector).textContent = t(key);
};
document.title = t('showcase.title');
text('[data-testid="title"]', 'showcase.title');
text('[data-testid="kind"]', 'showcase.kind');
text('[data-testid="scale"]', 'showcase.scale');
text('#panel-heading', 'showcase.panelHeading');
text('#sliders-heading', 'showcase.slidersHeading');
document.querySelector('[data-testid="stage"]').setAttribute('aria-label', t('showcase.stage'));

// ---- Clock and its parts ----
const clock = createClock({ endTime: end, rate: INITIAL_RATE });
let steps = 0;

const panel = createNumericPanel({
  t,
  labelledBy: 'panel-heading',
  rows: [
    { key: 'time', labelKey: 'panel.time', unitKey: 'units.second', decimals: 3 },
    { key: 'rate', labelKey: 'panel.rate', unitKey: 'units.secondPerSecond', decimals: 1 },
    { key: 'steps', labelKey: 'panel.steps', decimals: 0 },
    { key: 'magnitude', labelKey: 'panel.magnitude', unitKey: 'units.metre', decimals: 3 },
  ],
});
document.querySelector('#panel').append(panel.element);

const rateSlider = createLabeledSlider({
  id: 'rate',
  testId: 'rate-slider',
  labelKey: 'slider.rate',
  unitKey: 'units.secondPerSecond',
  min: 0.1,
  max: 10,
  step: 0.1,
  position: INITIAL_RATE,
  decimals: 1,
  readoutWidth: 5,
  onInput: (value) => clock.setRate(value),
  t,
});

// Logarithmic test quantity: the slider position is the exponent, the value is 10^position.
const magnitudeSlider = createLabeledSlider({
  id: 'magnitude',
  testId: 'magnitude-slider',
  labelKey: 'slider.magnitude',
  unitKey: 'units.metre',
  min: 0,
  max: 9,
  step: 0.1,
  position: INITIAL_MAGNITUDE_EXPONENT,
  decimals: 3,
  readoutWidth: 17,
  toValue: (position) => 10 ** position,
  onInput: (value) => panel.setValue('magnitude', value),
  t,
});
document.querySelector('#sliders').append(rateSlider.element, magnitudeSlider.element);

function refreshPanel() {
  panel.setValue('time', clock.time);
  panel.setValue('rate', clock.rate);
  panel.setValue('steps', steps);
}

function resetAll() {
  clock.reset();
  clock.setRate(INITIAL_RATE);
  rateSlider.setPosition(INITIAL_RATE);
  magnitudeSlider.setPosition(INITIAL_MAGNITUDE_EXPONENT);
  steps = 0;
  refreshPanel();
  panel.setValue('magnitude', INITIAL_MAGNITUDE);
}

const playback = createPlaybackControls({
  clock,
  t,
  onReset: resetAll,
  scrubUnitKey: 'units.second',
});
document.querySelector('#playback').append(playback.element);

clock.subscribe(refreshPanel);
panel.setValue('magnitude', INITIAL_MAGNITUDE);
refreshPanel();

// ---- Stage ----
const canvas = document.querySelector('[data-testid="stage"]');
function drawStage() {
  const { width, height } = canvas.getBoundingClientRect();
  const ctx = fitCanvas(canvas, { width, height, dpr: window.devicePixelRatio });
  ctx.clearRect(0, 0, width, height);
  drawStars(ctx, generateStars({ seed: STAR_SEED, width, height, count: STAR_COUNT }));
}
new ResizeObserver(drawStage).observe(canvas);
drawStage();

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
createFrameDriver({
  clock,
  onFrame: () => {
    if (clock.running) {
      steps += 1;
      refreshPanel();
    }
  },
}).start();

window.showcase = { clock, panel };
document.documentElement.dataset.ready = 'true';
