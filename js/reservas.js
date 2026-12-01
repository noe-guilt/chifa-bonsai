const formularioReserva = document.querySelector('form[name="reserva"]');

if (!(formularioReserva instanceof HTMLFormElement)) {
  throw new Error("No se encontró el formulario de reservas.");
}

const estadoReserva = formularioReserva.querySelector("[data-form-status]");
const botonReserva = formularioReserva.querySelector('button[type="submit"]');

if (!(estadoReserva instanceof HTMLParagraphElement) || !(botonReserva instanceof HTMLButtonElement)) {
  throw new Error("No se encontró el estado o el botón del formulario de reservas.");
}

formularioReserva.addEventListener("submit", async (event) => {
  event.preventDefault();
  estadoReserva.hidden = true;
  estadoReserva.classList.remove("formulario__estado--error");
  botonReserva.disabled = true;

  const datos = Object.fromEntries(new FormData(formularioReserva).entries());
  datos.personas = Number(datos.personas);

  try {
    const respuesta = await fetch("/api/reservas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos)
    });
    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(resultado.error || "No se pudo guardar la reserva.");
    }

    formularioReserva.reset();
    estadoReserva.textContent = "¡Reserva recibida! Nos pondremos en contacto contigo para confirmarla.";
  } catch (error) {
    estadoReserva.classList.add("formulario__estado--error");
    estadoReserva.textContent = error instanceof Error
      ? error.message
      : "No se pudo enviar la reserva. Inténtalo de nuevo.";
  } finally {
    estadoReserva.hidden = false;
    botonReserva.disabled = false;
  }
});
