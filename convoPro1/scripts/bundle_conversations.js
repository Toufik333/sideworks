const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const convoDataDir = path.join(rootDir, 'convo data');
const indexPath = path.join(convoDataDir, 'index.json');

if (!fs.existsSync(indexPath)) {
  console.error('Error: index.json not found in convo data/');
  process.exit(1);
}

const indexData = JSON.parse(fs.readFileSync(indexPath, 'utf-8'));
const fullItems = [];

for (const item of indexData.items) {
  const jsonFilePath = path.join(convoDataDir, item.json_path);
  if (fs.existsSync(jsonFilePath)) {
    const content = JSON.parse(fs.readFileSync(jsonFilePath, 'utf-8'));
    fullItems.push({
      ...item,
      ...content,
    });
  } else {
    console.warn(`Warning: file not found for ${item.id}: ${jsonFilePath}`);
    fullItems.push(item);
  }
}

const bundled = {
  metadata: {
    ...indexData.metadata,
    total_loaded: fullItems.length,
    generated_at: new Date().toISOString(),
  },
  items: fullItems,
};

const libDir = path.join(rootDir, 'lib');
if (!fs.existsSync(libDir)) {
  fs.mkdirSync(libDir, { recursive: true });
}

const outputPath = path.join(libDir, 'conversationsData.json');
fs.writeFileSync(outputPath, JSON.stringify(bundled, null, 2), 'utf-8');

console.log(`Successfully bundled ${fullItems.length} conversation modules into ${outputPath}`);
