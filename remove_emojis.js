const fs = require('fs');
const path = require('path');

const emojiRegex = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B50}\u{2B55}\u{2934}\u{2935}\u{25AA}\u{25AB}\u{25FE}\u{25FD}\u{25FC}\u{25FB}\u{2B1B}\u{2B1C}\u{24C2}\u{1F1E6}-\u{1F1FF}]/gu;

function walkSync(dir, filelist = []) {
  try {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const dirFile = path.join(dir, file);
      const dirent = fs.statSync(dirFile);
      if (dirent.isDirectory()) {
        if (file !== 'node_modules' && file !== '.git' && file !== '.next' && file !== 'dist') {
          filelist = walkSync(dirFile, filelist);
        }
      } else {
        if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.jsx')) {
          filelist.push(dirFile);
        }
      }
    }
  } catch (e) {
  }
  return filelist;
}

const files = walkSync('f:/Codeyx');
let modifiedCount = 0;

for (const file of files) {
  if (file.includes('find_emojis.js') || file.includes('remove_emojis.js')) continue;
  
  let content = fs.readFileSync(file, 'utf8');
  if (emojiRegex.test(content)) {
    const newContent = content.replace(emojiRegex, '');
    fs.writeFileSync(file, newContent, 'utf8');
    console.log(`Removed emojis from ${file}`);
    modifiedCount++;
  }
}
console.log(`Total files modified: ${modifiedCount}`);
