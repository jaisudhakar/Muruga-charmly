'use strict';
// The visit: fly in, step down, ask, bless, fly home. Used by the app and the web preview.
(function () {
  const STAND = { x: 300 }; // where Muruga stands beside the peacock
  const BACK = { x: 210, y: -70 }; // offset from there to the peacock's back
  const MID = 428; // the flying picture's centre line, to turn the bird round
  const SVGNS = 'http://www.w3.org/2000/svg';

  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function tween(ms, step) {
    return new Promise((resolve) => {
      let start = null;
      const frame = (now) => {
        if (start === null) start = now;
        const t = Math.min(1, (now - start) / ms);
        step(t);
        if (t < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
  }

  function createBuddy(el, hooks = {}) {
    el.classList.add('stage');
    el.innerHTML = `${window.VelArt.scene()}
      <div class="bubble" role="dialog" aria-live="polite" hidden>
        <div class="who"><b>Muruga</b><span class="kind"></span></div>
        <p class="say"></p>
        <div class="answers"><button class="yes">Yes</button><button class="no">No</button></div>
      </div>`;
    const $ = (s) => el.querySelector(s);
    const flyer = $('.flyer');
    const wings = $('.wings');
    wings.muted = true; // required before a script may start it
    const god = $('.god');
    const ground = $('.ground');
    const bubble = $('.bubble');
    const sparks = $('.sparks');
    let busy = false;
    let reply = null;

    /** face: 1 = facing left (as drawn), -1 = facing right; values between turn it round. */
    const flyTo = (x, y, face = 1) =>
      flyer.setAttribute('transform', `translate(${x} ${y}) translate(${MID} 0) scale(${face} 1) translate(${-MID} 0)`);
    // The scene is 760 x 520 in the bottom-right corner; the screen reaches further up and left.
    const screenSize = () => ({ w: Math.max(760, el.clientWidth), h: Math.max(520, el.clientHeight) });
    const offLeft = () => -screenSize().w - 60; // x where the whole bird is past the left edge
    const nearTop = () => 560 - screenSize().h; // y where the bird flies close to the top
    const groundShadows = (bird, man) => {
      $('.shadow-bird').style.opacity = bird;
      $('.shadow-god').style.opacity = man;
    };
    /** 0 = riding the flying peacock, 1 = standing beside it on the ground. */
    function dismounted(t) {
      flyer.style.opacity = Math.max(0, 1 - t * 2);
      ground.style.opacity = Math.min(1, t * 2);
      god.setAttribute('transform', `translate(${BACK.x * (1 - t)} ${BACK.y * (1 - t) - Math.sin(t * Math.PI) * 40})`);
      groundShadows(0.28 * t, 0.28 * t);
    }

    function hidden() {
      flyTo(offLeft(), nearTop(), -1);
      dismounted(0);
      bubble.hidden = true;
      el.dataset.phase = 'away';
      wings.pause();
    }

    function phase(name) {
      el.dataset.phase = name;
      if (!hooks.clickable) return;
      if (name !== 'waiting') return hooks.clickable(null);
      const box = (node) => {
        const r = node.getBoundingClientRect();
        return { x: Math.floor(r.x) - 12, y: Math.floor(r.y) - 12, width: Math.ceil(r.width) + 24, height: Math.ceil(r.height) + 24 };
      };
      // The bubble pops in with a scale animation, so use its layout box, not its painted size.
      const bubbleBox = { x: bubble.offsetLeft - 16, y: bubble.offsetTop - 16, width: bubble.offsetWidth + 32, height: bubble.offsetHeight + 32 };
      // Everything that is drawn must be inside a rect, or Linux clips it.
      hooks.clickable([box(god), box($('.peacock')), bubbleBox, box($('.shadow-god')), box($('.shadow-bird'))]);
    }

    // In from the left edge, high across the screen, down to the corner, then turn to face left.
    const flyIn = () => {
      const x0 = offLeft();
      const y0 = nearTop();
      return tween(3500 + screenSize().w, (t) => {
        const e = easeOut(t);
        const drop = smooth(Math.min(1, t * 1.25)); // comes down before it arrives
        const face = t < 0.82 ? -1 : lerp(-1, 1, smooth((t - 0.82) / 0.18));
        flyTo(lerp(x0, 0, e), lerp(y0, 20, drop) + Math.sin(t * Math.PI * 5) * 14 * (1 - t), face);
      });
    };

    // Out to the top left, the way the peacock faces.
    const flyOut = () => {
      const x1 = offLeft();
      const y1 = nearTop() - 260;
      return tween(2500 + screenSize().w * 0.9, (t) => {
        const e = easeIn(t);
        flyTo(lerp(0, x1, e), lerp(20, y1, e) - Math.sin(t * Math.PI) * 40);
      });
    };

    const stepDown = () => tween(900, (t) => dismounted(t));
    const mount = () => tween(900, (t) => dismounted(1 - t));

    function shower(count) {
      const colours = ['#ffd24a', '#ff8a3d', '#e0453a', '#fff2b0'];
      for (let i = 0; i < count; i++) {
        const p = document.createElementNS(SVGNS, 'ellipse');
        p.setAttribute('rx', 5);
        p.setAttribute('ry', 8);
        p.setAttribute('cx', STAND.x - 130 + Math.random() * 260);
        p.setAttribute('cy', 150 + Math.random() * 120);
        p.setAttribute('fill', colours[i % colours.length]);
        p.style.animationDelay = `${Math.random() * 0.6}s`;
        p.classList.add('petal');
        sparks.appendChild(p);
      }
      setTimeout(() => (sparks.textContent = ''), 3000);
    }

    function answer(result) {
      if (reply) reply(result);
    }
    $('.yes').addEventListener('click', () => answer('done'));
    $('.no').addEventListener('click', () => answer('later'));
    for (const node of [bubble, god]) {
      node.addEventListener('mouseenter', () => hooks.hover && hooks.hover(true));
      node.addEventListener('mouseleave', () => hooks.hover && hooks.hover(false));
    }

    async function visit({ title, ask, patience = 60000 }) {
      if (busy) return null;
      busy = true;
      hidden();
      wings.play().catch(() => {});
      phase('flying');
      await flyIn();
      phase('landing');
      await stepDown();

      $('.kind').textContent = title;
      $('.say').textContent = ask;
      $('.answers').hidden = false;
      bubble.hidden = false;
      phase('waiting');

      const result = await new Promise((resolve) => {
        const timer = setTimeout(() => resolve('ignored'), patience);
        reply = (r) => {
          clearTimeout(timer);
          resolve(r);
        };
      });
      reply = null;
      if (hooks.hover) hooks.hover(false);
      $('.answers').hidden = true;

      if (result === 'done') {
        $('.say').textContent = 'Well done! My blessings. Vetri Vel!';
        phase('blessing');
        shower(36);
        await sleep(2800);
      } else {
        $('.say').textContent = result === 'later' ? 'All right. I will come back soon.' : 'I will return later.';
        phase('leaving');
        await sleep(1600);
      }

      bubble.hidden = true;
      phase('landing');
      wings.play().catch(() => {});
      await mount();
      phase('flying');
      await flyOut();
      hidden();
      busy = false;
      return result;
    }

    hidden();
    return { visit };
  }

  window.VelBuddy = { createBuddy };
})();
