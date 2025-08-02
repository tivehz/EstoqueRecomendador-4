import XLSX from 'xlsx';
import fs from 'fs';

// Read the Excel file
const workbook = XLSX.readFile('attached_assets/Estoque_Completo_ABC_Estrategico_1754107079926.xlsx');

// Get the first worksheet name
const sheetName = workbook.SheetNames[0];
console.log('Sheet name:', sheetName);

// Get the worksheet
const worksheet = workbook.Sheets[sheetName];

// Convert to JSON
const data = XLSX.utils.sheet_to_json(worksheet, { 
  raw: false,
  defval: '',
  blankrows: false
});

console.log('Number of rows:', data.length);
console.log('Columns:', Object.keys(data[0] || {}));
console.log('\nFirst 5 rows:');
console.log(JSON.stringify(data.slice(0, 5), null, 2));

// Save as CSV for easier viewing
const csv = XLSX.utils.sheet_to_csv(worksheet);
fs.writeFileSync('estoque_data.csv', csv);
console.log('\nData saved to estoque_data.csv');