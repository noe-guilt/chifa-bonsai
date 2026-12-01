const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { DatabaseSync } = require("node:sqlite");

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const DATABASE_PATH = path.join(DATA_DIR, "reservas.sqlite");
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1";
const TURSO_DATABASE_URL = process.env.TURSO_DATABASE_URL;
const TURSO_AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN;
const MAX_BODY_BYTES = 16 * 1024;
const DATABASE_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS reservas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    telefono TEXT NOT NULL,
    correo TEXT NOT NULL,
    fecha TEXT NOT NULL,
    hora TEXT NOT NULL,
    personas INTEGER NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('mesa-individual', 'evento')),
    creada_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS postulaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL,
    telefono TEXT NOT NULL,
    puesto TEXT NOT NULL CHECK (puesto IN ('cocina', 'atencion', 'administracion', 'otro')),
    mensaje TEXT NOT NULL,
    creada_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`
];
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2"
};

let localDatabase;
let tursoDatabase;

async function initializeDatabase() {
  if (TURSO_DATABASE_URL) {
    if (!TURSO_AUTH_TOKEN) {
      throw new Error("Falta configurar TURSO_AUTH_TOKEN para conectarse a Turso.");
    }

    const { createClient } = require("@tursodatabase/serverless/compat");
    tursoDatabase = createClient({
      url: TURSO_DATABASE_URL,
      authToken: TURSO_AUTH_TOKEN
    });

    for (const statement of DATABASE_SCHEMA) {
      await tursoDatabase.execute(statement);
    }
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta configurar TURSO_DATABASE_URL para usar la base de datos persistente.");
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  localDatabase = new DatabaseSync(DATABASE_PATH);
  localDatabase.exec(DATABASE_SCHEMA.join(";"));
}

async function insertRecord(sql, values) {
  if (tursoDatabase) {
    return tursoDatabase.execute({ sql, args: values });
  }
  return localDatabase.prepare(sql).run(...values);
}

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(data));
}

async function readJsonBody(request) {
  const chunks = [];
  let bytes = 0;

  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > MAX_BODY_BYTES) {
      const error = new Error("El formulario es demasiado grande.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("El contenido enviado no es JSON válido.");
    error.statusCode = 400;
    throw error;
  }
}

function validateReservation(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "Completa los datos de la reserva.";
  }

  const { nombre, telefono, correo, fecha, hora, personas, tipo } = data;
  if (
    typeof nombre !== "string" ||
    typeof telefono !== "string" ||
    typeof correo !== "string" ||
    typeof fecha !== "string" ||
    typeof hora !== "string"
  ) {
    return "Completa todos los campos obligatorios.";
  }

  if (nombre.trim().length < 2 || nombre.trim().length > 100) {
    return "El nombre debe tener entre 2 y 100 caracteres.";
  }
  if (telefono.trim().length < 5 || telefono.trim().length > 30) {
    return "Introduce un número de teléfono válido.";
  }
  if (correo.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
    return "Introduce un correo electrónico válido.";
  }
  const [year, month, day] = fecha.split("-").map(Number);
  const parsedDate = new Date(Date.UTC(year, month - 1, day));
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    return "Selecciona una fecha válida.";
  }
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora) || hora < "12:00" || hora > "22:15") {
    return "El horario de reserva es de 12:00 a 22:15.";
  }
  if (!Number.isInteger(personas) || personas < 1 || personas > 50) {
    return "El número de personas debe estar entre 1 y 50.";
  }
  if (tipo !== "mesa-individual" && tipo !== "evento") {
    return "Selecciona un tipo de reserva válido.";
  }

  return null;
}

function validateApplication(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "Completa los datos de la postulación.";
  }

  const { nombre, correo, telefono, puesto, mensaje } = data;
  if (
    typeof nombre !== "string" ||
    typeof correo !== "string" ||
    typeof telefono !== "string" ||
    typeof puesto !== "string" ||
    typeof mensaje !== "string"
  ) {
    return "Completa todos los campos obligatorios.";
  }
  if (nombre.trim().length < 2 || nombre.trim().length > 100) {
    return "El nombre debe tener entre 2 y 100 caracteres.";
  }
  if (correo.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
    return "Introduce un correo electrónico válido.";
  }
  if (telefono.trim().length < 5 || telefono.trim().length > 30) {
    return "Introduce un número de teléfono válido.";
  }
  if (!["cocina", "atencion", "administracion", "otro"].includes(puesto)) {
    return "Selecciona un puesto válido.";
  }
  if (mensaje.trim().length < 10 || mensaje.trim().length > 2000) {
    return "La experiencia debe tener entre 10 y 2000 caracteres.";
  }

  return null;
}

async function serveStaticFile(request, response, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    sendJson(response, 400, { error: "La ruta solicitada no es válida." });
    return;
  }

  const requestedPath = decodedPath === "/" ? "/index.html" : decodedPath;
  const filePath = path.resolve(ROOT, `.${requestedPath}`);
  const relativePath = path.relative(ROOT, filePath);

  if (
    relativePath.startsWith("..") ||
    path.isAbsolute(relativePath) ||
    ["data", "node_modules"].includes(relativePath.split(path.sep)[0]) ||
    path.basename(relativePath).startsWith(".env") ||
    ["server.js", "package.json", "package-lock.json", "render.yaml"].includes(relativePath)
  ) {
    response.writeHead(404);
    response.end("No encontrado");
    return;
  }

  try {
    const file = await fs.promises.stat(filePath);
    if (!file.isFile()) {
      response.writeHead(404);
      response.end("No encontrado");
      return;
    }

    response.writeHead(200, {
      "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Content-Length": file.size,
      "X-Content-Type-Options": "nosniff"
    });
    fs.createReadStream(filePath).pipe(response);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "EACCES") {
      response.writeHead(404);
      response.end("No encontrado");
      return;
    }
    throw error;
  }
}

const server = http.createServer(async (request, response) => {
  const requestUrl = new URL(request.url, "http://localhost");

  try {
    if (requestUrl.pathname === "/api/reservas") {
      if (request.method !== "POST") {
        response.setHeader("Allow", "POST");
        sendJson(response, 405, { error: "Método no permitido." });
        return;
      }

      const data = await readJsonBody(request);
      const validationError = validateReservation(data);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return;
      }

      const result = await insertRecord(
        `INSERT INTO reservas (nombre, telefono, correo, fecha, hora, personas, tipo)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          data.nombre.trim(),
          data.telefono.trim(),
          data.correo.trim(),
          data.fecha,
          data.hora,
          data.personas,
          data.tipo
        ]
      );
      sendJson(response, 201, { id: Number(result.lastInsertRowid), message: "Reserva guardada." });
      return;
    }

    if (requestUrl.pathname === "/api/postulaciones") {
      if (request.method !== "POST") {
        response.setHeader("Allow", "POST");
        sendJson(response, 405, { error: "Método no permitido." });
        return;
      }

      const data = await readJsonBody(request);
      const validationError = validateApplication(data);
      if (validationError) {
        sendJson(response, 400, { error: validationError });
        return;
      }

      const result = await insertRecord(
        `INSERT INTO postulaciones (nombre, correo, telefono, puesto, mensaje)
         VALUES (?, ?, ?, ?, ?)`,
        [
          data.nombre.trim(),
          data.correo.trim(),
          data.telefono.trim(),
          data.puesto,
          data.mensaje.trim()
        ]
      );
      sendJson(response, 201, { id: Number(result.lastInsertRowid), message: "Postulación guardada." });
      return;
    }

    if (requestUrl.pathname.startsWith("/api/")) {
      sendJson(response, 404, { error: "Ruta de API no encontrada." });
      return;
    }

    await serveStaticFile(request, response, requestUrl.pathname);
  } catch (error) {
    if (error.statusCode) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    console.error("Error procesando la solicitud:", error);
    sendJson(response, 500, { error: "Ocurrió un error interno. Inténtalo de nuevo." });
  }
});

async function startServer() {
  await initializeDatabase();
  server.listen(PORT, HOST, () => {
    console.log(`Chifa Bonsái está disponible en http://localhost:${PORT}`);
    console.log(tursoDatabase
      ? "Base de datos: Turso"
      : `Base de datos SQLite: ${DATABASE_PATH}`);
  });
}

startServer().catch((error) => {
  console.error("No se pudo iniciar el servidor o conectar la base de datos:", error);
  process.exitCode = 1;
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(async () => {
      try {
        if (tursoDatabase) {
          await tursoDatabase.close();
        }
        if (localDatabase) {
          localDatabase.close();
        }
        process.exit(0);
      } catch (error) {
        console.error("Error cerrando la base de datos:", error);
        process.exit(1);
      }
    });
  });
}
