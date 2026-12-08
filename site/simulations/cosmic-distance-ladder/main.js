// SIM-022, the cosmic distance ladder: two views, "Rebrík" (the ladder and the detail of a rung)
// and "Kde ten objekt naozaj je" (one distance line, seven objects as bars, five sliders). Wires the
// state, the layouts and drawing of the scene and the interface kit. Every user-facing string comes
// from a locale file; every measured value goes through the formatter.
import { createSession, examples, travelTime, computeState } from '../../lib/core/ladder-state.js';
import { distanceUnit } from '../../lib/core/ladder-axes.js';
import { PICTURES } from '../../lib/core/ladder-pictures.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { LIGHT_YEAR, SECONDS_PER_DAY, SPEED_OF_LIGHT } from '../../lib/physics/constants.js';
import {
  COSMOLOGY,
  EDGE,
  FURTHER_METHODS,
  MEGAPARSEC,
  LANDMARKS,
  OBJECTS,
  REDSHIFTS,
  RUNGS,
  RUNG_IDS,
  SLIDER_RANGE,
} from '../../lib/physics/ladder-data.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  COLORS,
  ZOOM,
  ZOOM_ROOM,
  pictureFor,
  zoomFill,
  detailLayout,
  drawDetail,
  drawWhere,
  whereLayout,
  EDGE_WIDTH,
} from '../../lib/render/ladder-scene.js';
import { el } from '../../lib/ui/dom.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';
import { sentenceValues } from './sentence-values.js';

const { formatNumber } = pageNumbers();
const NO_BREAK = ' ';
const YEAR = 365.25 * SECONDS_PER_DAY;
const MAS = Math.PI / 648000000;

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-022');
const written = sentenceValues(formatNumber);
/** @param {string} key @param {Record<string, string | number>} [tokens] */
const say = (key, tokens) => i18n.t(`sim022.${key}`, { ...written[`sim022.${key}`], ...tokens });

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} selector @param {string} text */
const setText = (selector, text) => {
  find(selector).textContent = text;
};

// ---- Numbers: through the formatter, in the visitor's format ----
/** @param {number} value @param {number} [significant] */
function figures(value, significant = 3) {
  if (value === 0) return formatNumber(0, 0);
  const rounded = Number(value.toPrecision(significant));
  return formatNumber(rounded, Math.max(0, significant - 1 - Math.floor(Math.log10(rounded))));
}
const distanceText = (/** @type {number} */ metres) => {
  const unit = distanceUnit(metres);
  return `${figures(metres / unit.size)}${NO_BREAK}${say(`unit.${unit.name}`)}`;
};
/** The uncertainty in per cent: three decimals under 0.01, one otherwise. */
const percentText = (/** @type {number} */ percent) =>
  formatNumber(percent, percent < 0.01 ? 3 : 1);
/** The range of a distance, with as many figures as it takes for its ends to differ. */
function rangeText(
  /** @type {number} */ low,
  /** @type {number} */ high,
  /** @type {number} */ distance,
) {
  const unit = distanceUnit(distance);
  for (let significant = 3; significant < 8; significant++) {
    const a = figures(low / unit.size, significant);
    const b = figures(high / unit.size, significant);
    if (a !== b || significant === 7) {
      return say('label.range', { low: a, high: b, unit: say(`unit.${unit.name}`) });
    }
  }
  return '';
}
/** A time in years, in the unit it reads in. @param {number} seconds */
function timeText(seconds) {
  const years = seconds / YEAR;
  const [key, value] = years >= 1e9 ? ['G', years / 1e9] : ['M', years / 1e6];
  return say(`time.years.${key}`, { value: figures(value) }).replace(' ', NO_BREAK);
}
/** The tick of an axis: the number, and the unit as an abbr with its full meaning. */
function tickNode(/** @type {number} */ distance) {
  const unit = distanceUnit(distance);
  const n = distance / unit.size;
  const rounded = Number(n.toPrecision(3));
  const decimals = n < 1 ? Math.round(-Math.log10(n)) : Number.isInteger(rounded) ? 0 : 1;
  return el('span', {}, [
    `${formatNumber(rounded, decimals)}${NO_BREAK}`,
    el('abbr', { title: say(`unit.full.${unit.name}`), text: say(`unit.${unit.name}`) }),
  ]);
}

