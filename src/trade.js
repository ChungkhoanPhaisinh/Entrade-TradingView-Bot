// Điều phối một yêu cầu đã được kiểm tra: đặt lệnh hoặc đóng vị thế.
// Các trạng thái được coi là còn hiệu lực (lệnh chờ / vị thế đang mở).

export const ACTIVE_STATUSES = [
  "pending",
  "pendingnew",
  "pendingtrigger",
  "new",
  "open",
  "partiallyfilled",
  "doneforday",
  "active",
];

const isActive = (status) => ACTIVE_STATUSES.includes(String(status ?? "").toLowerCase());
const sameSymbol = (item, symbol, type) => {
  const s = String(item.symbol ?? "").toUpperCase();
  return s === symbol || s === type;
};

/** Đóng các vị thế đang mở khớp mã và chiều (side "*" = cả hai chiều). Trả số vị thế đã đóng. */
export async function closeDeals(client, { symbol, type, side }) {
  const deals = await client.listDeals();
  const targets = deals.filter(
    (d) => isActive(d.status) && sameSymbol(d, symbol, type) && (side === "*" || String(d.side).toUpperCase() === side)
  );
  for (const d of targets) await client.closeDeal(d.id);
  return targets.length;
}

/** Hủy các lệnh chờ khớp mã và chiều. Trả số lệnh đã hủy. */
export async function cancelPending(client, { symbol, type, side }) {
  const orders = await client.listOrders();
  const targets = orders.filter(
    (o) => isActive(o.orderStatus) && sameSymbol(o, symbol, type) && (side === "*" || String(o.side).toUpperCase() === side)
  );
  for (const o of targets) await client.cancelOrder(o.id);
  return targets.length;
}

const opposite = (side) => (side === "NB" ? "NS" : "NB");

export async function executeRequest(client, req) {
  const { symbol, type } = await client.resolveSymbol(req.symbol);

  if (req.action === "close") {
    const closed = await closeDeals(client, { symbol, type, side: req.side });
    return { action: "close", symbol, mode: client.demo ? "demo" : "real", closedDeals: closed };
  }

  let closedDeals = 0;
  let cancelledOrders = 0;
  try {
    if (req.closeOpposite) {
      const side = opposite(req.side);
      closedDeals = await closeDeals(client, { symbol, type, side });
      cancelledOrders = await cancelPending(client, { symbol, type, side });
    }
    return await placeNew(client, req, { symbol, type, closedDeals, cancelledOrders });
  } catch (e) {
    // Đã đóng vị thế ngược chiều mà bước sau lỗi: ghi lại để báo khách vào Entrade kiểm tra.
    if (closedDeals || cancelledOrders) e.partial = { closedDeals, cancelledOrders };
    throw e;
  }
}

/** Tóm tắt vị thế đang mở thành một dòng ngắn (dùng cho tin Telegram). */
export function summarizePositions(deals) {
  const open = (deals ?? []).filter((d) => isActive(d.status) && Number(d.openQuantity ?? 0) > 0);
  if (!open.length) return "không có vị thế mở";
  const parts = open.slice(0, 5).map((d) => `${String(d.side).toUpperCase() === "NB" ? "Mua" : "Bán"} ${d.openQuantity} ${d.symbol}${d.averageCostPrice ? ` giá vốn ${d.averageCostPrice}` : ""}`);
  return parts.join("; ") + (open.length > 5 ? ` (+${open.length - 5})` : "");
}

async function placeNew(client, req, { symbol, type, closedDeals, cancelledOrders }) {
  const loan = await client.loanFor([type, symbol]);
  const investorId = await client.investorId();
  const order = {
    orderType: req.orderType,
    symbol,
    side: req.side,
    price: req.price,
    quantity: req.volume,
    bankMarginPortfolioId: loan.id,
    investorId,
  };
  const placed = await client.placeOrder(order);
  return {
    action: "order",
    mode: client.demo ? "demo" : "real",
    symbol,
    side: req.side,
    orderType: req.orderType,
    price: req.price,
    volume: req.volume,
    loanId: loan.id,
    closedDeals,
    cancelledOrders,
    orderId: placed?.id ?? null,
  };
}
