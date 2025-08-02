import fs from 'fs';

const allItems = JSON.parse(fs.readFileSync('erp_items_converted.json', 'utf8'));

// Skip the first 100 items that were already imported in the test
const remainingItems = allItems.slice(100);

const importItemsInBatches = async () => {
  try {
    const batchSize = 500;
    const batches = [];
    
    for (let i = 0; i < remainingItems.length; i += batchSize) {
      batches.push(remainingItems.slice(i, i + batchSize));
    }
    
    console.log(`Importing ${remainingItems.length} remaining items in ${batches.length} batches...`);
    
    let totalSuccess = 0;
    let totalErrors = [];
    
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

        const result = await response.json();
        totalSuccess += result.success;
        totalErrors = [...totalErrors, ...result.errors];
        
        console.log(`Batch ${i + 1} completed: ${result.success} success, ${result.errors.length} errors`);
        
        // Small delay between batches
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.error(`Error importing batch ${i + 1}:`, error);
        totalErrors.push({
          batch: i + 1,
          error: error.message
        });
      }
    }
    
    console.log('\n=== IMPORT COMPLETED ===');
    console.log(`Total items imported: ${totalSuccess + 100} (including previous test batch)`);
    console.log(`Items imported in this run: ${totalSuccess}`);
    console.log(`Total errors: ${totalErrors.length}`);
    
    if (totalErrors.length > 0) {
      console.log('\nFirst 5 errors:');
      console.log(JSON.stringify(totalErrors.slice(0, 5), null, 2));
    }
    
  } catch (error) {
    console.error('Import failed:', error);
  }
};

importItemsInBatches();