const objectName = (/** @type {string} */ id) => say(`object.${id}`);
/** Objects that carry a second name, on a second line of the label. */
const ALIASED = new Set(['bullet']);
/** The name of an object for a label: its name and, where it has one, the other name below. */
const nameNodes = (/** @type {string} */ id) => [
  el('span', { class: 'name', text: objectName(id) }),
  ...(ALIASED.has(id) ? [el('span', { class: 'alias', text: say(`object.${id}.alias`) })] : []),
];
/** A redshift with as many decimals as its source prints. @param {number} z */
const redshiftText = (z) => formatNumber(z, String(z).split('.')[1]?.length ?? 0);
/** The distance of an object; beyond 1 Gly its published redshift follows (SIM-022.5). */
const objectDistance = (/** @type {{ distance: number, redshift?: number }} */ one) =>
  one.redshift !== undefined && one.distance > 1e9 * LIGHT_YEAR
    ? `${distanceText(one.distance)} ${say('label.redshift', { z: redshiftText(one.redshift) }).replaceAll(' ', NO_BREAK)}`
    : distanceText(one.distance);
const rungName = (/** @type {string} */ id) => say(`rung.${id}`);
const byId = (/** @type {string} */ id) =>
  /** @type {(typeof OBJECTS)[number]} */ ([...OBJECTS, ...LANDMARKS].find((one) => one.id === id));

/** @param {string} pictureId @param {string} name @param {number} size */
function pictureNode(pictureId, name, size) {
  const picture = PICTURES[pictureId];
  const node = el(
    'div',
    { class: 'pic', 'data-kind': picture.kind, style: `width:${size}px;height:${size}px` },
    [
      el('img', {
        src: `../../assets/images/${picture.file}`,
        alt: say(`alt.${picture.kind}`, { name }),
        width: String(size),
        height: String(size),
      }),
    ],
  );
  // A drawing is told apart from a photograph by a word on it, not by a ring.
  if (picture.kind === 'drawing') {
    node.append(el('span', { class: 'mark', text: say('pictures.mark') }));
  }
  return node;
}

/**
 * The enlarged strip of a range: a linear track with its middle marked, and the range filled.
 * @param {string} testid @param {string} name
 */
function zoomNode(testid, name) {
  const fill = el('span', { class: 'fill' });
  const node = el(
    'div',
    {
      class: 'zoom',
      'data-testid': testid,
      role: 'img',
      'aria-label': say('zoom.label', { name }),
    },
    [el('span', { class: 'mid' }), fill],
  );
  return { node, fill };
}
/** @param {HTMLElement} fill @param {number} percent */
function setZoom(fill, percent) {
  const { from, to } = zoomFill(percent);
  fill.style.left = `${from * 100}%`;
  fill.style.width = `${(to - from) * 100}%`;
}

// ---- State ----
const session = createSession();
const sample = examples();
const module_ = find('.module');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Static text ----
document.title = say('title');
setText('[data-region="title"]', say('title'));
setText('[data-region="kind"]', say('kind'));
setText('[data-testid="reset"]', i18n.t('controls.reset'));
setText('#ladder-near', say('ladder.near'));
setText('#ladder-edge', say('ladder.edge'));
setText('#ladder-edge-value', say('ladder.edge.value', { distance: distanceText(EDGE.distance) }));
find('#ladder').setAttribute('aria-label', say('ladder.label'));
setText('#further-hidden', say('further.hidden'));
setText('#sliders-heading', say('sliders.heading'));
setText('#sliders-together', say('sliders.together'));
setText('#sliders-rule', `${say('sliders.rule')} ${say('sliders.starts')}`);
setText('#sliders-reset', say('sliders.reset'));
setText('#explain-heading', say('explain.heading'));
for (const key of ['idea', 'far', 'cosmology', 'limits', 'shared', 'differ']) {
  setText(`#explain-${key}`, say(`explain.${key}`));
}
setText('#crisis-heading', say('crisis.heading'));
setText('#crisis-text', say('crisis.text'));
setText('#crisis-link', say('crisis.link'));
setText('#sources-heading', say('sources.heading'));
setText('#pictures-heading', say('pictures.heading'));
setText('#pictures-intro', say('pictures.intro'));
find('#where-canvas').setAttribute('aria-label', say('where.label'));
find('#axis-canvas').setAttribute('aria-label', say('axis.label'));

