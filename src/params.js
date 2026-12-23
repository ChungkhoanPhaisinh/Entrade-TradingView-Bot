// Phân tích và kiểm tra tham số lệnh từ webhook (logic thuần, có test).

export const ORDER_TYPES = ["LO", "MTL", "ATO", "ATC", "MOK", "MAK"];

export function normalizeSide(raw) {
  switch (String(raw ?? "").trim().toUpperCase()) {
    case "NB":
    case "BUY":
      return "NB";
    case "NS":
    case "SELL":
      return "NS";
    default:
      return null;
  }
}

export function normalizeOrderType(raw) {
  const v = String(raw ?? "LO").trim().toUpperCase() || "LO";
  return ORDER_TYPES.includes(v) ? v : null;
}

function toBool(raw) {
  return ["1", "true", "yes", "co"].includes(String(raw ?? "").trim().toLowerCase());
}

/** Gộp tham số từ nội dung webhook (JSON hoặc dạng a=1&b=2) và query của địa chỉ; nội dung ưu tiên hơn query. */
export function collectFields(url, bodyText) {
  const fields = {};
  for (const [k, v] of new URL(url).searchParams) fields[k.toLowerCase()] = v;
  const text = String(bodyText ?? "").trim();
  if (text.startsWith("{")) {
    try {
      const obj = JSON.parse(text);
      for (const [k, v] of Object.entries(obj)) if (v !== null && typeof v !== "object") fields[k.toLowerCase()] = String(v);
    } catch {
      return { error: "Nội dung webhook không phải JSON hợp lệ" };
    }
  } else if (text) {
    for (const [k, v] of new URLSearchParams(text)) fields[k.toLowerCase()] = v;
  }
  return { fields };
}

/**
 * Kiểm tra một yêu cầu. action = "order" (đặt lệnh, mặc định) hoặc "close" (đóng vị thế).
 * Trả { ok: true, value } hoặc { ok: false, error }.
 */
export function parseRequest(fields, { maxVolume = 10 } = {}) {
  const action = String(fields.action ?? "order").trim().toLowerCase();
  const symbol = String(fields.symbol ?? "").trim().toUpperCase();
  if (!symbol) return { ok: false, error: "Thiếu symbol (ví dụ VN30F1M)" };

  if (action === "close") {
    const sideRaw = String(fields.side ?? "*").trim();
    const side = sideRaw === "" || sideRaw === "*" ? "*" : normalizeSide(sideRaw);
    if (!side) return { ok: false, error: "side phải là *, NB/BUY hoặc NS/SELL" };
    return { ok: true, value: { action: "close", symbol, side, id: fields.id ?? "" } };
  }
  if (action !== "order") return { ok: false, error: "action phải là order hoặc close" };

  const side = normalizeSide(fields.side);
  if (!side) return { ok: false, error: "side phải là NB/BUY hoặc NS/SELL" };
  const orderType = normalizeOrderType(fields.type);
  if (!orderType) return { ok: false, error: `type phải là một trong ${ORDER_TYPES.join(", ")}` };

  const volume = Number(fields.volume);
  if (!Number.isInteger(volume) || volume < 1) return { ok: false, error: "volume phải là số nguyên từ 1 trở lên" };
  if (volume > maxVolume) return { ok: false, error: `volume vượt trần ${maxVolume} của Worker này` };

  const priceText = String(fields.price ?? "0").trim();
  const price = Number(priceText);
  if (priceText === "" || !Number.isFinite(price) || price < 0)
    return { ok: false, error: "price phải là số (từ khóa ceiling/floor/reference chưa hỗ trợ)" };
  if (orderType === "LO" && price === 0) return { ok: false, error: "Lệnh LO cần price lớn hơn 0" };

  return {
    ok: true,
    value: {
      action: "order",
      symbol,
      side,
      orderType,
      price: orderType === "LO" ? price : 0,
      volume,
      closeOpposite: toBool(fields.close_opposite),
      id: fields.id ?? "",
    },
  };
}
