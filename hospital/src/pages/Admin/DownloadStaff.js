import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";


  const cip = window.location.hostname

export const downloadStaffPDF = async (staff) => {
  const doc = new jsPDF();

  // Convert image URL to Base64
  const getBase64Image = async (url) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();

      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error("Image loading failed:", error);
      return null;
    }
  };

  // Load staff images
  const staffWithImages = await Promise.all(
    staff.map(async (item) => ({
      ...item,
      imageBase64: `http://${cip||'localhost'}:7700/uploads/staffs/${item.photo}`
        ? await getBase64Image(`http://${cip||'localhost'}:7700/uploads/staffs/${item.photo}`)
        : null,
    }))
  );

  // Heading
  doc.setFontSize(18);
  doc.text("HOSPITAL STAFF RECORD", 14, 20);

  doc.setFontSize(10);
  doc.text(`Total Staff: ${staff.length}`, 14, 28);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 34);

  // Table
  autoTable(doc, {
    startY: 42,
    head: [
      ["S/N", "Photo", "Staff Name", "Position"]
    ],
    body: staffWithImages.map((item, index) => [
      index + 1,
      "",
      item.name || "N/A",
      item.title || "N/A",
    ]),
    theme: "grid",

    headStyles: {
      fillColor: [20, 38, 74],
      textColor: 255,
    },

    styles: {
      fontSize: 8,
      cellPadding: 3,
      minCellHeight: 20,
    },

    columnStyles: {
      0: { cellWidth: 15 },
      1: { cellWidth: 25 },
    },

    didDrawCell: (data) => {
      if (
        data.section === "body" &&
        data.column.index === 1
      ) {
        const staffMember = staffWithImages[data.row.index];

        if (staffMember?.imageBase64) {
          doc.addImage(
            staffMember.imageBase64,
            "JPEG",
            data.cell.x + 2,
            data.cell.y + 2,
            16,
            16
          );
        }
      }
    },
  });

  doc.save("Hospital-Staff-Records.pdf");
};