// The label switch (PL-4.6) hides the text labels of both views.
const labels = createLabelsSwitch({ t: (key) => i18n.t(key), stage: module_ });
find('#labels').append(labels.element);

// ---- Controls ----
const viewButtons = ['ladder', 'where'].map((id) => {
  const button = el('button', {
    type: 'button',
    role: 'tab',
    id: `tab-${id}`,
    'aria-controls': `view-${id}`,
    'data-testid': `view-${id}`,
    text: say(`view.${id}`),
  });
  button.addEventListener('click', () => session.chooseView(id));
  return { id, button };
});
find('#views').setAttribute('aria-label', say('views.label'));
find('#views').append(...viewButtons.map(({ button }) => button));
// Arrow keys move between the tabs and choose the one reached; Home and End go to the ends.
find('#views').addEventListener('keydown', (/** @type {KeyboardEvent} */ event) => {
  const keys = /** @type {Record<string, number>} */ ({ ArrowRight: 1, ArrowLeft: -1 });
  const here = viewButtons.findIndex(({ id }) => id === session.getState().view);
  let next = -1;
  if (event.key in keys) next = (here + keys[event.key] + viewButtons.length) % viewButtons.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = viewButtons.length - 1;
  if (next < 0) return;
  event.preventDefault();
  session.chooseView(viewButtons[next].id);
  viewButtons[next].button.focus();
});

const rungButtons = RUNG_IDS.map((id, index) => {
  const button = el('button', {
    type: 'button',
    class: 'rung',
    'data-testid': `rung-${id}`,
    style: `background:${COLORS[/** @type {keyof typeof COLORS} */ (id)]}55`,
  });
  button.append(el('span', { class: 'name', text: rungName(id) }), el('span', { class: 'reach' }));
  button.addEventListener('click', () => session.chooseRung(id));
  const item = el('li', { class: 'rung-item' }, [button]);
  const items = [item];
  if (index > 0) {
    items.unshift(
      el('li', { class: 'link-item', 'aria-hidden': 'true' }, [
        el('span', { text: say(`link.${id}`) }),
      ]),
    );
  }
  find('#ladder').append(...items);
  return { id, button };
});
/** The reach of each rung in words, from the data. */
function reachText(/** @type {string} */ id) {
  const rung = /** @type {(typeof RUNGS)[number]} */ (RUNGS.find((one) => one.id === id));
  return say(`reach.${id}`, { from: distanceText(rung.from), to: distanceText(rung.to) });
}
for (const { id, button } of rungButtons) {
  button.querySelector('.reach')?.append(reachText(id));
}

const furtherSwitch = el('input', {
  type: 'checkbox',
  role: 'switch',
  'data-testid': 'further-switch',
});
find('#further-switch-wrap').append(furtherSwitch, el('span', { text: say('further.switch') }));
furtherSwitch.addEventListener('change', () =>
  session.setFurther(/** @type {HTMLInputElement} */ (furtherSwitch).checked),
);
// The further methods stand in the ladder itself, after the last rung, in the order of their reach:
// dashed, with no calibration link, marked as independent of the rungs before them.
const methodButtons = FURTHER_METHODS.map(({ id }) => {
  const button = el(
    'button',
    { type: 'button', class: 'rung further', 'data-testid': `method-${id}` },
    [
      el('span', { class: 'name', text: say(`method.${id}`) }),
      el('span', { class: 'reach', text: say(`method.${id}.sub`) }),
      el('span', { class: 'indep', text: say('method.independent.short') }),
    ],
  );
  button.addEventListener('click', () => {
    if (session.getState().further) session.chooseMethod(id);
  });
  const item = el('li', { class: 'rung-item further-item', hidden: '' }, [button]);
  find('#ladder').append(item);
  return { id, button, item };
});

find('[data-testid="reset"]').addEventListener('click', () => {
  session.reset();
  labels.reset();
});
find('#sliders-reset').addEventListener('click', () => session.resetSigmas());

