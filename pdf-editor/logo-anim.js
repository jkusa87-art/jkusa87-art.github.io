// Ikona programu w oknie: po najechaniu (albo dotknięciu) gra animacja, potem wraca do statycznej.
(function () {
  function init() {
    document.querySelectorAll("img.logo[data-anim]").forEach(function (img) {
      var still = img.getAttribute("src"), anim = img.getAttribute("data-anim"), t = 0;
      function stop() { clearTimeout(t); img.src = still; }
      function play() { clearTimeout(t); img.src = anim + "?" + Date.now(); t = setTimeout(stop, 4000); }
      img.addEventListener("pointerenter", play);
      img.addEventListener("pointerleave", stop);
      img.addEventListener("click", play);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
