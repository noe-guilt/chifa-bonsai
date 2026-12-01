const hostname = window.location.hostname;
const isNetlify = hostname.endsWith(".netlify.app") || hostname.endsWith(".netlify.com");

if (hostname && !isNetlify) {
  const formularioPostulacion = document.querySelector('form[name="postulacion"]');

  if (!(formularioPostulacion instanceof HTMLFormElement)) {
    throw new Error("No se encontró el formulario de postulaciones.");
  }

  const estadoPostulacion = formularioPostulacion.querySelector("[data-postulacion-status]");
  const botonPostulacion = formularioPostulacion.querySelector('button[type="submit"]');

  if (
    !(estadoPostulacion instanceof HTMLParagraphElement) ||
    !(botonPostulacion instanceof HTMLButtonElement)
  ) {
    throw new Error("No se encontró el estado o el botón del formulario de postulaciones.");
  }

  formularioPostulacion.addEventListener("submit", async (event) => {
    event.preventDefault();
    estadoPostulacion.hidden = true;
    estadoPostulacion.classList.remove("postulacion__estado--error");
    botonPostulacion.disabled = true;

    const datos = Object.fromEntries(new FormData(formularioPostulacion).entries());

    try {
      const respuesta = await fetch("/api/postulaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
      });
      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(resultado.error || "No se pudo guardar la postulación.");
      }

      formularioPostulacion.reset();
      estadoPostulacion.textContent = "¡Postulación recibida! Gracias por tu interés en formar parte del equipo.";
    } catch (error) {
      estadoPostulacion.classList.add("postulacion__estado--error");
      estadoPostulacion.textContent = error instanceof Error
        ? error.message
        : "No se pudo enviar la postulación. Inténtalo de nuevo.";
    } finally {
      estadoPostulacion.hidden = false;
      botonPostulacion.disabled = false;
    }
  });
}
