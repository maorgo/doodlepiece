// Builds the before/after sliders. Each .ba element names its pictures in one of two ways:
//   data-art="cat"                          -> img/cat-before.webp and img/cat-after.webp (our illustrations)
//   data-before="a.jpg" data-after="b.jpg"  -> your own photos, which replace the illustration
// The illustrations are rendered by art/doodles.py.
{
  const rtl = document.documentElement.dir === 'rtl';

  document.querySelectorAll('.ba').forEach((slider, index) => {
    const { art, label, before, after } = slider.dataset;
    const real = before && after;

    const layer = (src, name) => {
      const div = document.createElement('div'), img = document.createElement('img');
      div.className = `ba-layer ba-${name}`;
      img.alt = '';                                  // the slider's own label describes the pair
      img.decoding = 'async';
      img.draggable = false;
      if (index > 0) img.loading = 'lazy';
      if (rtl && !real) img.style.transform = 'scaleX(-1)'; // keeps the loose piece on the puzzle side
      img.src = src;
      div.append(img);
      return div;
    };
    const tag = (text, side) => {
      const span = document.createElement('span');
      span.className = `ba-tag ba-tag-${side}`;
      span.textContent = text;
      span.setAttribute('aria-hidden', 'true');
      span.style.transition = 'opacity .2s';
      return span;
    };

    const start = tag(STRINGS.before, 'start'), end = tag(STRINGS.after, 'end');
    const handle = document.createElement('div');
    handle.className = 'ba-handle';
    const range = document.createElement('input');
    Object.assign(range, { type: 'range', min: 0, max: 100, step: 1, value: 50 });
    range.setAttribute('aria-label', STRINGS.compare(label));
    range.style.touchAction = 'pan-y';               // a vertical swipe still scrolls the page

    const show = () => {
      const value = Number(range.value);
      slider.style.setProperty('--pos', `${value}%`);
      range.setAttribute('aria-valuetext', STRINGS.position(value));
      start.style.opacity = value < 24 ? 0 : 1;
      end.style.opacity = value > 76 ? 0 : 1;
    };
    range.addEventListener('input', show);

    // iPhones only move a range input when the thumb itself is touched, so follow the finger instead.
    let startX = null;
    const follow = event => {
      const box = slider.getBoundingClientRect(), share = (event.clientX - box.left) / box.width;
      range.value = Math.round((rtl ? 1 - share : share) * 100);
      show();
    };
    range.addEventListener('pointerdown', event => { startX = event.pointerType === 'mouse' ? null : event.clientX; });
    range.addEventListener('pointermove', event => { if (startX !== null && Math.abs(event.clientX - startX) > 4) follow(event); });
    range.addEventListener('pointerup', event => { if (startX !== null) follow(event); startX = null; });
    range.addEventListener('pointercancel', () => { startX = null; });

    slider.append(
      layer(real ? after : `img/${art}-after.webp`, 'after'),
      layer(real ? before : `img/${art}-before.webp`, 'before'),
      handle, start, end, range,
    );
    show();
  });
}
