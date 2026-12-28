(() => {
  "use strict";
  const dataUrl = "content/colecoes.json?v=20261228-audit1";
  const grid = document.getElementById("collections-grid");
  const empty = document.getElementById("collections-empty");
  const count = document.getElementById("collection-count");
  const search = document.getElementById("collection-search");
  const category = document.getElementById("collection-category");
  const toggle = document.querySelector(".menu-toggle");
  const drawer = document.getElementById("mobile-drawer");
  const shade = document.getElementById("mobile-shade");
  const close = drawer?.querySelector(".drawer-close");
  let collections = [];

  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const normalize = value => String(value ?? "").toLocaleLowerCase("pt-PT").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const safeExternalUrl = value => {
    try { const url = new URL(String(value || ""), window.location.href); return url.protocol === "https:" ? url.href : ""; }
    catch { return ""; }
  };

  function render() {
    if (!grid || !empty) return;
    const term = normalize(search?.value.trim());
    const selected = category?.value || "";
    const visible = collections.filter(item => item?.status === "published")
      .filter(item => !selected || item.category === selected)
      .filter(item => !term || normalize([item.title,item.description,item.category].join(" ")).includes(term))
      .sort((a,b) => (Number(a.order)||0)-(Number(b.order)||0) || String(a.title).localeCompare(String(b.title),"pt"));
    if (count) count.textContent = visible.length + (visible.length === 1 ? " coleção" : " coleções");
    grid.innerHTML = visible.map(item => {
      const titleText = String(item.title || "Coleção");
      const title = escapeHTML(titleText);
      const url = safeExternalUrl(item.externalUrl);
      const action = url
        ? '<a href="' + escapeHTML(url) + '" target="_blank" rel="noopener noreferrer">Abrir coleção</a>'
        : '<span>Publicada pela Aurora</span>';
      const coverPath = String(item.cover || "");
      const cover = coverPath && !/^(?:javascript|data):/i.test(coverPath)
        ? '<div class="card-cover"><img src="' + escapeHTML(coverPath) + '" alt="Capa da coleção ' + title + '" loading="lazy" decoding="async" width="480" height="560"></div>'
        : '<div class="card-cover card-cover-fallback" aria-hidden="true"><span>' + title + '</span></div>';
      return '<article class="collection-card">' + cover + '<div class="card-body"><span class="card-category">' + escapeHTML(item.category || "Coleção") + '</span><h3>' + title + '</h3><p>' + escapeHTML(item.description || "") + '</p><div class="card-action">' + action + '</div></div></article>';
    }).join("");
    empty.hidden = visible.length > 0;
    grid.hidden = visible.length === 0;
    if (!visible.length) {
      empty.querySelector("h3").textContent = term || selected ? "Não encontrámos essa coleção." : "Ainda não existem coleções publicadas.";
      empty.querySelector("p").textContent = "Experimente outra pesquisa ou categoria.";
    }
  }

  async function load() {
    if (!grid || !empty) return;
    try {
      const response = await fetch(dataUrl, { headers: { Accept: "application/json" }, cache: "force-cache" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const payload = await response.json();
      collections = Array.isArray(payload) ? payload : payload.collections;
      if (!Array.isArray(collections)) throw new Error("Formato de dados inválido");
      if (category) {
        const categories = [...new Set(collections.filter(x => x?.status === "published").map(x => x.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"pt"));
        category.innerHTML = '<option value="">Todas as categorias</option>' + categories.map(x=>'<option value="' + escapeHTML(x) + '">' + escapeHTML(x) + '</option>').join("");
      }
      render();
    } catch (error) {
      console.error("Falha ao carregar coleções", error);
      if (count) count.textContent = "Indisponível";
      empty.hidden = false;
      empty.querySelector("h3").textContent = "Não foi possível carregar as coleções.";
      empty.querySelector("p").textContent = "Verifique a ligação e tente novamente.";
      grid.hidden = true;
    }
  }

  search?.addEventListener("input", render);
  category?.addEventListener("change", render);

  function setMenu(open) {
    if (!toggle || !drawer || !shade) return;
    drawer.classList.toggle("open", open);
    shade.classList.toggle("open", open);
    shade.hidden = !open;
    drawer.inert = !open;
    drawer.setAttribute("aria-hidden", String(!open));
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    document.body.classList.toggle("menu-open", open);
    if (open) close?.focus(); else toggle.focus();
  }
  toggle?.addEventListener("click",()=>setMenu(toggle.getAttribute("aria-expanded")!=="true"));
  close?.addEventListener("click",()=>setMenu(false));
  shade?.addEventListener("click",()=>setMenu(false));
  document.addEventListener("keydown",event=>{if(event.key==="Escape" && toggle?.getAttribute("aria-expanded")==="true")setMenu(false)});
  load();
})();