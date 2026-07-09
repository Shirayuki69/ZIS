import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

// Format Rupiah
export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value);
}

// Format Indonesian Date
export function formatDateID(dateString: string | undefined): string {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
  } catch (e) {
    return dateString;
  }
}

// Export to PDF with custom clean layout
export function exportToPDF(title: string, headers: string[], rows: any[][], fileName: string) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });
  
  // Page Width and margins
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - (margin * 2);

  // Document Title
  doc.setFillColor(30, 41, 59); // Slate-800 Primary Color
  doc.rect(0, 0, pageWidth, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(title, margin, 18);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225); // Slate-300
  doc.text(`Sistem Manajemen Zakat, Infaq, dan Shodaqoh (ZIS) | Laporan Resmi`, margin, 26);
  doc.text(`Dicetak pada: ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'short' }).format(new Date())}`, margin, 32);
  
  let y = 48;
  const colWidths = headers.map((_, i) => contentWidth / headers.length);
  
  // Draw Headers
  doc.setFillColor(71, 85, 105); // Slate-600
  doc.rect(margin, y, contentWidth, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  
  let currentX = margin;
  headers.forEach((header, idx) => {
    // Centering text slightly in cells
    doc.text(header, currentX + 2, y + 6.5);
    currentX += colWidths[idx];
  });
  
  y += 10;
  doc.setTextColor(51, 65, 85); // Slate-700
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  
  rows.forEach((row, rowIdx) => {
    // Row separation line
    doc.setDrawColor(226, 232, 240); // Slate-200
    doc.setLineWidth(0.1);
    doc.line(margin, y + 8, margin + contentWidth, y + 8);

    // Alternate backgrounds
    if (rowIdx % 2 === 1) {
      doc.setFillColor(248, 250, 252); // Slate-50
      doc.rect(margin, y, contentWidth, 8, 'F');
    }
    
    currentX = margin;
    row.forEach((cell, cellIdx) => {
      const val = cell !== undefined && cell !== null ? String(cell) : '';
      // Truncate cell text if too long
      const maxLen = Math.floor(colWidths[cellIdx] * 0.4);
      const textToDraw = val.length > maxLen ? val.slice(0, maxLen - 2) + '..' : val;
      doc.text(textToDraw, currentX + 2, y + 5.5);
      currentX += colWidths[cellIdx];
    });
    
    y += 8;
    
    // Check page overflow
    if (y > pageHeight - 20) {
      doc.addPage();
      
      // Draw background header on next page
      doc.setFillColor(30, 41, 59);
      doc.rect(0, 0, pageWidth, 15, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(`${title} - Bersambung`, margin, 10);
      
      y = 22;
      
      // Draw Table Headers again
      doc.setFillColor(71, 85, 105);
      doc.rect(margin, y, contentWidth, 8, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      
      currentX = margin;
      headers.forEach((header, idx) => {
        doc.text(header, currentX + 2, y + 5.5);
        currentX += colWidths[idx];
      });
      
      y += 8;
      doc.setTextColor(51, 65, 85);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
    }
  });

  // Footer page number
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184); // Slate-400
    doc.text(`Halaman ${i} dari ${pageCount}`, pageWidth - margin - 20, pageHeight - 8);
    doc.text(`Sistem Manajemen ZIS Pengurus Masjid | Hak Cipta Dilindungi`, margin, pageHeight - 8);
  }
  
  doc.save(`${fileName}_${new Date().toISOString().slice(0,10)}.pdf`);
}

// Export to Excel
export function exportToExcel(data: any[], fileName: string) {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Laporan ZIS');
  
  // Generate buffer and trigger download
  XLSX.writeFile(workbook, `${fileName}_${new Date().toISOString().slice(0,10)}.xlsx`);
}
