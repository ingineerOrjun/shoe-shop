import type { Order } from "./types.js";
import { orderText } from "./orders.js";

/**
 * Sends a new order to the shop's Telegram chat. Free: needs a bot from @BotFather.
 * Env: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID. Without them the order is still saved and shows in /admin.
 * Never throws: a failed message must not lose the order.
 */
export async function notifyShop(order: Order): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) {
    console.info(`[notify] Telegram not set up. Order #${order.number} saved without a message.`);
    return false;
  }
  const site = (process.env.SITE_URL || "").replace(/\/$/, "");
  const text = `New order on the website\n\n${orderText(order)}${site ? `\n\nOpen orders: ${site}/admin` : ""}`;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error(`[notify] Telegram answered ${res.status} for order #${order.number}`);
    return res.ok;
  } catch (e) {
    console.error(`[notify] Telegram message failed for order #${order.number}:`, (e as Error).message);
    return false;
  }
}
