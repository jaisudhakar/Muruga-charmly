'use strict';
const buddy = window.VelBuddy.createBuddy(document.getElementById('stage'), {
  clickable: (rects) => window.vel.clickable(rects),
  hover: (over) => window.vel.hover(over)
});
window.vel.onVisit(async (visit) => {
  const result = await buddy.visit(visit);
  if (result) window.vel.finished(result);
});
