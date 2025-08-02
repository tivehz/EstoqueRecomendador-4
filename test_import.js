import fs from 'fs';

const testBatch = JSON.parse(fs.readFileSync('erp_items_test_batch.json', 'utf8'));

const importItems = async () => {
  try {
    const response = await fetch('http://localhost:5000/api/items/bulk-import', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: testBatch
      })
    });

    const result = await response.json();
    console.log('Import result:', result);
  } catch (error) {
    console.error('Import failed:', error);
  }
};

importItems();