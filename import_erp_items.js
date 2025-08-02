import XLSX from 'xlsx';
import fs from 'fs';

// Read the Excel file
const workbook = XLSX.readFile('attached_assets/Estoque_Completo_ABC_Estrategico_1754107079926.xlsx');
const worksheet = workbook.Sheets[workbook.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(worksheet, { 
  raw: false,
  defval: '',
  blankrows: false
});

// Function to map criticality from ERP data
function mapCriticality(itemCritical, classeABC, prioridade) {
  if (itemCritical === "TRUE") return "critica";
  if (classeABC === "A") return "alta";
  if (classeABC === "B") return "media";
  if (classeABC === "C") return "baixa";
  if (prioridade && prioridade.toLowerCase().includes("alta")) return "alta";
  if (prioridade && prioridade.toLowerCase().includes("media")) return "media";
  if (prioridade && prioridade.toLowerCase().includes("baixa")) return "baixa";
  return "media"; // default
}

// Function to map status
function mapStatus(semMovimentacao, ultimaMovimentacao) {
  if (semMovimentacao === "TRUE" || ultimaMovimentacao === "NUNCA") return "inativo";
  return "em_uso";
}

// Function to determine material type based on description
function getMaterialType(description) {
  const desc = description.toLowerCase();
  if (desc.includes("valvula") || desc.includes("atuador")) return "Equipamento";
  if (desc.includes("parafuso") || desc.includes("porca") || desc.includes("adaptador")) return "Fixação";
  if (desc.includes("cabo") || desc.includes("fio")) return "Elétrico";
  if (desc.includes("filtro") || desc.includes("elemento")) return "Filtração";
  if (desc.includes("vedacao") || desc.includes("anel")) return "Vedação";
  return "Geral";
}

// Function to determine usage area
function getUsageArea(description) {
  const desc = description.toLowerCase();
  if (desc.includes("pneumatic") || desc.includes("pneumatico")) return "Pneumática";
  if (desc.includes("eletric") || desc.includes("eletrico")) return "Elétrica";
  if (desc.includes("hydraulic") || desc.includes("hidraulico")) return "Hidráulica";
  if (desc.includes("mechanical") || desc.includes("mecanico")) return "Mecânica";
  return "Geral";
}

// Function to get minimum quantity suggestion
function getMinQuantity(estoqueMinimo, saldoAtual) {
  if (estoqueMinimo && !isNaN(parseFloat(estoqueMinimo))) {
    return Math.max(1, Math.floor(parseFloat(estoqueMinimo)));
  }
  if (saldoAtual && !isNaN(parseFloat(saldoAtual))) {
    return Math.max(1, Math.floor(parseFloat(saldoAtual) * 0.2)); // 20% do saldo atual
  }
  return 1;
}

// Function to get maximum quantity suggestion
function getMaxQuantity(estoqueMaximo, estoqueMinimo, saldoAtual) {
  if (estoqueMaximo && !isNaN(parseFloat(estoqueMaximo))) {
    return Math.max(1, Math.floor(parseFloat(estoqueMaximo)));
  }
  if (estoqueMinimo && !isNaN(parseFloat(estoqueMinimo))) {
    return Math.max(1, Math.floor(parseFloat(estoqueMinimo) * 3));
  }
  if (saldoAtual && !isNaN(parseFloat(saldoAtual))) {
    return Math.max(1, Math.floor(parseFloat(saldoAtual) * 1.5));
  }
  return 10;
}

// Convert ERP data to our system format
const convertedItems = data.map(item => {
  const description = item['Descrição'] || item['Descricao'] || 'Item sem descrição';
  
  return {
    code: item['Código'],
    erpCode: item['Código'], // Use ERP code as both code and erpCode
    description: description.substring(0, 255), // Ensure it fits database constraint
    commercialReference: item['Código'], // Use code as reference for now
    unitOfMeasure: "UN", // Default unit
    minQuantity: getMinQuantity(item['Estoque_Minimo'], item['Saldo Atual']),
    maxQuantity: getMaxQuantity(item['Estoque_Maximo'], item['Estoque_Minimo'], item['Saldo Atual']),
    materialType: getMaterialType(description),
    origin: "ERP", // Mark as imported from ERP
    usageArea: getUsageArea(description),
    purpose: "Operacional", // Default purpose
    criticality: mapCriticality(item['Item Crítico'], item['Classe ABC'], item['Prioridade Estoque']),
    status: mapStatus(item['Sem Movimentação'], item['Última Movimentação']),
    city: "", // Empty for now
    state: "" // Empty for now
  };
});

// Filter out items with empty or invalid descriptions
const validItems = convertedItems.filter(item => 
  item.description && 
  item.description.trim() !== '' && 
  item.description !== 'Item sem descrição' &&
  item.code
);

console.log(`Total items in Excel: ${data.length}`);
console.log(`Valid items to import: ${validItems.length}`);
console.log(`First 3 converted items:`);
console.log(JSON.stringify(validItems.slice(0, 3), null, 2));

// Save the converted data for importing
fs.writeFileSync('erp_items_converted.json', JSON.stringify(validItems, null, 2));
console.log(`\nConverted items saved to erp_items_converted.json`);

// Create a smaller batch for testing (first 100 items)
const testBatch = validItems.slice(0, 100);
fs.writeFileSync('erp_items_test_batch.json', JSON.stringify(testBatch, null, 2));
console.log(`Test batch of ${testBatch.length} items saved to erp_items_test_batch.json`);