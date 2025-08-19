import React, { useRef, useState } from 'react';
import Papa from 'papaparse';
import { Upload, AlertCircle, CheckCircle2, Settings } from 'lucide-react';

const CSVUploader = ({ onDataLoaded }) => {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [csvPreview, setCsvPreview] = useState(null);
  const [columnMapping, setColumnMapping] = useState({
    total: '',
    transaction_no: '',
    first_name: '',
    middle_name: '',
    last_name: '',
    description: '',
    date: ''
  });
  const [showMapping, setShowMapping] = useState(false);
  const [invoiceOffset, setInvoiceOffset] = useState(0);
  const [startRow, setStartRow] = useState(0);
  const [filterColumn, setFilterColumn] = useState('');

  const handleFileUpload = (file) => {
    if (!file) {
      console.log('No file provided');
      return;
    }

    if (!file.name) {
      setError('Invalid file selected');
      return;
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a CSV file');
      return;
    }

    setError('');
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const csvText = e.target.result;
      const lines = csvText.split('\n');
      
      console.log('First few lines of CSV:');
      lines.slice(0, 3).forEach((line, index) => {
        console.log(`Line ${index}:`, line);
      });
      
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => header.trim(),
        dynamicTyping: false,
        complete: (results) => {
          console.log('Parse results:', results);
          console.log('Meta:', results.meta);
          console.log('First data row:', results.data[0]);
          
          if (results.errors.length > 0) {
            console.warn('CSV parsing errors:', results.errors);
          }
          
          if (results.data.length === 0) {
            setError('CSV file appears to be empty');
            return;
          }

          let availableColumns = [];
          
          if (results.meta && results.meta.fields && results.meta.fields.length > 0) {
            availableColumns = results.meta.fields.filter(field => 
              field && typeof field === 'string' && field.trim().length > 0
            );
          } else if (results.data[0] && typeof results.data === 'object' && !Array.isArray(results.data)) {
            availableColumns = Object.keys(results.data).filter(key => 
              key && typeof key === 'string' && isNaN(key) && key.trim().length > 0
            );
          } else {
            setError('Unable to detect column headers. Please ensure your CSV has a proper header row.');
            return;
          }
          
          console.log('Detected columns:', availableColumns);
          
          if (availableColumns.length === 0) {
            setError('No valid column headers found. Please check your CSV format.');
            return;
          }
          
          setCsvPreview({
             data:results.data,
            columns: availableColumns,
            sampleRow: results.data[0]
          });
          
          const autoMapping = autoMapColumns(availableColumns);
          setColumnMapping(autoMapping);
          setShowMapping(true);
        },
        error: (error) => {
          setError('Error parsing CSV: ' + error.message);
        }
      });
    };
    
    reader.readAsText(file);
  };

  const autoMapColumns = (columns) => {
    const mapping = {
      total: '',
      transaction_no: '',
      first_name: '',
      middle_name: '',
      last_name: '',
      description: '',
      date: ''
    };

    columns.forEach(col => {
      const lowerCol = col.toLowerCase();
      
      if (lowerCol.includes('total') || lowerCol.includes('amount') || lowerCol.includes('cost') || lowerCol.includes('price')) {
        mapping.total = col;
      }
      
      if (lowerCol.includes('transaction') || lowerCol.includes('txn') || lowerCol.includes('id') || lowerCol.includes('number')) {
        mapping.transaction_no = col;
      }
      
      if (lowerCol.includes('first') || (lowerCol.includes('name') && lowerCol.includes('first'))) {
        mapping.first_name = col;
      }
      
      if (lowerCol.includes('middle') || (lowerCol.includes('name') && lowerCol.includes('middle'))) {
        mapping.middle_name = col;
      }
      
      if (lowerCol.includes('last') || (lowerCol.includes('name') && lowerCol.includes('last'))) {
        mapping.last_name = col;
      }
      
      if (lowerCol.includes('desc') || lowerCol.includes('description') || lowerCol.includes('product') || lowerCol.includes('item')) {
        mapping.description = col;
      }
      
      if (lowerCol.includes('date') || lowerCol.includes('time') || lowerCol.includes('datetime')) {
        mapping.date = col;
      }
    });

    return mapping;
  };

  const applyColumnFilter = (data, columnToFilter) => {
    if (!columnToFilter || columnToFilter === '') {
      console.log('No filter column selected, returning all data');
      return data;
    }

    const originalCount = data.length;
    const filteredData = data.filter(row => {
      const cellValue = row[columnToFilter];
      const isValid = cellValue !== null && 
                     cellValue !== undefined && 
                     cellValue !== '' && 
                     cellValue.toString().trim() !== '';
      return isValid;
    });

    const filteredCount = originalCount - filteredData.length;
    console.log(`Filtered out ${filteredCount} rows with empty '${columnToFilter}' values`);
    console.log(`Remaining rows: ${filteredData.length}`);

    return filteredData;
  };

  const getFilteredRowCount = () => {
    if (!csvPreview) return 0;
    
    let dataToProcess = csvPreview.data.slice(startRow);
    
    if (filterColumn && filterColumn !== '') {
      dataToProcess = applyColumnFilter(dataToProcess, filterColumn);
    }
    
    return dataToProcess.length;
  };

  const handleConfirmMapping = () => {
    if (!csvPreview) return;

    try {
      let dataToProcess = csvPreview.data.slice(startRow);
      console.log(`After start row offset: ${dataToProcess.length} rows`);

      if (filterColumn && filterColumn !== '') {
        dataToProcess = applyColumnFilter(dataToProcess, filterColumn);
      }

      const transformedData = dataToProcess.map((row, index) => {
        if (!row || typeof row !== 'object') {
          console.warn(`Row ${index + startRow} is invalid:`, row);
          return row;
        }

        const transformedRow = { ...row };
        
        if (columnMapping.total && row[columnMapping.total] !== undefined) {
          transformedRow.total = row[columnMapping.total];
        }
        
        if (columnMapping.transaction_no && row[columnMapping.transaction_no] !== undefined) {
          transformedRow.transaction_no = row[columnMapping.transaction_no];
        }
        
        if (columnMapping.first_name && row[columnMapping.first_name] !== undefined) {
          transformedRow.first_name = row[columnMapping.first_name];
        }
        
        if (columnMapping.middle_name && row[columnMapping.middle_name] !== undefined) {
          transformedRow.middle_name = row[columnMapping.middle_name];
        }
        
        if (columnMapping.last_name && row[columnMapping.last_name] !== undefined) {
          transformedRow.last_name = row[columnMapping.last_name];
        }
        
        if (columnMapping.description && row[columnMapping.description] !== undefined) {
          transformedRow.description = row[columnMapping.description];
        }
        
        if (columnMapping.date && row[columnMapping.date] !== undefined) {
          transformedRow.date = row[columnMapping.date];
        }
        
        return transformedRow;
      });

      console.log(`Final processed  ${transformedData.length} rows`);
      onDataLoaded(transformedData, invoiceOffset, startRow);
      setShowMapping(false);
      
    } catch (err) {
      console.error('Error transforming ', err);
      setError('Error processing CSV  ' + err.message);
    }
  };

  const handleSkipMapping = () => {
    if (!csvPreview) return;
    
    let dataToProcess = csvPreview.data.slice(startRow);
    
    if (filterColumn && filterColumn !== '') {
      dataToProcess = applyColumnFilter(dataToProcess, filterColumn);
    }

    console.log('Skipping mapping, using filtered data from row', startRow);
    onDataLoaded(dataToProcess, invoiceOffset, startRow);
    setShowMapping(false);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      handleFileUpload(file);
    } else {
      setError('No file was dropped');
    }
  };

  const handleFileSelect = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      handleFileUpload(file);
    } else {
      console.log('No file selected');
      setCsvPreview(null);
      setShowMapping(false);
    }
  };

  return (
    <div className="csv-uploader">
      <div 
        className={`upload-area ${dragActive ? 'drag-active' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <Upload size={48} className="upload-icon" />
        <h3>Upload CSV File</h3>
        <p>Drag and drop your CSV file here, or click to browse</p>
        <p className="file-requirements">
          <strong>Any CSV format supported!</strong> We'll help you map the columns.
        </p>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
      </div>
      
      {error && (
        <div className="error-message">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {csvPreview && showMapping && (
        <div className="column-mapping-panel">
          <div className="mapping-header">
            <h4>Column Mapping & Data Processing</h4>
            <p>We found {csvPreview.columns.length} columns in your CSV. Configure mapping and processing:</p>
          </div>

          <div className="detected-columns">
            <h5>Detected Columns:</h5>
            <div className="columns-list">
              {csvPreview.columns.map(col => (
                <span key={col} className="column-tag">{col}</span>
              ))}
            </div>
          </div>

          <div className="processing-options">
            <h5>Data Processing Options</h5>
            <div className="processing-grid">
              <div className="processing-field">
                <label>Invoice Number Offset:</label>
                <input
                  type="number"
                  min="0"
                  value={invoiceOffset}
                  onChange={(e) => setInvoiceOffset(parseInt(e.target.value) || 0)}
                  placeholder="0"
                />
                <span className="helper-text">
                  Start numbering from INV-{invoiceOffset + 1}
                </span>
              </div>

              <div className="processing-field">
                <label>Start Parsing from Row:</label>
                <input
                  type="number"
                  min="0"
                  max={csvPreview.data.length - 1}
                  value={startRow}
                  onChange={(e) => setStartRow(parseInt(e.target.value) || 0)}
                  placeholder="0"
                />
                <span className="helper-text">
                  Skip first {startRow} rows, process {csvPreview.data.length - startRow} rows
                </span>
              </div>

              <div className="processing-field">
                <label>Remove rows with empty values in column:</label>
                <select
                  value={filterColumn}
                  onChange={(e) => setFilterColumn(e.target.value)}
                  className="filter-column-select"
                >
                  <option value="">No filtering - keep all rows</option>
                  {csvPreview.columns.map(col => (
                    <option key={col} value={col}>Filter by "{col}"</option>
                  ))}
                </select>
                <span className="helper-text">
                  {filterColumn ? 
                    `Will remove rows where "${filterColumn}" is empty. Final count: ${getFilteredRowCount()} rows` :
                    'Select a column to filter out rows with empty values'
                  }
                </span>
              </div>
            </div>
          </div>

          <div className="mapping-controls">
            <div className="mapping-grid">
              <div className="mapping-field">
                <label>Total Amount Column:</label>
                <select 
                  value={columnMapping.total} 
                  onChange={(e) => setColumnMapping({...columnMapping, total: e.target.value})}
                >
                  <option value="">Select column...</option>
                  {csvPreview.columns.map(col => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
                {columnMapping.total && csvPreview.sampleRow[columnMapping.total] && 
                  <span className="preview-value">Preview: {csvPreview.sampleRow[columnMapping.total]}</span>
                }
              </div>

              <div className="mapping-field">
                <label>Transaction ID Column:</label>
                <select 
                  value={columnMapping.transaction_no} 
                  onChange={(e) => setColumnMapping({...columnMapping, transaction_no: e.target.value})}
                >
                  <option value="">Select column...</option>
                  {csvPreview.columns.map(col => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
                {columnMapping.transaction_no && csvPreview.sampleRow[columnMapping.transaction_no] && 
                  <span className="preview-value">Preview: {csvPreview.sampleRow[columnMapping.transaction_no]}</span>
                }
              </div>

              <div className="mapping-field">
                <label>Date Column:</label>
                <select 
                  value={columnMapping.date} 
                  onChange={(e) => setColumnMapping({...columnMapping, date: e.target.value})}
                >
                  <option value="">Select column...</option>
                  {csvPreview.columns.map(col => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
                {columnMapping.date && csvPreview.sampleRow[columnMapping.date] && 
                  <span className="preview-value">Preview: {csvPreview.sampleRow[columnMapping.date]}</span>
                }
              </div>

              <div className="mapping-field">
                <label>First Name Column (Optional):</label>
                <select 
                  value={columnMapping.first_name} 
                  onChange={(e) => setColumnMapping({...columnMapping, first_name: e.target.value})}
                >
                  <option value="">Select column...</option>
                  {csvPreview.columns.map(col => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
                {columnMapping.first_name && csvPreview.sampleRow[columnMapping.first_name] && 
                  <span className="preview-value">Preview: {csvPreview.sampleRow[columnMapping.first_name]}</span>
                }
              </div>

              <div className="mapping-field">
                <label>Middle Name Column (Optional):</label>
                <select 
                  value={columnMapping.middle_name} 
                  onChange={(e) => setColumnMapping({...columnMapping, middle_name: e.target.value})}
                >
                  <option value="">Select column...</option>
                  {csvPreview.columns.map(col => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
                {columnMapping.middle_name && csvPreview.sampleRow[columnMapping.middle_name] && 
                  <span className="preview-value">Preview: {csvPreview.sampleRow[columnMapping.middle_name]}</span>
                }
              </div>

              <div className="mapping-field">
                <label>Last Name Column (Optional):</label>
                <select 
                  value={columnMapping.last_name} 
                  onChange={(e) => setColumnMapping({...columnMapping, last_name: e.target.value})}
                >
                  <option value="">Select column...</option>
                  {csvPreview.columns.map(col => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
                {columnMapping.last_name && csvPreview.sampleRow[columnMapping.last_name] && 
                  <span className="preview-value">Preview: {csvPreview.sampleRow[columnMapping.last_name]}</span>
                }
              </div>

              <div className="mapping-field">
                <label>Description Column (Optional):</label>
                <select 
                  value={columnMapping.description} 
                  onChange={(e) => setColumnMapping({...columnMapping, description: e.target.value})}
                >
                  <option value="">Select column...</option>
                  {csvPreview.columns.map(col => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
                {columnMapping.description && csvPreview.sampleRow[columnMapping.description] && 
                  <span className="preview-value">Preview: {csvPreview.sampleRow[columnMapping.description]}</span>
                }
              </div>
            </div>

            <div className="mapping-actions">
              <button className="mapping-btn primary" onClick={handleConfirmMapping}>
                <CheckCircle2 size={16} />
                Process Data ({getFilteredRowCount()} rows after all filters)
              </button>
              <button className="mapping-btn secondary" onClick={handleSkipMapping}>
                Skip Mapping (Use {getFilteredRowCount()} filtered rows from row {startRow})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CSVUploader;
