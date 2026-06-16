# Cytro WhatsApp Bot

Cytro es el bot de WhatsApp de NTEK. Recibe mensajes desde WhatsApp Cloud API de Meta, conversa con clientes que quieren cotizar servicios tecnológicos y guarda leads y mensajes en Supabase.

## Stack

- Node.js
- Express
- Axios
- Dotenv
- Supabase JS
- WhatsApp Cloud API
- CommonJS

## Instalación

```bash
npm install
```

Crea un archivo `.env` a partir de `.env.example`:

```bash
cp .env.example .env
```

## Variables de entorno

```env
PORT=3000
WHATSAPP_TOKEN=
PHONE_NUMBER_ID=
VERIFY_TOKEN=cytro_ntek_verify_2026
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

## SQL para Supabase

Ejecuta este SQL en el editor SQL de Supabase. También está disponible en `supabase.sql`.

```sql
create extension if not exists "pgcrypto";

create table if not exists whatsapp_leads (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  name text,
  company text,
  service text,
  message text,
  budget text,
  urgency text,
  status text default 'nuevo',
  last_step text default 'inicio',
  summary text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  direction text not null,
  message text not null,
  created_at timestamp with time zone default now()
);

create index if not exists whatsapp_leads_phone_created_at_idx
  on whatsapp_leads (phone, created_at desc);

create index if not exists whatsapp_messages_phone_created_at_idx
  on whatsapp_messages (phone, created_at desc);
```

## Correr localmente

```bash
npm run dev
```

El backend queda disponible en:

```text
http://localhost:3000
```

Para exponerlo a Meta durante desarrollo puedes usar un túnel como ngrok o Cloudflare Tunnel y configurar la URL pública terminada en `/webhook`.

## Webhook de Meta

En WhatsApp Cloud API configura:

- Callback URL: `https://TU-URL.onrender.com/webhook`
- Verify token: `cytro_ntek_verify_2026`

El endpoint `GET /webhook` valida:

- `hub.mode`
- `hub.verify_token`
- `hub.challenge`

El endpoint `POST /webhook` recibe mensajes en:

```text
entry[0].changes[0].value.messages[0]
```

## Despliegue en Render

1. Sube este proyecto a un repositorio Git.
2. Crea un nuevo Web Service en Render.
3. Conecta el repositorio.
4. Configura:
   - Build command: `npm install`
   - Start command: `npm start`
5. Agrega las variables de entorno del archivo `.env.example`.
6. Copia la URL pública de Render.
7. Configura en Meta:
   - Callback URL: `https://TU-URL.onrender.com/webhook`
   - Verify token: `cytro_ntek_verify_2026`

## Endpoints

- `GET /`: responde `Cytro, bot de WhatsApp de NTEK, está activo.`
- `GET /webhook`: verificación de webhook de Meta.
- `POST /webhook`: recepción de mensajes de WhatsApp.
- `POST /test-message`: prueba local del flujo conversacional sin llamar a WhatsApp Cloud API.

Ejemplo para probar localmente:

```bash
curl -X POST http://localhost:3000/test-message \
  -H "Content-Type: application/json" \
  -d '{"phone":"56912345678","text":"hola"}'
```

Respuesta esperada:

```json
{
  "phone": "56912345678",
  "text": "hola",
  "response": "Hola 👋 Soy Cytro, el asistente virtual de NTEK..."
}
```
