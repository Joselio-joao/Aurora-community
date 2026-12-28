from pathlib import Path
from html.parser import HTMLParser
import re

ROOT = Path(__file__).parent

class AuditParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.duplicates = []
        self.images_without_alt = 0
        self.nav_without_label = 0
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        element_id = attrs.get("id")
        if element_id:
            if element_id in self.ids:
                self.duplicates.append(element_id)
            self.ids.add(element_id)
        if tag == "img" and "alt" not in attrs:
            self.images_without_alt += 1
        if tag == "nav" and not attrs.get("aria-label"):
            self.nav_without_label += 1

missing = []
for html_path in sorted(ROOT.glob("*.html")) + sorted(ROOT.glob("gestao/*.html")):
    source = html_path.read_text(encoding="utf-8")
    parser = AuditParser()
    parser.feed(source)
    if parser.duplicates:
        raise AssertionError(f"IDs duplicados em {html_path.name}: {parser.duplicates}")
    if parser.images_without_alt:
        raise AssertionError(f"Imagens sem alt em {html_path.name}: {parser.images_without_alt}")
    if parser.nav_without_label:
        raise AssertionError(f"Navegação sem aria-label em {html_path.name}")
    for attr in re.findall(r'(?:src|href)="([^"]+)"', source):
        if attr.startswith(("http://", "https://", "#", "mailto:", "tel:", "data:")):
            continue
        path = attr.split("?", 1)[0].split("#", 1)[0]
        if path.endswith((".css", ".js", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg")):
            if not (html_path.parent / path).resolve().exists():
                missing.append(f"{html_path.name} -> {attr}")
if missing:
    raise AssertionError("Referências locais inexistentes: " + ", ".join(missing))
css = (ROOT / "style.css").read_text(encoding="utf-8")
for required in ["prefers-reduced-motion", ":focus-visible", ".collection-card", ".mobile-drawer.open"]:
    if required not in css:
        raise AssertionError(f"Regra CSS em falta: {required}")
print("Auditoria concluída: rotas HTML, IDs, imagens, navegação, assets e regras de acessibilidade.")
