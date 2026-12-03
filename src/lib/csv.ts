type Cell = string | number | null;

/** Builds CSV text that opens cleanly in Excel and Google Sheets. */
export function toCsv(header: readonly string[], rows: readonly (readonly Cell[])[]): string {
  const escape = (cell: Cell) => {
    let text = cell === null ? "" : String(cell);
    // Stops a spreadsheet from running typed text as a formula.
    if (typeof cell === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [header, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
