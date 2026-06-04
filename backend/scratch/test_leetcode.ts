import { LeetCodeProvider } from '../src/providers/leetcode.provider';

async function main() {
  const provider = new LeetCodeProvider();
  const username = 'LalitModi90';
  console.log('Testing primary fetch for:', username);
  try {
    const data = await provider.fetchPrimary(username);
    console.log('Primary success:', data);
  } catch (err: any) {
    console.error('Primary error:', err.message);
    console.log('Testing backup fetch...');
    try {
      const data = await provider.fetchBackup(username);
      console.log('Backup success:', data);
    } catch (err2: any) {
      console.error('Backup error:', err2.message);
      console.log('Testing scraper fetch...');
      try {
        const data = await provider.fetchScraper(username);
        console.log('Scraper success:', data);
      } catch (err3: any) {
        console.error('Scraper error:', err3.message);
      }
    }
  }
}

main();
