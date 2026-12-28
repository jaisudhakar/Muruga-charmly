'use strict';
// Photo-real artwork (AI-generated for this project). Stage is 760 x 520, ground at y = 500.
(function () {
  // The web preview sets VEL_IMG to inline the pictures; the app loads them from disk.
  const src = (name) => (window.VEL_IMG && window.VEL_IMG[name]) || `img/${name}.${name === 'ride' ? 'webm' : 'webp'}`;
  const image = (name, x, y, width, height) =>
    `<image href="${src(name)}" x="${x}" y="${y}" width="${width}" height="${height}"/>`;

  window.VelArt = {
    scene: () => `<svg viewBox="0 0 760 520" preserveAspectRatio="xMaxYMax meet">
      <defs><radialGradient id="halo"><stop offset=".35" stop-color="#ffe9a0" stop-opacity=".8"/><stop offset="1" stop-color="#ffc83d" stop-opacity="0"/></radialGradient></defs>
      <ellipse class="shadow shadow-bird" cx="545" cy="499" rx="105" ry="10" fill="#000" opacity=".28"/>
      <ellipse class="shadow shadow-god" cx="300" cy="499" rx="66" ry="8" fill="#000" opacity=".28"/>
      <g class="ground">
        <g class="peacock">${image('peacock', 396, 170, 343, 332)}</g>
        <g class="god">
          <g class="breathe">
            <circle class="halo" cx="297" cy="222" r="78" fill="url(#halo)"/>
            ${image('muruga', 232, 168, 158, 334)}
          </g>
        </g>
      </g>
      <g class="flyer"><g class="soar"><foreignObject x="118" y="70" width="620" height="399"><video class="wings" src="${src('ride')}" width="620" height="399" muted loop autoplay playsinline></video></foreignObject></g></g>
      <g class="sparks"></g>
    </svg>`
  };
})();
