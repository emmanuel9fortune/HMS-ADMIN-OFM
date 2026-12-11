
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const downloadInventoryPDF = (drugs = []) => {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const formatMoney = (amount) =>
    `N${Number(amount || 0).toLocaleString("en-NG")}`;

  const formatDate = (timestamp) => {
    if (!timestamp) return "N/A";

    const date = new Date(Number(timestamp) * 1000);

    return Number.isNaN(date.getTime())
      ? "N/A"
      : date.toLocaleDateString("en-GB");
  };

  // Stock calculations
  const totalRecords = drugs.length;

  const totalInitialStock = drugs.reduce(
    (sum, item) => sum + Number(item.originalQuantity || 0), 0
  );

  const totalRemainingStock = drugs.reduce(
    (sum, item) => sum + Number(item.quantity || 0), 0
  );

  const totalSold = drugs.reduce(
    (sum, item) =>
      sum + (
        Number(item.originalQuantity || 0) -
        Number(item.quantity || 0)
      ), 0
  );

  // Financial calculations
  const totalPurchaseValue = drugs.reduce(
    (sum, item) =>
      sum + Number(item.originalPrice || 0) *
      Number(item.originalQuantity || 0), 0
  );

  const remainingStockValue = drugs.reduce(
    (sum, item) =>
      sum + Number(item.originalPrice || 0) *
      Number(item.quantity || 0), 0
  );

  const totalSalesValue = drugs.reduce(
    (sum, item) =>
      sum + (
        Number(item.sellingPrice || 0) *
        (
          Number(item.originalQuantity || 0) -
          Number(item.quantity || 0)
        )
      ), 0
  );

  const estimatedProfit = drugs.reduce(
    (sum, item) =>
      sum + (
        (Number(item.sellingPrice || 0) -
        Number(item.originalPrice || 0)) *
        (
          Number(item.originalQuantity || 0) -
          Number(item.quantity || 0)
        )
      ), 0
  );

  // Expiry calculations
  const now = Date.now();

  const expired = drugs.filter(
    (item) =>
      item.expireDate &&
      Number(item.expireDate) * 1000 < now
  ).length;

  const expiringSoon = drugs.filter((item) => {
    const expiry = Number(item.expireDate) * 1000;
    const daysLeft = (expiry - now) / (1000 * 60 * 60 * 24);

    return expiry > now && daysLeft <= 90;
  }).length;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(20, 38, 74);

  doc.text("PHARMACY INVENTORY REPORT", 14, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);

  doc.text(`Generated: ${new Date().toLocaleDateString("en-GB")}`, 14, 25);
  doc.text(`Total Records: ${totalRecords}`, 14, 31);

  // Summary
  const summary = [
    ["TOTAL RECORDS", totalRecords],
    ["INITIAL STOCK", totalInitialStock],
    ["REMAINING STOCK", totalRemainingStock],
    ["TOTAL SOLD", totalSold],
    ["EXPIRED", expired],
  ];

  const cardWidth = 51;
  const gap = 4;

  summary.forEach(([label, value], index) => {
    const x = 14 + index * (cardWidth + gap);

    doc.setFillColor(245, 247, 250);
    doc.setDrawColor(220, 225, 232);

    doc.roundedRect(x, 36, cardWidth, 19, 2, 2, "FD");

    doc.setFontSize(7);
    doc.setTextColor(100, 100, 100);
    doc.text(label, x + 3, 43);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(20, 38, 74);
    doc.text(String(value), x + 3, 51);
  });

  // Financial summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(20, 38, 74);
  doc.text("FINANCIAL SUMMARY", 14, 66);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);

  doc.text(`Purchase Value: ${formatMoney(totalPurchaseValue)}`, 14, 74);
  doc.text(`Remaining Stock Value: ${formatMoney(remainingStockValue)}`, 85, 74);
  doc.text(`Sales Value: ${formatMoney(totalSalesValue)}`, 175, 74);
  doc.text(`Estimated Profit: ${formatMoney(estimatedProfit)}`, 14, 82);
  doc.text(`Expiring Within 90 Days: ${expiringSoon}`, 85, 82);

  // Inventory table
  autoTable(doc, {
    startY: 90,

    head: [[
      "S/N",
      "Drug Name",
      "Type",
      "Batch",
      "Initial Qty",
      "Remaining",
      "Sold",
      "Buy Price",
      "Sell Price",
      "Stock Value",
      "Profit",
      "Date Added",
      "Expiry Date",
      "Status",
    ]],

    body: drugs.map((item, index) => {
      const initial = Number(item.originalQuantity || 0);
      const remaining = Number(item.quantity || 0);
      const sold = initial - remaining;

      const profit =
        (Number(item.sellingPrice || 0) -
        Number(item.originalPrice || 0)) * sold;

      const expiry = Number(item.expireDate) * 1000;

      let status = "AVAILABLE";

      if (remaining <= 0) {
        status = "OUT OF STOCK";
      }

      if (expiry && expiry < now) {
        status = "EXPIRED";
      }

      return [
        index + 1,
        item.name || "N/A",
        item.type || "N/A",
        item.batch || "N/A",
        initial,
        remaining,
        sold,
        formatMoney(item.originalPrice),
        formatMoney(item.sellingPrice),
        formatMoney(
          Number(item.originalPrice || 0) * remaining
        ),
        formatMoney(profit),
        formatDate(item.date),
        formatDate(item.expireDate),
        status,
      ];
    }),

    theme: "grid",

    headStyles: {
      fillColor: [20, 38, 74],
      textColor: 255,
      fontSize: 7,
      halign: "center",
    },

    styles: {
      fontSize: 6.5,
      cellPadding: 2,
      overflow: "linebreak",
      valign: "middle",
    },

    alternateRowStyles: {
      fillColor: [247, 249, 252],
    },

    didParseCell: (data) => {
      if (
        data.section === "body" &&
        data.column.index === 13
      ) {
        const status = data.cell.raw;

        if (status === "EXPIRED") {
          data.cell.styles.textColor = [200, 40, 40];
        } else if (status === "OUT OF STOCK") {
          data.cell.styles.textColor = [200, 120, 20];
        } else {
          data.cell.styles.textColor = [30, 130, 75];
        }
      }
    },

    margin: {
      left: 10,
      right: 10,
      bottom: 18,
    },

    didDrawPage: (data) => {
      const pageHeight = doc.internal.pageSize.height;
      const pageWidth = doc.internal.pageSize.width;

      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);

      doc.text(
        "Pharmacy Inventory Report",
        10,
        pageHeight - 8
      );

      doc.text(
        `Page ${data.pageNumber}`,
        pageWidth - 10,
        pageHeight - 8,
        { align: "right" }
      );
    },
  });

  doc.save("Pharmacy-Inventory-Report.pdf");
};
    