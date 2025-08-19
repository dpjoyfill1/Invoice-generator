import React from 'react';

const InvoicePreview = ({ rowData, csvData, onRowSelect, invoiceOffset = 0, startRow = 0 }) => {
  if (!rowData) return null;

  const totalAmount = parseFloat(rowData.total || 0);
  const pricePerKg = 25;
  const quantity = totalAmount / pricePerKg;

  const cleanNameField = (nameField) => {
    if (!nameField) return '';
    
    // Split by '/' and take the LAST part (after last slash)
    const parts = nameField.split('/');
    let cleaned = parts[parts.length - 1];
    
    // Remove extra spaces and normalize
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    
    return cleaned;
  };

  const parseCsvDate = (dateString) => {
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

  const firstName = cleanNameField(rowData.first_name);
  const middleName = cleanNameField(rowData.middle_name);
  const lastName = cleanNameField(rowData.last_name);

  const customerName = [firstName, middleName, lastName]
    .filter(name => name.length > 0)
    .join('') || 'Vimla Devi Enterprises';

  const invoiceNumber = csvData.findIndex(row => row === rowData) + 1 + invoiceOffset;
  const invoiceData = {
    invoiceNumber: `INV-${invoiceNumber}`,
    date: parseCsvDate(rowData.date),
    product: 'Rice in Husk(paddy)',
    price: pricePerKg.toFixed(2),
    quantity: `${quantity.toFixed(2)}kg`,
    total: totalAmount.toFixed(2),
    transactionNo: rowData.transaction_no || 'N/A',
    deliveryNote: `DELV-24/25--${invoiceNumber}`
  };

  return (
    <div className="invoice-preview">
      <div className="preview-selector">
        <label>Preview Row:</label>
        <select 
          value={csvData.findIndex(row => row === rowData)}
          onChange={(e) => onRowSelect(csvData[parseInt(e.target.value)])}
        >
          {csvData.map((row, index) => (
            <option key={index} value={index}>
              Row {index + 1 + startRow} - Transaction: {row.transaction_no || 'N/A'}
            </option>
          ))}
        </select>
        <span className="row-info">
          (Processing {csvData.length} rows starting from original row {startRow + 1})
        </span>
      </div>

      <div className="invoice-template">
        <div className="invoice-header">
          <h2 className="bill-title">BILL OF SUPPLY</h2>
        </div>

        <div className="company-info">
          <h3 className="company-name">M/S SEENU ENTERPRISES</h3>
          <p>SURAIMANPUR, GANGAPUR, SURAIMANPUR, SUREMANPUR, BALLIA, U.P</p>
          <p>Contact No: 8107538855 | GSTIN/UIN: 09AKTPH8329J1ZF</p>
          <p>State Name: U.P | Code: 09 | E-Mail: harendraji5577@gmail.com</p>
        </div>

        <div className="hr-line"></div>

        <div className="invoice-details-section">
          <div className="details-grid">
            <div>
              <p><strong>Invoice No:</strong> {invoiceData.invoiceNumber}</p>
              <p><strong>Invoice Date:</strong> {invoiceData.date}</p>
            </div>
            <div>
              <p><strong>Delivery Note:</strong> {invoiceData.deliveryNote}</p>
              <p><strong>Mode/Terms of Payment:</strong> Cash</p>
            </div>
          </div>
        </div>

        <div className="invoice-body">
          <div className="billing-section">
            <h4>Buyer (Bill to)</h4>
            <p className="customer-name">{customerName}</p>
          </div>

          <div className="items-section">
            <table className="items-table-clean">
              <thead>
                <tr>
                  <th style={{width: '8%'}}>SI No.</th>
                  <th style={{width: '35%'}}>Description</th>
                  <th style={{width: '12%'}}>HSN/SAC</th>
                  <th style={{width: '10%'}}>GST Rate</th>
                  <th style={{width: '10%'}}>Quantity</th>
                  <th style={{width: '10%'}}>Rate</th>
                  <th style={{width: '8%'}}>Per</th>
                  <th style={{width: '12%'}}>Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>1</td>
                  <td>{invoiceData.product}</td>
                  <td>100610</td>
                  <td>0%</td>
                  <td>{quantity.toFixed(0)}</td>
                  <td>₹{invoiceData.price}</td>
                  <td>KG's</td>
                  <td>₹{invoiceData.total}</td>
                </tr>
                <tr className="blank-row">
                  <td>2</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                </tr>
                <tr className="blank-row">
                  <td>3</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                </tr>
                <tr className="total-row">
                  <td colSpan="4"><strong>Total</strong></td>
                  <td><strong>{quantity.toFixed(0)}</strong></td>
                  <td colSpan="2"></td>
                  <td><strong>₹{invoiceData.total}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="parallel-sections">
            <div className="bank-details-section">
              <h4>Company Bank Details</h4>
              <div className="bank-info">
                <p>for Seenu Enterprises</p>
                <p>A/C Holder's Name: ________________</p>
                <p>Bank Name: ________________</p>
                <p>A/C No: ________________</p>
                <p>IFS Code: ________________</p>
              </div>
            </div>

            <div className="signature-section-parallel">
              <div className="signature-box-parallel">
                <p className="signature-company">For Seenu Enterprises</p>
                <p className="signature-label">Authorised Signatory</p>
              </div>
            </div>
          </div>

          <div className="declaration-section-bottom">
            <p>We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoicePreview;