// The sliders of uncertainty: logarithmic, from 0.001 to 20 per cent.
const sliderParts = RUNG_IDS.map((id, index) => {
  const input = /** @type {HTMLInputElement} */ (
    el('input', {
      type: 'range',
      id: `slider-${id}`,
      'data-testid': `slider-${id}`,
      min: String(Math.log10(SLIDER_RANGE.min)),
      max: String(Math.log10(SLIDER_RANGE.max)),
      step: '0.01',
    })
  );
  const own = el('span', { class: 'own' });
  const sum = el('span', { class: 'sum' });
  input.addEventListener('input', () => session.setSigma(index, 10 ** Number(input.value)));
  find('#sliders').append(
    el('div', { class: 'sl' }, [
      el('label', { for: `slider-${id}` }, [
        el('span', {
          class: 'swatch',
          style: `background:${COLORS[/** @type {keyof typeof COLORS} */ (id)]}`,
        }),
        say(`slider.${id}`),
      ]),
      input,
      el('div', { class: 'readout', 'aria-live': 'off' }, [own, sum]),
    ]),
  );
  return { input, own, sum };
});

// ---- The detail of a rung (view 1) ----
const LINKS = {
  radar: '../earth-mars-communication/',
  parallax: '../stellar-parallax/',
  cepheids: '../cepheids-and-distance/',
};
/** @param {string} id */
function exampleText(id) {
  const e = /** @type {any} */ (sample)[id];
  switch (id) {
    case 'radar':
      return say('example.radar', {
        time: figures(e.roundTrip),
        distance: distanceText(e.found),
      });
    case 'parallax':
      return say('example.parallax', {
        parallax: figures(e.parallax / MAS),
        distance: distanceText(e.distance),
      });
    case 'cepheids':
      return say('example.cepheids', {
        period: figures(e.periodDays),
        absolute: formatNumber(e.absolute, 2),
        apparent: formatNumber(e.apparent, 2),
        distance: distanceText(e.found),
      });
    case 'supernovae':
      return say('example.supernovae', {
        apparent: formatNumber(e.apparent, 3),
        absolute: formatNumber(e.absolute, 3),
        distance: distanceText(e.distance),
        published: distanceText(e.published),
      });
    default:
      return [
        ...e.objects.map((/** @type {any} */ one) =>
          say('example.redshift', {
            name: objectName(one.object),
            z: formatNumber(one.z, one.z < 1 ? 3 : 2),
            distance: distanceText(one.distance),
            h0: formatNumber((COSMOLOGY.h0 * MEGAPARSEC) / 1000, 1),
            speed: figures(one.speed / 1000),
            size: say(
              one.object === 'abell370' ? 'example.redshift.third' : 'example.redshift.double',
              {
                ratio: formatNumber(one.ratio, 2),
              },
            ),
          }),
        ),
        say('example.redshift.note'),
      ].join(' ');
  }
}
/** @param {string} id The object. */
function captionText(id) {
  const one = byId(id);
  const parts = [say(`caption.${id}`)];
  if (one.redshift !== undefined) {
    parts.push(
      say('caption.redshift', {
        z: redshiftText(one.redshift),
        time: timeText(/** @type {number} */ (travelTime(id))),
      }),
    );
  }
  return parts.join(' ');
}

/** @param {HTMLElement} overlay @param {ReturnType<typeof detailLayout>} layout */
function buildDetailOverlay(overlay, layout) {
  overlay.replaceChildren();
  for (const box of layout.boxes) {
    const one = byId(box.id);
    const name = objectName(box.id);
    overlay.append(
      el(
        'div',
        {
          class: 'otext body-label',
          'data-testid': `object-${box.id}`,
          'data-align': box.align,
          style: `left:${box.x0}px;top:${box.y0}px;width:${layout.labelWidth}px;height:${box.y1 - box.y0 - layout.picture - 6}px`,
        },
        [...nameNodes(box.id), el('span', { class: 'dist', text: objectDistance(one) })],
      ),
    );
    const pic = pictureNode(one.picture, name, layout.picture);
    pic.style.left = `${box.x - layout.picture / 2}px`;
    pic.style.top = `${box.y1 - layout.picture - 2}px`;
    overlay.append(pic);
  }
  for (const tick of layout.labelTicks) {
    const node = tickNode(tick.distance);
    node.className = 'tick';
    node.style.left = `${tick.x}px`;
    node.style.top = `${layout.axisY + 9}px`;
    overlay.append(node);
  }
  for (const note of layout.notes) {
    overlay.append(
      el('span', {
        class: 'note body-label',
        'data-testid': `axis-note-${note.id}`,
        style: `${note.align === 'left' ? 'left' : 'right'}:4px;top:${note.y}px;max-width:calc(100% - 8px)`,
        text: say(`axis.${note.id}`),
      }),
    );
  }
}

