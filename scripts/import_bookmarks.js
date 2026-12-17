import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function importBookmarks() {
  console.log('Starting bookmark import via Edge Function...');
  
  const rawData = await fs.readFile(path.resolve(__dirname, '../bookmarks.json'), 'utf8');
  const data = JSON.parse(rawData);
  
  let totalLinks = 0;
  const linksToProcess = [];
  
  for (const collection of data.collections) {
    const category = collection.title;
    for (const folder of collection.folders) {
      for (const link of folder.links) {
        linksToProcess.push({
          url: link.url,
          title: link.title,
          category: category
        });
        totalLinks++;
      }
    }
  }
  
  console.log(`Found ${totalLinks} URLs to process.`);
  
  let successCount = 0;
  let skipCount = 0;
  let failCount = 0;
  
  for (const item of linksToProcess) {
    console.log(`\nProcessing: ${item.url}`);
    
    // Check if already exists
    const { data: existing, error: existError } = await supabase
      .from('ui_tastes')
      .select('id')
      .eq('url', item.url)
      .limit(1);
      
    if (existError) {
      console.error('Database query error:', existError);
      failCount++;
      continue;
    }
    
    if (existing && existing.length > 0) {
      console.log('Skipping duplicate URL.');
      skipCount++;
      continue;
    }
    
    // Invoke edge function to do metadata fetch, screenshot, and RLS bypass insert
    const { data: edgeData, error: edgeError } = await supabase.functions.invoke('telegram-bot', {
      body: { 
        url: item.url, 
        insert: true, 
        category: item.category
      }
    });

    if (edgeError) {
      console.error(`Edge Function error: ${edgeError.message}`);
      failCount++;
    } else if (edgeData?.status === 'error') {
      console.error(`Insert failed: ${edgeData.message}`);
      failCount++;
    } else {
      console.log(`Successfully imported.`);
      successCount++;
    }
  }
  
  console.log('\n--- Import Summary ---');
  console.log(`Total URLs: ${totalLinks}`);
  console.log(`Successful: ${successCount}`);
  console.log(`Skipped:    ${skipCount}`);
  console.log(`Failed:     ${failCount}`);
}

importBookmarks().catch(console.error);
