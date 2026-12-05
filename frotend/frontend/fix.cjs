const fs = require('fs');
const path = require('path');
function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = path.join(dir, file);
    if (fs.statSync(file).isDirectory()) { 
      results = results.concat(walk(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
}
const files = walk('./src');
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let newContent = content.replace(/catch\s*\(\s*(err|e)\s*:\s*any\s*\)\s*\{\s*console\.error\("ignored"\);\s*\}/g, 'catch { }');
  newContent = newContent.replace(/catch\s*\(\s*(err|e)\s*:\s*any\s*\)/g, 'catch ($1)');
  if(content !== newContent) {
    fs.writeFileSync(file, newContent, 'utf8');
    console.log('Fixed', file);
  }
});
