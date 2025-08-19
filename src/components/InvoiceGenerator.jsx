import React, { useState } from 'react';
import jsPDF from 'jspdf';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { Download, Settings } from 'lucide-react';

const InvoiceGenerator = ({ csvData, invoiceOffset = 0, startRow = 0, onProcessingStart, onProcessingComplete, onProcessingUpdate }) => {
  const [settings, setSettings] = useState({
    companyName: 'M/S SEENU ENTERPRISES',
    companyAddress: 'SURAIMANPUR, GANGAPUR, SURAIMANPUR, SUREMANPUR, BALLIA, U.P',
    companyPhone: '8107538855',
    companyEmail: 'harendraji5577@gmail.com',
    gstin: '09AKTPH8329J1ZF',
    stateCode: '09',
    productName: 'Rice in Husk(paddy)'
  });
  
  const [showSettings, setShowSettings] = useState(false);

  const cleanNameField = (nameField) => {
    if (!nameField) return '';
    
    const parts = nameField.split('/');
    let cleaned = parts[parts.length - 1];
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    
    return cleaned;
  };

  const parseCsvDateForPdf = (dateString) => {
    if (!dateString) return new Date().toLocaleDateString('en-GB');
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        const parts = dateString.split(/[\/-]/);
        if (parts.length === 3) {
          const [day, month, year] = parts;
          const parsedDate = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`);
          return parsedDate.toLocaleDateString('en-GB');
        }
        return new Date().toLocaleDateString('en-GB');
      }
      return date.toLocaleDateString('en-GB');
    } catch (error) {
      console.warn('Date parsing error:', error);
      return new Date().toLocaleDateString('en-GB');
    }
  };

  const generateSingleInvoice = (rowData, settings, invoiceIndex = 0) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;

    // Add border around the whole PDF
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1);
    doc.rect(5, 5, pageWidth - 10, pageHeight - 10);

    // Header Section
    doc.setFontSize(14);
    doc.setFont('helvetica', 'normal');
    doc.text('BILL OF SUPPLY', pageWidth / 2, 20, { align: 'center' });

    let yPos = 35;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(settings.companyName, pageWidth / 2, yPos, { align: 'center' });
    
    yPos += 8;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(settings.companyAddress, pageWidth / 2, yPos, { align: 'center' });
    yPos += 6;
    doc.text(`Contact No: ${settings.companyPhone} | GSTIN/UIN: ${settings.gstin}`, pageWidth / 2, yPos, { align: 'center' });
    yPos += 6;
    doc.text(`State Name: U.P | Code: ${settings.stateCode} | E-Mail: ${settings.companyEmail}`, pageWidth / 2, yPos, { align: 'center' });

    // Add HR line between header and invoice details
    yPos += 10;
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.5);
    doc.line(15, yPos, pageWidth - 15, yPos);

    // Invoice Details Section with Dynamic Delivery Note
    yPos += 15;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    
    const invoiceNumber = invoiceIndex + 1 + invoiceOffset;
    
    doc.text(`Invoice No: INV-${invoiceNumber}`, 20, yPos);
    doc.text(`Delivery Note: DELV-24/25--${invoiceNumber}`, 120, yPos);
    
    yPos += 8;
    const invoiceDate = parseCsvDateForPdf(rowData.date);
    doc.text(`Invoice Date: ${invoiceDate}`, 20, yPos);
    doc.text('Mode/Terms of Payment: Cash', 120, yPos);

    const firstName = cleanNameField(rowData.first_name);
    const middleName = cleanNameField(rowData.middle_name);
    const lastName = cleanNameField(rowData.last_name);

    const customerName = [firstName, middleName, lastName]
      .filter(name => name.length > 0)
      .join('') || 'Vimla Devi Enterprises';

    yPos += 20;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Buyer (Bill to)', 20, yPos);
    
    yPos += 8;
    doc.setFont('helvetica', 'normal');
    doc.text(customerName, 20, yPos);

    // Table with borders ONLY (no background colors)
    yPos += 20;
    const tableStartY = yPos;
    const tableWidth = pageWidth - 30;
    const rowHeight = 8;
    
    const colWidths = [12, 55, 18, 16, 16, 16, 12, 20];
    const headers = ['SI No.', 'Description of Goods', 'HSN/SAC', 'GST Rate', 'Quantity', 'Rate', 'Per', 'Amount'];
    
    // Draw header row with borders ONLY (no background fill)
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.5);
    
    let xPos = 15;
    headers.forEach((header, index) => {
      doc.rect(xPos, tableStartY, colWidths[index], rowHeight);
      doc.text(header, xPos + 2, tableStartY + 5);
      xPos += colWidths[index];
    });

    // Prepare table data
    const totalAmount = parseFloat(rowData.total || 0);
    const quantity = Math.floor(totalAmount / 25);
    
    const tableRows = [
      ['1', 'Rice in Husk(paddy)', '100610', '0%', quantity.toString(), '25', 'KG\'s', `Rs${totalAmount.toFixed(2)}`],
      ['2', '-', '-', '-', '-', '-', '-', '-'],
      ['3', '-', '-', '-', '-', '-', '-', '-']
    ];

    // Draw data rows with borders ONLY (no background fills)
    yPos = tableStartY + rowHeight;
    doc.setFont('helvetica', 'normal');
    
    tableRows.forEach((rowData1, rowIndex) => {
      xPos = 15;
      rowData1.forEach((data, cellIndex) => {
        doc.rect(xPos, yPos, colWidths[cellIndex], rowHeight);
        doc.text(data, xPos + 2, yPos + 5);
        xPos += colWidths[cellIndex];
      });

      yPos += rowHeight;
    });

    // Draw total row with borders ONLY (no background fill)
    doc.setFont('helvetica', 'bold');
    
    xPos = 15;
    const totalRow = ['Total', '', '', '', quantity.toString(), '', '', `Rs${totalAmount.toFixed(2)}`];
    totalRow.forEach((data, cellIndex) => {
      doc.rect(xPos, yPos, colWidths[cellIndex], rowHeight);
      if (cellIndex === 0 || cellIndex === 4 || cellIndex === 7) {
        doc.text(data, xPos + 2, yPos + 5);
      }
      xPos += colWidths[cellIndex];
    });

    doc.setFont('helvetica', 'normal');
    yPos += rowHeight + 15;

    // Bank Details Section (LEFT SIDE) and Signature Section (RIGHT SIDE) - PARALLEL
    const sectionStartY = yPos;
    
    // Bank Details Section - LEFT SIDE
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Company Bank Details', 20, sectionStartY);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('for Seenu Enterprises', 20, sectionStartY + 8);
    doc.text('A/C Holder\'s Name: ________________', 20, sectionStartY + 14);
    doc.text('Bank Name: ________________', 20, sectionStartY + 20);
    doc.text('A/C No: ________________', 20, sectionStartY + 26);
    doc.text('IFS Code: ________________', 20, sectionStartY + 32);

    // Signature Section - RIGHT SIDE (parallel to bank details)
    const signatureX = pageWidth - 80;
    const signatureY = sectionStartY;
    const signatureHeight = 45;
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    
    // Draw signature rectangle
    doc.rect(signatureX, signatureY, 60, signatureHeight);
    
    // "For Seenu Enterprises" at top of signature box
    doc.text('For Seenu Enterprises', signatureX + 5, signatureY + 10);
    
    // "Authorised Signatory" at bottom of signature box
    doc.setFont('helvetica', 'bold');
    doc.text('Authorised Signatory', signatureX + 5, signatureY + signatureHeight - 5);

    // Declaration below both sections (full width)
    const declarationY = Math.max(sectionStartY + 40, signatureY + signatureHeight + 10);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    
    const declarationText = 'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.';
    const lines = doc.splitTextToSize(declarationText, pageWidth - 40);
    
    lines.forEach((line, index) => {
      doc.text(line, 20, declarationY + (index * 5));
    });

    return doc;
  };

  const handleGenerateAll = async () => {
    if (csvData.length === 0) return;

    onProcessingStart();
    const zip = new JSZip();
    
    for (let i = 0; i < csvData.length; i++) {
      const row = csvData[i];
      const doc = generateSingleInvoice(row, settings, i);
      const fileName = `Bill_INV-${i + 1 + invoiceOffset}.pdf`;
      const pdfOutput = doc.output('blob');
      
      zip.file(fileName, pdfOutput);
      onProcessingUpdate(i + 1);
      
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    try {
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, 'Bills.zip');
      onProcessingComplete();
    } catch (error) {
      console.error('Error generating ZIP:', error);
      onProcessingComplete();
    }
  };

  const handleGenerateSingle = () => {
    if (csvData.length === 0) return;
    
    const doc = generateSingleInvoice(csvData[0], settings, 0);
    doc.save(`Bill_INV-${1 + invoiceOffset}.pdf`);
  };

  return (
    <div className="invoice-generator">
      <div className="generator-controls">
        <button 
          className="settings-btn"
          onClick={() => setShowSettings(!showSettings)}
        >
          <Settings size={16} />
          Settings
        </button>
      </div>

      {showSettings && (
        <div className="settings-panel">
          <h4>Bill Settings</h4>
          <div className="settings-grid">
            <div>
              <label>Company Name:</label>
              <input
                type="text"
                value={settings.companyName}
                onChange={(e) => setSettings({...settings, companyName: e.target.value})}
              />
            </div>
            <div>
              <label>Company Address:</label>
              <input
                type="text"
                value={settings.companyAddress}
                onChange={(e) => setSettings({...settings, companyAddress: e.target.value})}
              />
            </div>
            <div>
              <label>Phone:</label>
              <input
                type="text"
                value={settings.companyPhone}
                onChange={(e) => setSettings({...settings, companyPhone: e.target.value})}
              />
            </div>
            <div>
              <label>Email:</label>
              <input
                type="email"
                value={settings.companyEmail}
                onChange={(e) => setSettings({...settings, companyEmail: e.target.value})}
              />
            </div>
            <div>
              <label>GSTIN:</label>
              <input
                type="text"
                value={settings.gstin}
                onChange={(e) => setSettings({...settings, gstin: e.target.value})}
              />
            </div>
            <div>
              <label>Product Name:</label>
              <input
                type="text"
                value={settings.productName}
                onChange={(e) => setSettings({...settings, productName: e.target.value})}
              />
            </div>
          </div>
        </div>
      )}

      <div className="generation-buttons">
        <button 
          className="generate-btn sample-btn"
          onClick={handleGenerateSingle}
          disabled={csvData.length === 0}
        >
          <Download size={16} />
          Generate Sample PDF
        </button>
        
        <button 
          className="generate-btn primary-btn"
          onClick={handleGenerateAll}
          disabled={csvData.length === 0}
        >
          <Download size={16} />
          Generate All ({csvData.length}) Bills
        </button>
      </div>
    </div>
  );
};

export default InvoiceGenerator;
