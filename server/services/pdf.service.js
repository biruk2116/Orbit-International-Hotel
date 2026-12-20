const PDFDocument = require('pdfkit');

const NAVY = '#0B162C';
const GOLD = '#C8A253';
const SLATE = '#475569';
const LIGHT_BG = '#FAF8F5';
const BORDER = '#E2DDD3';

const formatCurrency = (val) => `$${Number(val || 0).toFixed(2)}`;
const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

const buildInvoicePDF = (invoice, reservation, guest, payments = []) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 45 });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Header Banner
      doc.rect(0, 0, doc.page.width, 105).fill(NAVY);
      doc.fillColor('#FFFFFF').fontSize(20).font('Helvetica-Bold').text('ORBIT INTERNATIONAL HOTEL', 45, 30);
      doc.fillColor(GOLD).fontSize(9).font('Helvetica').text('LUXURY HOSPITALITY & RESIDENCES  |  GLOBAL CONCIERGE FOLIO', 45, 56);
      doc.fillColor('#CBD5E1').fontSize(9).text('740 Boulevard of Stars, Meridian District  •  +1 (800) 555-0199  •  concierge@orbithotel.com', 45, 73);

      // Invoice badge right
      doc.fillColor('#FFFFFF').fontSize(15).font('Helvetica-Bold').text('GUEST FOLIO / INVOICE', 340, 32, { align: 'right', width: 210 });
      doc.fillColor(GOLD).fontSize(10).font('Helvetica').text(invoice.invoiceNumber, 340, 54, { align: 'right', width: 210 });
      doc.fillColor('#CBD5E1').fontSize(9).text(`Issued: ${formatDate(invoice.issuedAt)}`, 340, 72, { align: 'right', width: 210 });

      // Guest & Stay Metadata
      let y = 128;
      doc.rect(45, y, 245, 88).fillAndStroke(LIGHT_BG, BORDER);
      doc.rect(305, y, 245, 88).fillAndStroke(LIGHT_BG, BORDER);

      doc.fillColor(NAVY).fontSize(9).font('Helvetica-Bold').text('BILLED TO GUEST', 58, y + 12);
      doc.fillColor('#0F172A').fontSize(11).text(`${guest?.firstName || ''} ${guest?.lastName || ''}`.trim() || 'Valued Guest', 58, y + 28);
      doc.fillColor(SLATE).fontSize(9).font('Helvetica')
        .text(guest?.email || '', 58, y + 45)
        .text(guest?.phone || '', 58, y + 58)
        .text(`VIP Tier: ${(guest?.vipStatus || 'standard').toUpperCase()}`, 58, y + 71);

      doc.fillColor(NAVY).fontSize(9).font('Helvetica-Bold').text('STAY DETAILS', 318, y + 12);
      doc.fillColor(SLATE).fontSize(9).font('Helvetica')
        .text(`Booking Ref: ${reservation?.bookingRef || '—'}`, 318, y + 28)
        .text(`Room: ${reservation?.roomId?.roomNumber || '—'} (${reservation?.categoryId?.name || ''})`, 318, y + 42)
        .text(`Check-In: ${formatDate(reservation?.checkIn)}`, 318, y + 56)
        .text(`Check-Out: ${formatDate(reservation?.checkOut)} (${reservation?.nights || 1} nights)`, 318, y + 70);

      // Line items table
      y = 236;
      doc.rect(45, y, 505, 26).fill(NAVY);
      doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold')
        .text('TYPE', 55, y + 9, { width: 70 })
        .text('DESCRIPTION', 125, y + 9, { width: 220 })
        .text('QTY', 350, y + 9, { width: 45, align: 'right' })
        .text('UNIT', 405, y + 9, { width: 65, align: 'right' })
        .text('AMOUNT', 475, y + 9, { width: 65, align: 'right' });

      y += 28;
      doc.font('Helvetica').fontSize(9);
      (invoice.lineItems || []).forEach((item, idx) => {
        if (y > 680) {
          doc.addPage();
          y = 50;
        }
        if (idx % 2 === 1) {
          doc.rect(45, y, 505, 22).fill('#F8FAFC');
        }
        doc.fillColor(NAVY).text((item.type || '').toUpperCase(), 55, y + 6, { width: 70 });
        doc.fillColor('#1E293B').text(item.description || '', 125, y + 6, { width: 220, ellipsis: true });
        doc.fillColor(SLATE).text(String(item.quantity || 1), 350, y + 6, { width: 45, align: 'right' });
        doc.text(formatCurrency(item.unitPrice), 405, y + 6, { width: 65, align: 'right' });
        doc.fillColor('#0F172A').font('Helvetica-Bold').text(formatCurrency(item.amount), 475, y + 6, { width: 65, align: 'right' });
        doc.font('Helvetica');
        y += 22;
      });

      // Totals Summary
      y += 16;
      const summaryX = 335;
      doc.rect(summaryX, y, 215, 130).fillAndStroke(LIGHT_BG, BORDER);
      const drawSummaryRow = (label, value, rowY, bold = false, color = '#0F172A') => {
        doc.fillColor(bold ? NAVY : SLATE).font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9.5)
          .text(label, summaryX + 12, rowY, { width: 110 });
        doc.fillColor(color).font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9.5)
          .text(value, summaryX + 125, rowY, { width: 78, align: 'right' });
      };

      drawSummaryRow('Subtotal', formatCurrency(invoice.subtotal), y + 12);
      drawSummaryRow('Discount', `-${formatCurrency(invoice.discountAmount)}`, y + 30);
      drawSummaryRow(`Tax (${Math.round((invoice.taxRate || 0.12) * 100)}%)`, formatCurrency(invoice.taxAmount), y + 48);
      drawSummaryRow('Total Amount', formatCurrency(invoice.totalAmount), y + 68, true, NAVY);
      drawSummaryRow('Amount Paid', formatCurrency(invoice.paidAmount), y + 88, false, '#15803D');
      drawSummaryRow('Balance Due', formatCurrency(invoice.balanceDue), y + 108, true, invoice.balanceDue > 0 ? '#B91C1C' : '#15803D');

      // Payment History on left
      if (payments.length > 0) {
        doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9.5).text('RECORDED PAYMENTS', 45, y + 4);
        let py = y + 22;
        doc.font('Helvetica').fontSize(8.5).fillColor(SLATE);
        payments.slice(0, 5).forEach((p) => {
          doc.text(`${formatDate(p.paidAt)}  •  ${p.method.toUpperCase()}  •  ${p.receiptNumber}  •  ${formatCurrency(p.amount)}`, 45, py, { width: 270 });
          py += 15;
        });
      }

      // Footer
      doc.fillColor(SLATE).fontSize(8.5).font('Helvetica')
        .text('Thank you for choosing Orbit International Hotel. We look forward to welcoming you again.', 45, 765, { align: 'center', width: 505 });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

