/* Preserve bookmarks from the former single-file atlas. */
(() => {
  const routes = { "#case-embodied": "embodied/index.html", "#case-codegen": "codegen/index.html" };
  function followLegacyBookmark() {
    const destination = routes[location.hash];
    if (destination) location.replace(destination + location.search);
  }
  window.addEventListener("hashchange", followLegacyBookmark);
  followLegacyBookmark();
})();
