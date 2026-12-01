document.documentElement.classList.add("js");

const menuToggle = document.querySelector("[data-menu-toggle]");
const menu = document.querySelector("#menu-principal");
const menuBackdrop = document.querySelector("[data-menu-backdrop]");
const menuIcons = new Map([
  ["reservas.html", '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m-3 3h7"/>'],
  ["carta.html", '<path d="M4 13a8 8 0 0 0 16 0M3 13h18M6 4v5m-2-2h4m12-3v5"/>'],
  ["historia.html", '<path d="M12 7c-2-2-5-3-9-2v14c4-1 7 0 9 2m0-14c2-2 5-3 9-2v14c-4-1-7 0-9 2m0-14v14"/>'],
  ["espacio.html", '<path d="M12 12c-3-2-4-5-2-8 3 1 4 4 2 8Zm0 0c2-3 5-4 8-2-1 3-4 4-8 2Zm0 0c3 2 4 5 2 8-3-1-4-4-2-8Zm0 0c-2 3-5 4-8 2 1-3 4-4 8-2Zm0 0v9"/>'],
  ["visitanos.html", '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'],
  ["equipo.html", '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>']
]);

if (
  !(menuToggle instanceof HTMLButtonElement) ||
  !(menu instanceof HTMLElement) ||
  !(menuBackdrop instanceof HTMLButtonElement)
) {
  throw new Error("No se encontró el botón, la navegación o el fondo del menú.");
}

menu.inert = true;

menu.querySelectorAll(".menu__enlace").forEach((link) => {
  const iconMarkup = menuIcons.get(link.getAttribute("href"));
  if (!iconMarkup) {
    throw new Error(`No hay un icono definido para ${link.getAttribute("href")}.`);
  }

  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("class", "menu__icono");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("fill", "none");
  icon.setAttribute("stroke", "currentColor");
  icon.setAttribute("stroke-width", "1.7");
  icon.setAttribute("stroke-linecap", "round");
  icon.setAttribute("stroke-linejoin", "round");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = iconMarkup;

  const label = document.createElement("span");
  label.textContent = link.textContent.trim();
  link.replaceChildren(icon, label);
});

const closeMenu = (restoreFocus = false) => {
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Abrir menú de navegación");
  menu.classList.remove("menu--abierto");
  menu.inert = true;
  menuBackdrop.hidden = true;
  document.body.classList.remove("menu-abierto");

  if (restoreFocus) {
    menuToggle.focus();
  }
};

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  if (isExpanded) {
    closeMenu();
    return;
  }

  menuToggle.setAttribute("aria-expanded", "true");
  menuToggle.setAttribute("aria-label", "Cerrar menú de navegación");
  menu.inert = false;
  menu.classList.add("menu--abierto");
  menuBackdrop.hidden = false;
  document.body.classList.add("menu-abierto");
  menu.querySelector("a")?.focus();
});

menuBackdrop.addEventListener("click", () => closeMenu(true));

menu.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest("a")) {
    closeMenu();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    closeMenu(true);
  }
});

const postulacion = document.querySelector("[data-postulacion]");
const abrirPostulacion = document.querySelector("[data-postulacion-abrir]");
const cerrarPostulacion = document.querySelector("[data-postulacion-cerrar]");

abrirPostulacion?.addEventListener("click", () => {
  if (typeof postulacion?.showModal === "function") {
    postulacion.showModal();
  }
});

cerrarPostulacion?.addEventListener("click", () => {
  postulacion?.close();
});

postulacion?.addEventListener("click", (event) => {
  if (event.target === postulacion) {
    postulacion.close();
  }
});