const buildReportPDF = ({ title, subtitle, columns = [], rows = [], summary = [] }) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 40 });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc.rect(0, 0, doc.page.width, 80).fill(NAVY);
      doc.fillColor('#FFFFFF').fontSize(17).font('Helvetica-Bold').text('ORBIT INTERNATIONAL HOTEL — ANALYTICS REPORT', 40, 22);
      doc.fillColor(GOLD).fontSize(10).font('Helvetica').text(`${title}  |  ${subtitle}`, 40, 48);
      doc.fillColor('#CBD5E1').fontSize(8.5).text(`Generated: ${new Date().toLocaleString()}`, 550, 28, { align: 'right', width: 250 });

      let y = 100;
      if (summary.length > 0) {
        const boxWidth = Math.min(180, Math.floor((doc.page.width - 80 - (summary.length - 1) * 10) / summary.length));
        summary.forEach((s, i) => {
          const x = 40 + i * (boxWidth + 10);
          doc.rect(x, y, boxWidth, 48).fillAndStroke(LIGHT_BG, BORDER);
          doc.fillColor(SLATE).fontSize(8).font('Helvetica-Bold').text(String(s.label).toUpperCase(), x + 10, y + 10, { width: boxWidth - 20 });
          doc.fillColor(NAVY).fontSize(13).font('Helvetica-Bold').text(String(s.value), x + 10, y + 25, { width: boxWidth - 20 });
        });
        y += 66;
      }

      const tableWidth = doc.page.width - 80;
      const colWidth = Math.floor(tableWidth / Math.max(1, columns.length));

      doc.rect(40, y, tableWidth, 24).fill(NAVY);
      doc.fillColor('#FFFFFF').fontSize(8.5).font('Helvetica-Bold');
      columns.forEach((col, i) => {
        doc.text(col.label, 46 + i * colWidth, y + 8, { width: colWidth - 10, ellipsis: true });
      });
      y += 26;

      doc.font('Helvetica').fontSize(8.5);
      rows.forEach((row, rIdx) => {
        if (y > doc.page.height - 55) {
          doc.addPage();
          y = 40;
        }
        if (rIdx % 2 === 1) {
          doc.rect(40, y, tableWidth, 20).fill('#F8FAFC');
        }
        doc.fillColor('#1E293B');
        columns.forEach((col, i) => {
          const val = row[col.key] !== undefined && row[col.key] !== null ? String(row[col.key]) : '—';
          doc.text(val, 46 + i * colWidth, y + 6, { width: colWidth - 10, ellipsis: true });
        });
        y += 20;
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = { buildInvoicePDF, buildReportPDF };