let axisSignature = '';
/** @param {ReturnType<typeof computeState>} state */
function showDetail(state) {
  const detail = state.detail;
  const isMethod = detail.kind === 'method';
  find('#detail-rung').hidden = isMethod;
  find('#detail-method').hidden = !isMethod;
  const link = find('#detail-link');
  if (isMethod) {
    const id = detail.id;
    setText('#detail-title', say(`method.${id}`));
    link.hidden = true;
    setText('#method-text', say(`method.${id}.text`));
    setText('#method-independent', say('method.independent'));
    const source = find('#method-source');
    source.setAttribute(
      'href',
      /** @type {{ source: string }} */ (FURTHER_METHODS.find((m) => m.id === id)).source,
    );
    source.textContent = say('method.source');
    return;
  }
  const id = detail.id;
  setText('#detail-title', rungName(id));
  find('#detail-title').style.color = COLORS[/** @type {keyof typeof COLORS} */ (id)];
  const page = /** @type {Record<string, string>} */ (LINKS)[id];
  link.hidden = !page;
  if (page) {
    link.setAttribute('href', page);
    link.textContent = `${say('detail.open', { name: say(`detail.link.${id}`) })} →`;
  }
  setText('#detail-how', say(`how.${id}`));
  const calib = [
    /** @type {string | null} */ (detail.calibratedBy)
      ? say('calib.by', { name: rungName(/** @type {string} */ (detail.calibratedBy)) })
      : say('calib.base'),
    /** @type {string | null} */ (detail.calibrates)
      ? say('calib.to', { name: rungName(/** @type {string} */ (detail.calibrates)) })
      : say('calib.end'),
  ];
  setText('#detail-calib', calib.join(' '));
  setText('#axis-note', say('axis.note'));
  setText('#detail-example', `${say('example.heading')}: ${exampleText(id)}`);
  if (id === 'cepheids') {
    // The distance modulus, and where the module on Cepheids shows how.
    find('#detail-example').append(
      ` ${say('example.cepheids.modulus')} `,
      el('a', { href: LINKS.cepheids, text: say('detail.link.cepheids') }),
      '.',
    );
  }
  if (id === 'redshift') {
    // Where the rung starts: Hubble's law holds there (kept here, not as the example).
    setText(
      '#detail-how',
      `${say('how.redshift')} ${say('how.redshift.start', { z: formatNumber(REDSHIFTS.hubbleFlowFirst, 4) })}`,
    );
  }

  setText('#captions-heading', `${say('captions.heading')}: ${rungName(id)}`);
  const list = find('#captions');
  list.replaceChildren(
    .../** @type {string[]} */ (detail.objects).map((objectId) => {
      const one = byId(objectId);
      const kind = PICTURES[one.picture].kind;
      return el('li', {}, [
        el('strong', { text: objectName(objectId) }),
        `: ${objectDistance(one)}. ${captionText(objectId)} (${say(`pictures.${kind}`)}) `,
        el('a', { href: one.distanceSource, text: say('captions.source') }),
        ', ',
        el('a', { href: one.methodSource, text: say('captions.method') }),
      ]);
    }),
  );

  const stage = find('#axis-stage');
  const width = Math.floor(stage.clientWidth);
  if (width <= 0) return;
  const layout = detailLayout(
    /** @type {any} */ (detail),
    width,
    pictureFor(find('.body').clientWidth),
  );
  const canvas = find('#axis-canvas');
  canvas.style.height = `${layout.height}px`;
  const ctx = fitCanvas(canvas, {
    width,
    height: layout.height,
    dpr: window.devicePixelRatio || 1,
  });
  drawDetail(ctx, layout, COLORS[/** @type {keyof typeof COLORS} */ (id)]);
  stage.style.height = `${layout.height}px`;
  const signature = `${id}|${width}`;
  if (signature !== axisSignature) {
    axisSignature = signature;
    buildDetailOverlay(find('#axis-overlay'), layout);
  }
  currentLayout = layout;
}

// ---- View 2: where the object really is ----
/** @type {ReturnType<typeof whereLayout> | ReturnType<typeof detailLayout> | null} */
let currentLayout = null;
let whereSignature = '';
/** @type {Record<string, { text: HTMLElement, bar: HTMLElement, zoom: HTMLElement }>} */
let whereParts = {};
/** @type {{ bar: HTMLElement, value: HTMLElement, zoom: HTMLElement }} */
let edgeParts;

