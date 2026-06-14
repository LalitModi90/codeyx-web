const fs = require('fs');
const path = require('path');

const files = [
  'cleanup-orphaned.ts',
  'cleanupCodeforces.ts',
  'clear-cache.ts',
  'clearRatings.ts',
  'diagnose_dns.js',
  'fix-user.ts',
  'fix-usernames.ts',
  'resetProgress.ts',
  'scratch_test.js',
  'seedCustomUniversities.ts',
  'seedUniversities.ts'
];

const targetDir = path.join(__dirname, 'src', 'scripts');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

files.forEach(file => {
  const sourcePath = path.join(__dirname, file);
  const targetPath = path.join(targetDir, file);

  if (fs.existsSync(sourcePath)) {
    console.log(`Processing ${file}...`);
    let content = fs.readFileSync(sourcePath, 'utf8');

    // Replace './src/' with '../' in imports
    content = content.replace(/(['"])\.\/src\//g, '$1../');

    fs.writeFileSync(targetPath, content, 'utf8');
    fs.unlinkSync(sourcePath);
    console.log(`Successfully moved ${file} to src/scripts/ and updated imports.`);
  } else {
    console.log(`File ${file} does not exist at root. Skipping.`);
  }
});

console.log('All backend utility scripts relocated successfully.');
