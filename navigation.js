(() => {
  "use strict";
  const header = document.querySelector(".site-header");
  const sourceNav = header && header.querySelector(".header-nav");
  const toggle = header && header.querySelector(".menu-toggle");
  if (!header || !sourceNav || !toggle) return;

  const shade = document.createElement("div");
  shade.className = "aurora-nav-shade";
  shade.hidden = true;
  shade.setAttribute("aria-hidden", "true");

  const drawer = document.createElement("nav");
  drawer.className = "aurora-mobile-navigation";
  drawer.id = "aurora-mobile-navigation";
  drawer.setAttribute("aria-label", "Navegação principal");
  // Fix the drawer to the physical left edge, independent of page direction.
  drawer.style.setProperty("position", "fixed", "important");
  drawer.style.setProperty("left", "0", "important");
  drawer.style.setProperty("right", "auto", "important");
  drawer.style.setProperty("inset-inline-start", "0", "important");
  drawer.style.setProperty("inset-inline-end", "auto", "important");
  drawer.style.setProperty("direction", "ltr", "important");
  drawer.setAttribute("aria-hidden", "true");
  drawer.inert = true;

  const head = document.createElement("div");
  head.className = "aurora-mobile-navigation-head";
  const label = document.createElement("span");
  label.textContent = "NAVEGAÇÃO";
  const close = document.createElement("button");
  close.className = "aurora-menu-close";
  close.type = "button";
  close.setAttribute("aria-label", "Fechar navegação");
  close.textContent = "Fechar";
  head.append(label, close);
  drawer.append(head);

  sourceNav.querySelectorAll("a").forEach((original) => {
    const link = original.cloneNode(true);
    link.classList.remove("active");
    if (original.classList.contains("active") || original.getAttribute("aria-current") === "page") {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
    drawer.append(link);
  });

  const foot = document.createElement("p");
  foot.className = "aurora-mobile-navigation-foot";
  foot.textContent = "Aurora Community";
  drawer.append(foot);
  document.body.append(shade, drawer);
  toggle.setAttribute("aria-controls", drawer.id);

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
    requestAnimationFrame(() => {
      drawer.classList.add("is-open");
      drawer.style.setProperty("transform", "translate3d(0, 0, 0)", "important");
    });
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Fechar navegação");
    close.focus();
  }

  function closeMenu(restoreFocus = true) {
    const wasOpen = toggle.getAttribute("aria-expanded") === "true";
    drawer.classList.remove("is-open");
    drawer.style.setProperty("transform", "translate3d(-110%, 0, 0)", "important");
    drawer.inert = true;
    drawer.setAttribute("aria-hidden", "true");
    shade.hidden = true;
    shade.setAttribute("aria-hidden", "true");
    document.body.style.overflow = previousOverflow;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir navegação");
    if (wasOpen && restoreFocus) (previousFocus && previousFocus.isConnected ? previousFocus : toggle).focus();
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
    const items = Array.from(drawer.querySelectorAll("a, button")).filter((item) => !item.disabled);
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last && last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first && first.focus();
    }
  });

  const desktopQuery = window.matchMedia("(min-width: 761px)");
  const handleDesktopChange = (event) => { if (event.matches) closeMenu(false); };
  if (desktopQuery.addEventListener) desktopQuery.addEventListener("change", handleDesktopChange);
  else if (desktopQuery.addListener) desktopQuery.addListener(handleDesktopChange);
})();