/** @param {HTMLElement} overlay @param {ReturnType<typeof whereLayout>} layout */
function buildWhereOverlay(overlay, layout) {
  overlay.replaceChildren();
  whereParts = {};
  for (const box of layout.boxes) {
    const name = objectName(box.id);
    if (box.landmark) {
      // A landmark: no bar and no enlarged strip, and the sliders do not move it. Its text stands
      // just above its picture, in the room of the strip.
      overlay.append(
        el(
          'div',
          {
            class: 'otext body-label',
            'data-testid': `where-${box.id}`,
            'data-align': box.align,
            style: `left:${box.x0}px;top:${box.y0}px;width:${box.x1 - box.x0}px;height:${box.y1 - box.y0 - layout.picture - 6}px`,
          },
          [...nameNodes(box.id), el('span', { class: 'dist', text: objectDistance(byId(box.id)) })],
        ),
      );
      const landmark = pictureNode(byId(box.id).picture, name, layout.picture);
      landmark.style.left = `${box.x - layout.picture / 2}px`;
      landmark.style.top = `${box.y1 - layout.picture - 2}px`;
      overlay.append(landmark);
      continue;
    }
    const text = el('div', {
      class: 'otext body-label',
      'data-testid': `where-${box.id}`,
      'data-align': box.align,
      style: `left:${box.x0}px;top:${box.y0}px;width:${box.x1 - box.x0}px;height:${box.y1 - box.y0 - layout.picture - 6 - ZOOM_ROOM}px`,
    });
    overlay.append(text);
    const zoom = zoomNode(`zoom-${box.id}`, name);
    const zoomWidth = box.x1 - box.x0 - 16;
    zoom.node.style.cssText = `left:${box.x0 + 8}px;top:${box.y1 - layout.picture - 6 - ZOOM_ROOM + 5}px;width:${zoomWidth}px;height:${ZOOM}px`;
    overlay.append(zoom.node);
    const pic = pictureNode(byId(box.id).picture, name, layout.picture);
    pic.style.left = `${box.x - layout.picture / 2}px`;
    pic.style.top = `${box.y1 - layout.picture - 2}px`;
    overlay.append(pic);
    const bar = el('div', { class: 'bar', 'data-testid': `bar-${box.id}` });
    overlay.append(bar);
    whereParts[box.id] = { text, bar, zoom: zoom.fill };
  }
  const bandStyle = (/** @type {string} */ extra) =>
    `top:${layout.bandY + 3}px;height:${layout.bandHeight - 6}px;${extra}`;
  const edgeBar = el('div', { class: 'bar', 'data-edge': 'true', 'data-testid': 'bar-edge' });
  edgeBar.style.cssText += bandStyle('');
  overlay.append(edgeBar);
  for (const [id, bar] of Object.entries(whereParts)) {
    bar.bar.style.cssText = bandStyle('');
    void id;
  }
  const edgeLeft = layout.edgeBox.x0;
  const edgeValue = el('span', { class: 'edge-value', 'data-testid': 'edge-value' });
  const edgeLabel = el(
    'div',
    {
      class: 'edge-label body-label',
      'data-testid': 'edge-label',
      style: `top:${layout.edgeLabelY + 8}px;width:${EDGE_WIDTH}px`,
    },
    [say('where.edge'), el('br'), edgeValue],
  );
  const edgeZoom = zoomNode('zoom-edge', say('zoom.edge'));
  // The strip of the edge stands at the left of its label, level with its first line.
  edgeZoom.node.style.cssText = `left:${edgeLeft}px;top:${layout.edgeLabelY + 8 + 5}px;width:88px;height:${ZOOM}px`;
  overlay.append(edgeZoom.node);
  overlay.append(
    el('p', {
      class: 'note body-label',
      'data-testid': 'zoom-note',
      style: `left:${layout.zoomNote.x}px;top:${layout.zoomNote.y}px;max-width:${layout.zoomNote.width}px`,
      text: say('where.zoom.note'),
    }),
  );
  edgeLabel.style.left = `${edgeLeft}px`;
  overlay.append(edgeLabel);
  edgeParts = { bar: edgeBar, value: edgeValue, zoom: edgeZoom.fill };

  for (const tick of layout.labelTicks) {
    const node = tickNode(tick.distance);
    node.className = 'tick';
    node.style.left = `${tick.x}px`;
    node.style.top = `${layout.axisY + 9}px`;
    overlay.append(node);
  }
  for (const note of layout.notes) {
    const node = el('span', {
      class: 'note body-label',
      'data-testid': `note-${note.id}`,
      style: `left:${note.x}px;top:${note.y}px;white-space:nowrap`,
      text: say(`where.part.${note.id}`),
    });
    if (note.align === 'centre') node.style.transform = 'translateX(-50%)';
    overlay.append(node);
  }
  for (const strip of layout.strips) {
    const name = el('span', {
      class: 'strip-name body-label',
      'data-testid': `strip-${strip.id}`,
      style: `top:${strip.y - 1}px;color:${COLORS[/** @type {keyof typeof COLORS} */ (strip.id)]}`,
      text: rungName(strip.id),
    });
    // The name stands after the strip where there is room, else before it.
    const room = layout.width - strip.x1;
    if (room > rungName(strip.id).length * 9 + 8) name.style.left = `${strip.x1 + 6}px`;
    else name.style.right = `${layout.width - strip.x0 + 6}px`;
    overlay.append(name);
  }
}

