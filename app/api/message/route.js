const LOCAL_API_URL =
  process.env.LOCAL_API_URL || "http://localhost:2000/send/message";

const sessions = {};

function setAwait(from, key) {
  sessions[from] = { awaiting: key };
}

function clearAwait(from) {
  delete sessions[from];
}

async function sendWhatsAppMessage(phone, message) {
  try {
    await fetch(LOCAL_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, message }),
    });
    console.log("Message sent →", phone);
  } catch (err) {
    console.error("Send error:", err.message);
  }
}

export async function POST(req) {
  try {
    let body;
    try {
      body = await req.json();
    } catch (e) {
      console.log("Failed to parse JSON body");
      return new Response("OK", { status: 200 });
    }

    console.log("Webhook received:", JSON.stringify(body));

    // Extract message from different possible payload structures
    let from = body.from || body.phone || body.sender;
    let messageText = body.message || body.text;

    // Handle nested message object
    if (typeof messageText === "object") {
      messageText = messageText?.text || messageText?.body || JSON.stringify(messageText);
    }

    if (!from || !messageText) {
      console.log("Missing from or message", { from, messageText });
      return new Response("OK", { status: 200 });
    }

    from = String(from);
    messageText = String(messageText).trim();
    const lower = messageText.toLowerCase();

    console.log(`Incoming: ${from} → ${messageText}`);

  // Check if user is in a wait state
  if (sessions[from]?.awaiting === "order_id") {
    await sendWhatsAppMessage(
      from,
      `🔎 Order ID *${messageText}*\nStatus: In transit 🚚\nETA: 2 days`
    );
    clearAwait(from);
    return new Response("OK", { status: 200 });
  }

  if (sessions[from]?.awaiting === "ticket_desc") {
    await sendWhatsAppMessage(
      from,
      `📝 Ticket Created!\nOur team will contact you shortly.`
    );
    clearAwait(from);
    return new Response("OK", { status: 200 });
  }

  // Main menu handling
  if (["hi", "hello", "menu", "start"].includes(lower)) {
    await sendWhatsAppMessage(
      from,
      `👋 Welcome to *ABC Business Support*!\n\nChoose an option:\n\n1️⃣ Product Details\n2️⃣ Order Tracking\n3️⃣ Create Support Ticket\n4️⃣ Talk to Agent\n5️⃣ Business Hours`
    );
    return new Response("OK", { status: 200 });
  }

  // 1) Product Details
  if (lower === "1" || lower.includes("product")) {
    await sendWhatsAppMessage(
      from,
      `📦 *Products Available:*\n\n1. Product A – ₹999\n2. Product B – ₹1,999\n\nReply with product name (example: *Product A*)`
    );
    return new Response("OK", { status: 200 });
  }

  if (lower.includes("product a")) {
    await sendWhatsAppMessage(
      from,
      `📘 *Product A*\nPrice: ₹999\nWarranty: 1 year\nPerfect for beginners!`
    );
    return new Response("OK", { status: 200 });
  }

  if (lower.includes("product b")) {
    await sendWhatsAppMessage(
      from,
      `📙 *Product B*\nPrice: ₹1,999\nWarranty: 2 years\nPremium quality for professionals.`
    );
    return new Response("OK", { status: 200 });
  }

  // 2) Order Tracking
  if (lower === "2" || lower.includes("order")) {
    await sendWhatsAppMessage(from, "📦 Please enter your *Order ID*:");
    setAwait(from, "order_id");
    return new Response("OK", { status: 200 });
  }

  // 3) Support Ticket
  if (lower === "3" || lower.includes("ticket")) {
    await sendWhatsAppMessage(from, "📝 Describe your issue to create a ticket:");
    setAwait(from, "ticket_desc");
    return new Response("OK", { status: 200 });
  }

  // 4) Talk to Agent
  if (lower === "4" || lower.includes("agent") || lower.includes("human")) {
    await sendWhatsAppMessage(
      from,
      "👨‍💼 Connecting you to a human agent… Please wait!"
    );
    return new Response("OK", { status: 200 });
  }

  // 5) Business Hours
  if (lower === "5" || lower.includes("hour")) {
    await sendWhatsAppMessage(
      from,
      `⏱ *Business Hours*\nMon–Sat: 9 AM – 7 PM\n📍 Location: Chennai\n☎ Contact: 98765 43210`
    );
    return new Response("OK", { status: 200 });
  }

  // Default fallback
  await sendWhatsAppMessage(
    from,
    "❓ Sorry, I didn't understand.\nType *menu* to see options."
  );

  return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("POST handler error:", error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}

export async function GET(req) {
  return new Response(JSON.stringify({ status: "OK", message: "Webhook is running" }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
