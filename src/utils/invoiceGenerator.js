export function generateOrderInvoice(order) {
  if (!order) return false;
  const { jsPDF } = window.jspdf || {};
  if (!jsPDF) return false;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  let y = margin;

  const businessName = process.env.REACT_APP_BUSINESS_NAME || "CERAMICRY";
  const businessAddress = process.env.REACT_APP_BUSINESS_ADDRESS || "";
  const businessGstin = process.env.REACT_APP_BUSINESS_GSTIN || "";
  const businessCin = process.env.REACT_APP_BUSINESS_CIN || "";
  const supportEmail = process.env.REACT_APP_SUPPORT_EMAIL || "support@ceramicry.in";
  const supportPhone = process.env.REACT_APP_SUPPORT_PHONE || "";

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text(businessName.toUpperCase(), margin, y);

  try {
    const img = new Image();
    img.src = "/logo.png";
    doc.addImage(img, "PNG", pageWidth - 130, y - 20, 80, 80);
  } catch {}
  y += 28;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  if (businessAddress) {
    doc.text(businessAddress, margin, y);
    y += 12;
  }
  if (businessGstin || businessCin) {
    const taxLine = [
      businessGstin ? `GSTIN: ${businessGstin}` : null,
      businessCin ? `CIN: ${businessCin}` : null,
    ]
      .filter(Boolean)
      .join(" | ");
    doc.text(taxLine, margin, y);
    y += 16;
  } else {
    y += 8;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("TAX INVOICE", margin, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(`Order No: ${order.order_number || ""}`, margin, y);
  doc.text(
    `Date: ${new Date(order.created_at).toLocaleDateString("en-IN")}`,
    pageWidth - 180,
    y
  );
  y += 20;

  doc.setFont("helvetica", "bold");
  doc.text("Billing Address:", margin, y);
  doc.text("Shipping Address:", pageWidth / 2, y);
  y += 16;

  doc.setFont("helvetica", "normal");
  const bill = order.billing_address || {};
  const ship = order.shipping_address || {};

  const drawAddress = (x, addr) => {
    const lines = [
      addr.name,
      addr.phone,
      addr.address_line1,
      addr.address_line2,
      `${addr.city || ""}, ${addr.state || ""} - ${addr.pincode || ""}`,
      addr.country,
    ].filter(Boolean);
    let yy = y;
    lines.forEach((line) => {
      doc.text(String(line), x, yy);
      yy += 12;
    });
    return yy;
  };

  const yBill = drawAddress(margin, bill);
  const yShip = drawAddress(pageWidth / 2, ship);
  y = Math.max(yBill, yShip) + 25;

  const tableTop = y;
  const colX = {
    sno: margin + 5,
    item: margin + 50,
    qty: pageWidth - 240,
    price: pageWidth - 160,
    total: pageWidth - 80,
  };

  doc.setFillColor(240, 240, 240);
  doc.rect(margin, y - 10, pageWidth - 2 * margin, 24, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("S.No", colX.sno, y + 6);
  doc.text("Item Description", colX.item, y + 6);
  doc.text("Qty", colX.qty, y + 6);
  doc.text("Price", colX.price, y + 6);
  doc.text("Total", colX.total, y + 6);

  y += 24;
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  let index = 1;

  (order.order_items || []).forEach((it, rowIndex) => {
    if (y > pageHeight - 100) {
      doc.addPage();
      y = margin + 20;
      doc.setFillColor(240, 240, 240);
      doc.rect(margin, y - 10, pageWidth - 2 * margin, 24, "F");
      doc.setFont("helvetica", "bold");
      doc.text("S.No", colX.sno, y + 5);
      doc.text("Item Description", colX.item, y + 5);
      doc.text("Qty", colX.qty, y + 5);
      doc.text("Price", colX.price, y + 5);
      doc.text("Total", colX.total, y + 5);
      y += 30;
      doc.setFont("helvetica", "normal");
    }

    if (rowIndex % 2 === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(margin, y - 8, pageWidth - 2 * margin, 22, "F");
    }

    const name = it.product_name_with_variant || it.product_name || "Item";
    const lines = doc.splitTextToSize(name, colX.qty - colX.item - 10);
    doc.text(String(index++), colX.sno, y + 4);
    doc.text(lines, colX.item, y + 4);
    doc.text(String(it.quantity || 0), colX.qty, y + 4);
    doc.text(String(it.unit_price || 0), colX.price, y + 4, { align: "right" });
    doc.text(String(it.total_price || 0), colX.total, y + 4, { align: "right" });

    y += Math.max(lines.length * 12, 18);
  });

  doc.setLineWidth(0.5);
  doc.line(margin, tableTop - 10, pageWidth - margin, tableTop - 10);
  doc.line(margin, y, pageWidth - margin, y);
  doc.line(margin, tableTop - 10, margin, y);
  doc.line(pageWidth - margin, tableTop - 10, pageWidth - margin, y);
  y += 25;

  const summaryX = pageWidth - 220;
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");

  [
    ["Subtotal", order.subtotal],
    ["Tax", order.tax_amount],
    ["Shipping", order.shipping_amount],
    ["Discount", -Math.abs(order.discount_amount || 0)],
  ].forEach(([label, val]) => {
    doc.text(label, summaryX, y);
    doc.text(String(val ?? 0), pageWidth - margin, y, { align: "right" });
    y += 16;
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Grand Total", summaryX, y);
  doc.text(String(order.total_amount ?? 0), pageWidth - margin, y, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.line(margin, pageHeight - 80, pageWidth - margin, pageHeight - 80);
  doc.text("Thank you for shopping with Ceramicry!", margin, pageHeight - 60);
  const contactLine = [supportEmail, supportPhone].filter(Boolean).join(" | ");
  if (contactLine) {
    doc.text(`For returns or queries, contact: ${contactLine}`, margin, pageHeight - 45);
  }
  doc.text("This is a computer-generated invoice and does not require a physical signature.", margin, pageHeight - 30);

  doc.save(`invoice-${order.order_number || "order"}.pdf`);
  return true;
}
