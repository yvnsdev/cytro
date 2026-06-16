const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function saveIncomingMessage(phone, message) {
  return saveMessage(phone, "in", message);
}

async function saveOutgoingMessage(phone, message) {
  return saveMessage(phone, "out", message);
}

async function saveMessage(phone, direction, message) {
  const { data, error } = await supabase
    .from("whatsapp_messages")
    .insert({
      phone,
      direction,
      message
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function getLead(phone) {
  const { data, error } = await supabase
    .from("whatsapp_leads")
    .select("*")
    .eq("phone", phone)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

async function upsertLead(phone, fields) {
  const existingLead = await getLead(phone);
  const payload = {
    ...fields
  };

  if (existingLead) {
    const { data, error } = await supabase
      .from("whatsapp_leads")
      .update({
        ...payload,
        updated_at: new Date().toISOString()
      })
      .eq("id", existingLead.id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  const { data, error } = await supabase
    .from("whatsapp_leads")
    .insert({
      phone,
      ...payload
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

module.exports = {
  supabase,
  saveIncomingMessage,
  saveOutgoingMessage,
  getLead,
  upsertLead
};
