(() => {
 const toggle=document.querySelector(".menu-toggle"),drawer=document.querySelector(".mobile-drawer"),shade=document.querySelector(".mobile-shade"),close=document.querySelector(".drawer-close");
 if(!toggle||!drawer||!shade)return;
 function set(open){drawer.classList.toggle("open",open);shade.classList.toggle("open",open);shade.hidden=!open;drawer.inert=!open;drawer.setAttribute("aria-hidden",String(!open));toggle.setAttribute("aria-expanded",String(open));document.body.classList.toggle("menu-open",open);if(open)close?.focus();else toggle.focus()}
 toggle.addEventListener("click",()=>set(toggle.getAttribute("aria-expanded")!=="true"));close?.addEventListener("click",()=>set(false));shade.addEventListener("click",()=>set(false));document.addEventListener("keydown",e=>{if(e.key==="Escape"&&toggle.getAttribute("aria-expanded")==="true")set(false)});
})();