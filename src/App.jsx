import React, { useState } from 'react';
import { Upload, Download, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';
import CSVUploader from './components/CSVUploader';
import InvoicePreview from './components/InvoicePreview';
import InvoiceGenerator from './components/InvoiceGenerator';
import './App.css';

function App() {
  const [csvData, setCsvData] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [selectedRow, setSelectedRow] = useState(null);
  const [invoiceOffset, setInvoiceOffset] = useState(0);
  const [startRow, setStartRow] = useState(0);

  const handleCSVUpload = (data, invoiceOffsetValue = 0, startRowValue = 0) => {
    setCsvData(data);
    setInvoiceOffset(invoiceOffsetValue);
    setStartRow(startRowValue);
    setProcessedCount(0);
    if (data.length > 0) {
      setSelectedRow(data[0]);
    }
  };

  const handleProcessingUpdate = (count) => {
    setProcessedCount(count);
  };

  const handleProcessingStart = () => {
    setIsProcessing(true);
  };

  const handleProcessingComplete = () => {
    setIsProcessing(false);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <FileText size={32} className="logo" />
          <h1>Invoice Generator</h1>
          <p>Generate professional invoices from CSV data</p>
        </div>
      </header>

      <main className="app-main">
        <div className="container">
          <section className="upload-section">
            <CSVUploader onDataLoaded={handleCSVUpload} />
            
            {csvData.length > 0 && (
              <div className="data-summary">
                <CheckCircle2 className="success-icon" />
                <span>{csvData.length} records loaded successfully</span>
              </div>
            )}
          </section>

          {csvData.length > 0 && (
            <div className="generation-section">
              <div className="section-grid">
                <div className="preview-panel">
                  <h3>Invoice Preview</h3>
                  <InvoicePreview 
                    rowData={selectedRow} 
                    csvData={csvData}
                    invoiceOffset={invoiceOffset}
                    startRow={startRow}
                    onRowSelect={setSelectedRow}
                  />
                </div>

                <div className="generation-panel">
                  <h3>Generate Invoices</h3>
                  <InvoiceGenerator
                    csvData={csvData}
                    invoiceOffset={invoiceOffset}
                    startRow={startRow}
                    onProcessingStart={handleProcessingStart}
                    onProcessingComplete={handleProcessingComplete}
                    onProcessingUpdate={handleProcessingUpdate}
                  />
                  
                  {isProcessing && (
                    <div className="processing-status">
                      <div className="spinner"></div>
                      <p>Processing {processedCount} of {csvData.length} invoices...</p>
                      <div className="progress-bar">
                        <div 
                          className="progress-fill"
                          style={{ width: `${(processedCount / csvData.length) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