/** @param {ReturnType<typeof computeState>} state */
function showWhere(state) {
  const stage = find('#where-stage');
  const width = Math.floor(stage.clientWidth);
  if (width <= 0) return;
  const layout = whereLayout(state, width, pictureFor(find('.body').clientWidth));
  const canvas = find('#where-canvas');
  canvas.style.height = `${layout.height}px`;
  stage.style.height = `${layout.height}px`;
  const ctx = fitCanvas(canvas, {
    width,
    height: layout.height,
    dpr: window.devicePixelRatio || 1,
  });
  drawWhere(ctx, layout);
  const signature = `${width}`;
  if (signature !== whereSignature) {
    whereSignature = signature;
    buildWhereOverlay(find('#where-overlay'), layout);
  }
  for (const one of state.where.objects) {
    const parts = whereParts[one.id];
    const bar = /** @type {(typeof layout.bars)[number]} */ (
      layout.bars.find((b) => b.id === one.id)
    );
    parts.bar.style.left = `${bar.x0}px`;
    parts.bar.style.width = `${bar.x1 - bar.x0}px`;
    setZoom(parts.zoom, one.percent);
    parts.bar.style.background = COLORS[/** @type {keyof typeof COLORS} */ (one.rung)];
    parts.text.replaceChildren(
      ...nameNodes(one.id),
      el('span', {
        class: 'dist',
        text:
          one.id === 'sun'
            ? `${figures(one.distance / distanceUnit(one.distance).size, 1)}${NO_BREAK}${say('unit.au')} (${say('label.minutes', { value: figures(one.distance / SPEED_OF_LIGHT / 60, 2) })})`
            : objectDistance({ distance: one.distance, redshift: byId(one.id).redshift }),
      }),
      el('span', {
        style: `color:${COLORS[/** @type {keyof typeof COLORS} */ (one.rung)]};font-weight:700`,
        text: say('label.percent', { percent: percentText(one.percent) }),
      }),
      el('span', {
        style: `color:${COLORS[/** @type {keyof typeof COLORS} */ (one.rung)]}`,
        text: rangeText(one.low, one.high, one.distance),
      }),
    );
  }
  setZoom(edgeParts.zoom, state.where.edge.percent);
  edgeParts.bar.style.left = `${layout.edge.x0}px`;
  edgeParts.bar.style.width = `${layout.edge.x1 - layout.edge.x0}px`;
  edgeParts.value.textContent = say('where.edge.value', {
    distance: distanceText(state.where.edge.distance),
    percent: percentText(state.where.edge.percent),
  });
  currentLayout = layout;
}

