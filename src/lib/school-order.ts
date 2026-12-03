export type SchoolOrderLine = {
  key: string;
  name: string;
  detail: string;
  unitPrice: number | null;
  quantity: number;
};

export function formatKsh(amount: number) {
  return `KSh ${amount.toLocaleString("en-KE")}`;
}

export function getSchoolOrderSummary(lines: readonly SchoolOrderLine[]) {
  let total = 0;
  let itemCount = 0;
  let unpricedCount = 0;
  for (const line of lines) {
    itemCount += line.quantity;
    if (line.unitPrice === null) unpricedCount += 1;
    else total += line.unitPrice * line.quantity;
  }
  return { total, itemCount, unpricedCount };
}

/** The WhatsApp message a customer sends when they tap "Proceed to pay". */
export function buildSchoolOrderMessage(intro: string, lines: readonly SchoolOrderLine[]) {
  const { total, unpricedCount } = getSchoolOrderSummary(lines);
  const rows = lines.map((line, index) => {
    const label = line.detail ? `${line.name} (${line.detail})` : line.name;
    const price = line.unitPrice === null ? "" : ` – ${formatKsh(line.unitPrice * line.quantity)}`;
    return `${index + 1}. ${label} x ${line.quantity}${price}`;
  });
  const closing =
    unpricedCount === 0
      ? `Total: ${formatKsh(total)}`
      : total > 0
        ? `Total so far: ${formatKsh(total)}. Please confirm the prices for the other items.`
        : "Please confirm the prices and my total.";
  return [intro, "", ...rows, "", closing, "How can I pay?"].join("\n");
}
