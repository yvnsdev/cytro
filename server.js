require("dotenv").config();

const express = require("express");
const { sendMessage } = require("./services/whatsapp");
const {
  saveIncomingMessage,
  saveOutgoingMessage,
  getLead,
  upsertLead
} = require("./services/supabase");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const MENU_TEXT = `Hola 👋 Soy Cytro, el asistente virtual de NTEK.

Te puedo ayudar a cotizar servicios, resolver dudas iniciales o derivarte con un asesor.

¿Qué necesitas cotizar?

1. Página web / sistema
2. Instalación de red o cámaras
3. Reparación o mantención de PC
4. Automatización con IA
5. Hablar con un asesor

Responde con el número de la opción.`;

const INVALID_MENU_TEXT = `No pude identificar la opción 😅

Responde con un número:

1. Página web / sistema
2. Redes o cámaras
3. Reparación o mantención de PC
4. Automatización con IA
5. Hablar con asesor`;

const TEXT_ONLY_MESSAGE = "Por ahora solo puedo procesar mensajes de texto. Escríbeme con palabras para ayudarte 🙌";

function isMenuRequest(text) {
  const normalized = normalizeText(text);
  return ["hola", "buenas", "menu", "menú", "inicio", "volver", "cotizar", "ayuda"].includes(normalized);
}

function normalizeText(text) {
  return String(text || "")
    .trim()
    .toLowerCase();
}

function parseNameCompany(text) {
  const value = String(text || "").trim();
  const parts = value
    .split(/\s[-/,]\s|[-/,]/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    return {
      name: parts[0],
      company: parts.slice(1).join(" ")
    };
  }

  return {
    name: value,
    company: null
  };
}

async function replyAndSave(phone, body) {
  await sendMessage(phone, body);
  await saveOutgoingMessage(phone, body);
}

async function showMenu(phone) {
  await upsertLead(phone, {
    last_step: "menu",
    status: "nuevo"
  });

  return MENU_TEXT;
}

async function handleMenuOption(phone, text) {
  const option = normalizeText(text);

  if (option === "1") {
    await upsertLead(phone, {
      service: "Página web / sistema",
      last_step: "web_nombre"
    });

    return `Perfecto 🙌 Para cotizar una página web o sistema, primero dime:

¿Cuál es tu nombre y el nombre de tu empresa o proyecto?`;
  }

  if (option === "2") {
    await upsertLead(phone, {
      service: "Redes o cámaras",
      last_step: "redes_detalle"
    });

    return `Excelente. Para cotizar redes o cámaras necesito saber:

¿Es para casa, local, oficina o empresa?
¿Cuántos puntos de red o cámaras necesitas aproximadamente?
¿En qué ciudad o sector sería la instalación?`;
  }

  if (option === "3") {
    await upsertLead(phone, {
      service: "Reparación o mantención de PC",
      last_step: "pc_detalle"
    });

    return `Cuéntame el problema del equipo:

¿Qué equipo es?
¿Qué falla presenta?
¿Necesitas atención presencial o remota?`;
  }

  if (option === "4") {
    await upsertLead(phone, {
      service: "Automatización con IA",
      last_step: "ia_detalle"
    });

    return `Buenísimo. Para evaluar una automatización con IA:

¿Qué proceso quieres automatizar o mejorar en tu empresa?

Por ejemplo:
- Responder clientes
- Generar reportes
- Ordenar datos
- Crear documentos
- Automatizar tareas repetitivas`;
  }

  if (option === "5") {
    await upsertLead(phone, {
      service: "Hablar con asesor",
      last_step: "asesor",
      status: "requiere_contacto"
    });

    return `Perfecto. Un asesor de NTEK revisará tu caso.

Mientras tanto, déjanos tu nombre y qué necesitas consultar.`;
  }

  return INVALID_MENU_TEXT;
}

