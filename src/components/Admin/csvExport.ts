export const downloadCSV = (
  filename: string,
  header: string[],
  rows: (string | number)[][],
) => {
  const escape = (value: string | number) => {
    const raw = String(value);
    const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return /[",\r\n]/.test(neutralized) ?
        `"${neutralized.replace(/"/g, '""')}"`
      : neutralized;
  };
  const csv = [header, ...rows]
    .map((row) => row.map(escape).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};
