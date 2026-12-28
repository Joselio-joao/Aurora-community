(() => {
  "use strict";

  const header = document.querySelector(".site-header");
  const sourceNav = header?.querySelector(".header-nav");
  const toggle = header?.querySelector(".menu-toggle");
  if (!header || !sourceNav || !toggle || document.getElementById("aurora-mobile-navigation")) return;

  const shade = document.createElement("button");
  shade.type = "button";
  shade.className = "aurora-nav-shade";
  shade.setAttribute("aria-label", "Fechar navegação");
  shade.setAttribute("aria-hidden", "true");
  shade.hidden = true;

  const drawer = document.createElement("nav");
  drawer.className = "aurora-mobile-navigation";
  drawer.id = "aurora-mobile-navigation";
  drawer.setAttribute("aria-label", "Navegação principal");
  drawer.setAttribute("aria-hidden", "true");
  drawer.inert = true;

  // O painel fica ancorado na margem física esquerda e desliza a partir dela.
  Object.assign(drawer.style, {
    position: "fixed",
    top: "0",
    bottom: "0",
    left: "0",
    right: "auto",
    marginLeft: "0",
    marginRight: "auto",
    transform: "translate3d(-101%, 0, 0)",
    transformOrigin: "left center",
    willChange: "transform"
  });

  const head = document.createElement("div");
  head.className = "aurora-mobile-navigation-head";
  const label = document.createElement("span");
  label.textContent = "NAVEGAÇÃO";
  const close = document.createElement("button");
  close.className = "aurora-menu-close";
  close.type = "button";
  close.textContent = "Fechar";
  close.setAttribute("aria-label", "Fechar navegação");
  head.append(label, close);
  drawer.append(head);

  sourceNav.querySelectorAll("a").forEach((original) => {
    const link = original.cloneNode(true);
    if (original.classList.contains("active") || original.getAttribute("aria-current") === "page") {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
      link.classList.remove("active");
    }
    drawer.append(link);
  });

  const foot = document.createElement("p");
  foot.className = "aurora-mobile-navigation-foot";
  foot.textContent = "Aurora Community";
  drawer.append(foot);
  document.body.append(shade, drawer);

  toggle.setAttribute("aria-controls", drawer.id);
  toggle.setAttribute("aria-expanded", "false");

  let previousOverflow = "";
  let previousFocus = null;

  function openMenu() {
    if (window.matchMedia("(min-width: 761px)").matches) return;
    previousFocus = document.activeElement;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    shade.hidden = false;
    shade.setAttribute("aria-hidden", "false");
    drawer.inert = false;
    drawer.setAttribute("aria-hidden", "false");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Fechar navegação");

    requestAnimationFrame(() => {
      drawer.classList.add("is-open");
      drawer.style.transform = "translate3d(0, 0, 0)";
    });
    close.focus();
  }

  function closeMenu(restoreFocus = true) {
    const wasOpen = toggle.getAttribute("aria-expanded") === "true";
    drawer.classList.remove("is-open");
    drawer.style.transform = "translate3d(-101%, 0, 0)";
    drawer.inert = true;
    drawer.setAttribute("aria-hidden", "true");
    shade.hidden = true;
    shade.setAttribute("aria-hidden", "true");
    document.body.style.overflow = previousOverflow;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir navegação");
    if (wasOpen && restoreFocus) (previousFocus?.isConnected ? previousFocus : toggle).focus();
  }

  toggle.addEventListener("click", () => {
    toggle.getAttribute("aria-expanded") === "true" ? closeMenu() : openMenu();
  });
  close.addEventListener("click", () => closeMenu());
  shade.addEventListener("click", () => closeMenu());
  drawer.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => closeMenu(false)));

  document.addEventListener("keydown", (event) => {
    if (toggle.getAttribute("aria-expanded") !== "true") return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (event.key !== "Tab") return;
    const items = [...drawer.querySelectorAll("a, button")].filter((item) => !item.disabled);
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });

  const desktopQuery = window.matchMedia("(min-width: 761px)");
  const handleDesktopChange = (event) => { if (event.matches) closeMenu(false); };
  if (desktopQuery.addEventListener) desktopQuery.addEventListener("change", handleDesktopChange);
  else desktopQuery.addListener(handleDesktopChange);
})();