async function handleConversation(phone, text) {
  const lead = await getLead(phone);

  if (isMenuRequest(text) || !lead) {
    return showMenu(phone);
  }

  switch (lead.last_step) {
    case "menu":
      return handleMenuOption(phone, text);

    case "web_nombre": {
      const parsed = parseNameCompany(text);
      await upsertLead(phone, {
        name: parsed.name,
        company: parsed.company,
        last_step: "web_tipo"
      });

      return `Gracias 🙌

¿Qué tipo de proyecto necesitas?

1. Web informativa
2. Landing page
3. Catálogo de productos o servicios
4. Tienda online
5. Sistema con usuarios o base de datos

Responde con el número o descríbelo con tus palabras.`;
    }

    case "web_tipo":
      await upsertLead(phone, {
        message: text,
        last_step: "web_detalle"
      });

      return `Perfecto.

Ahora cuéntame un poco más:

¿Ya tienes dominio, logo, textos o fotos?
¿Tienes alguna página de referencia que te guste?`;

    case "web_detalle":
      await upsertLead(phone, {
        summary: text,
        last_step: "web_presupuesto"
      });

      return `Buenísimo. Última pregunta:

¿Tienes un presupuesto aproximado y para cuándo necesitas tenerlo listo?`;

    case "web_presupuesto":
      await upsertLead(phone, {
        budget: text,
        status: "listo_para_cotizar",
        last_step: "finalizado"
      });

      return `Excelente 🙌

Ya registré la información inicial de tu proyecto.

Un asesor de NTEK revisará tu solicitud y te responderá con una propuesta o próximos pasos.

Para volver al menú, escribe: menú`;

    case "redes_detalle":
      await upsertLead(phone, {
        message: text,
        status: "listo_para_contactar",
        last_step: "finalizado"
      });

      return `Gracias 🙌

Ya registré tu solicitud de redes o cámaras.

Un asesor de NTEK revisará los detalles para coordinar una visita técnica o cotización.

Para volver al menú, escribe: menú`;

    case "pc_detalle":
      await upsertLead(phone, {
        message: text,
        status: "listo_para_contactar",
        last_step: "finalizado"
      });

      return `Gracias 🙌

Ya registré el problema del equipo.

Un asesor de NTEK te responderá para coordinar diagnóstico, reparación o mantención.

Para volver al menú, escribe: menú`;

    case "ia_detalle":
      await upsertLead(phone, {
        message: text,
        status: "listo_para_cotizar",
        last_step: "finalizado"
      });

      return `Excelente 🙌

Ya registré tu idea de automatización con IA.

Un asesor de NTEK revisará el caso y te contactará para evaluar la solución.

Para volver al menú, escribe: menú`;

    case "asesor":
      await upsertLead(phone, {
        message: text,
        status: "requiere_contacto",
        last_step: "finalizado"
      });

      return `Perfecto 🙌

Ya dejé tu solicitud marcada para que un asesor de NTEK te contacte.

Para volver al menú, escribe: menú`;

    case "finalizado":
      return `Ya tengo registrada tu solicitud 🙌

Un asesor de NTEK te responderá apenas pueda.

Si quieres hacer otra consulta, escribe: menú`;

    default:
      return showMenu(phone);
  }
}

async function handleMessage(phone, text) {
  await saveIncomingMessage(phone, text);

  const responseText = await handleConversation(phone, text);
  await saveOutgoingMessage(phone, responseText);

  return responseText;
}

app.get("/", (req, res) => {
  res.send("Cytro, bot de WhatsApp de NTEK, está activo.");
});

app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === process.env.VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

app.post("/test-message", async (req, res) => {
  try {
    const { phone, text } = req.body || {};

    if (!phone || !text) {
      return res.status(400).json({
        error: "Debes enviar JSON con phone y text."
      });
    }

    const responseText = await handleMessage(phone, text);

    return res.status(200).json({
      phone,
      text,
      response: responseText
    });
  } catch (error) {
    console.error("Error procesando mensaje de prueba:", error);

    return res.status(500).json({
      error: "No se pudo procesar el mensaje de prueba."
    });
  }
});

app.post("/webhook", async (req, res) => {
  try {
    const message = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

    if (!message) {
      return res.sendStatus(200);
    }

    const phone = message.from;
    const text = message.text?.body;

    if (!phone) {
      return res.sendStatus(200);
    }

    if (!text) {
      await saveIncomingMessage(phone, `[mensaje no textual: ${message.type || "desconocido"}]`);
      await replyAndSave(phone, TEXT_ONLY_MESSAGE);
      return res.sendStatus(200);
    }

    await saveIncomingMessage(phone, text);

    const responseText = await handleConversation(phone, text);
    await replyAndSave(phone, responseText);

    return res.sendStatus(200);
  } catch (error) {
    console.error("Error procesando webhook:", error);
    return res.sendStatus(200);
  }
});

app.listen(PORT, () => {
  console.log(`Cytro está activo en el puerto ${PORT}.`);
});

module.exports = {
  app,
  parseNameCompany,
  handleMessage,
  handleConversation
};