// ---- Show ----
/** @param {ReturnType<typeof computeState>} state */
function show(state) {
  module_.dataset.view = state.view;
  for (const { id, button } of viewButtons) {
    button.setAttribute('aria-selected', String(state.view === id));
    button.tabIndex = state.view === id ? 0 : -1;
  }
  find('#axis-canvas').dataset.testid = state.view === 'ladder' ? 'stage' : 'axis-canvas';
  find('#where-canvas').dataset.testid = state.view === 'where' ? 'stage' : 'where-canvas';
  find('#view-ladder').hidden = state.view !== 'ladder';
  find('#view-where').hidden = state.view !== 'where';
  /** @type {HTMLInputElement} */ (furtherSwitch).checked = state.further;
  find('#further-hidden').hidden = state.further;
  for (const { id, button } of rungButtons) {
    button.setAttribute(
      'aria-pressed',
      String(state.detail.kind === 'rung' && state.detail.id === id),
    );
  }
  for (const { id, button, item } of methodButtons) {
    item.hidden = !state.further;
    button.setAttribute('aria-pressed', String(state.method === id));
  }
  for (const [index, { input, own, sum }] of sliderParts.entries()) {
    if (
      document.activeElement !== input ||
      Number(input.value) !== Math.log10(state.sigmas[index])
    ) {
      input.value = String(Math.log10(state.sigmas[index]));
    }
    own.textContent = say('slider.value', { percent: percentText(state.sigmas[index]) });
    sum.textContent = say('slider.together', { percent: percentText(state.accumulated[index]) });
    input.setAttribute('aria-valuetext', `${own.textContent}, ${sum.textContent}`);
  }
  if (state.view === 'ladder') showDetail(state);
  else showWhere(state);
}

/** A frame set from outside stands until the session changes. @type {ReturnType<typeof computeState> | null} */
let shownFrame = null;
const currentState = () => shownFrame ?? session.getState();
session.subscribe((state) => {
  shownFrame = null;
  show(state);
});
show(currentState());
new ResizeObserver(() => {
  axisSignature = '';
  whereSignature = '';
  show(currentState());
}).observe(find('.body'));

// ---- Sources and credits ----
find('#sources').append(
  ...[
    ...OBJECTS,
    ...LANDMARKS.map((one) => ({
      id: one.id,
      distanceSource: one.source,
      methodSource: one.source,
    })),
  ].map((one) =>
    el('li', {}, [
      `${say('sources.line', { name: objectName(one.id) })}: `,
      el('a', { href: one.distanceSource, text: say('captions.source') }),
      ', ',
      el('a', { href: one.methodSource, text: say('captions.method') }),
    ]),
  ),
  el('li', { text: say('sources.rates') }),
  el('li', {}, [
    `${say('sources.recession')} `,
    el('a', { href: 'https://arxiv.org/abs/astro-ph/0310808', text: 'arXiv' }),
  ]),
);
const usedBy = new Map();
for (const one of [...OBJECTS, ...LANDMARKS]) {
  usedBy.set(one.picture, [...(usedBy.get(one.picture) ?? []), objectName(one.id)]);
}
find('#pictures').append(
  ...[...usedBy].map(([id, names]) => {
    const picture = PICTURES[id];
    const tokens = {
      name: names.join(', '),
      kind: `${say(`pictures.${picture.kind}`)}${picture.shows ? `, ${say(`pictures.shows.${id}`)}` : ''}`,
      credit: picture.credit,
      licence: picture.licence,
    };
    return el('li', {}, [
      say(picture.kind === 'photo' ? 'pictures.line' : 'pictures.line.drawing', tokens),
      ...(picture.page ? [' ', el('a', { href: picture.page, text: '↗' })] : []),
    ]);
  }),
);
void [LIGHT_YEAR, COSMOLOGY, reducedMotion];

// The pictures are loaded and decoded before the page says it is ready, so that a frame drawn
// at once shows them (the files are small).
await Promise.all(
  Object.values(PICTURES).map((picture) => {
    const image = new Image();
    image.src = `../../assets/images/${picture.file}`;
    return image.decode().catch(() => undefined);
  }),
);

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim022: {
    /** The page has no clock: the stub lets the shared tests treat it as one that is stopped. */
    clock: { time: 0, state: 'stopped' },
    session,
    layout: () => currentLayout,
    /**
     * Shows one state of the page, independently of the session and of the label switch: labels
     * are shown unless the parameters say otherwise.
     * @param {Parameters<typeof computeState>[0] & { labels?: boolean }} parameters
     */
    renderFrame(parameters) {
      labels.set(parameters.labels ?? true);
      const state = computeState(parameters);
      // A frame is the final state, not a glide towards it.
      const bars = [...document.querySelectorAll('.bar, .zoom .fill')];
      for (const bar of bars) /** @type {HTMLElement} */ (bar).style.transition = 'none';
      shownFrame = state;
      show(state);
      void module_.offsetWidth;
      requestAnimationFrame(() => {
        for (const bar of bars) /** @type {HTMLElement} */ (bar).style.removeProperty('transition');
      });
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
