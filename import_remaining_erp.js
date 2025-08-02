import fs from 'fs';

const allItems = JSON.parse(fs.readFileSync('erp_items_converted.json', 'utf8'));

// Start from item 100 (since first 100 were imported)
const remainingItems = allItems.slice(100);

const importItemsInSmallBatches = async () => {
  try {
    const batchSize = 100; // Smaller batches to avoid payload size issues
    const batches = [];
    
    for (let i = 0; i < remainingItems.length; i += batchSize) {
      batches.push(remainingItems.slice(i, i + batchSize));
    }
    
    console.log(`Importing ${remainingItems.length} remaining items in ${batches.length} batches of ${batchSize} items each...`);
    
    let totalSuccess = 0;
    let totalErrors = 0;
    
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      console.log(`Processing batch ${i + 1}/${batches.length} (${batch.length} items)...`);
      
      try {
        const response = await fetch('http://localhost:5000/api/items/bulk-import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            items: batch
          })
        });

        if (!response.ok) {
          console.error(`HTTP Error: ${response.status} ${response.statusText}`);
          continue;
        }

        const result = await response.json();
        totalSuccess += result.success || 0;
        totalErrors += (result.errors && Array.isArray(result.errors)) ? result.errors.length : 0;
        
        console.log(`Batch ${i + 1} completed: ${result.success || 0} success, ${(result.errors && Array.isArray(result.errors)) ? result.errors.length : 0} errors`);
        
        // Delay between batches
        await new Promise(resolve => setTimeout(resolve, 300));
      } catch (error) {
        console.error(`Error importing batch ${i + 1}:`, error.message);
        totalErrors++;
      }
    }
    
    console.log('\n=== IMPORT COMPLETED ===');
    console.log(`Total items imported in this run: ${totalSuccess}`);
    console.log(`Total errors in this run: ${totalErrors}`);
    console.log(`Combined with previous test batch: ${totalSuccess + 100} total items imported`);
    
  } catch (error) {
    console.error('Import failed:', error);
  }
};

importItemsInSmallBatches();