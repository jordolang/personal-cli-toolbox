const { PathAutocomplete, AutocompletePresets } = require('./dist/utils/autocomplete.js');
const path = require('path');

async function demonstrateAutocomplete() {
  console.log('🚀 Path Autocomplete Module Demonstration\n');
  console.log(`Working Directory: ${process.cwd()}\n`);
  
  // Test 1: All files in root
  console.log('=== 1. All Items in Current Directory ===');
  const autocomplete = new PathAutocomplete({
    includeFiles: true,
    includeDirectories: true,
    showHidden: false,
    maxResults: 15
  });
  
  const allItems = await autocomplete.searchPaths('');
  console.log('Found items:');
  allItems.forEach((item, i) => {
    const type = item.endsWith('\\') || item.endsWith('/') ? '📁' : '📄';
    console.log(`  ${type} ${item}`);
  });
  
  // Test 2: Search for specific patterns
  console.log('\n=== 2. Pattern Searches ===');
  
  const packageSearch = await autocomplete.searchPaths('package');
  console.log(`\nItems matching "package":`);
  packageSearch.forEach(item => console.log(`  📦 ${item}`));
  
  const srcSearch = await autocomplete.searchPaths('src');
  console.log(`\nItems matching "src":`);
  srcSearch.forEach(item => console.log(`  📂 ${item}`));
  
  // Test 3: File type filtering
  console.log('\n=== 3. File Type Filtering ===');
  
  const jsonFiles = await AutocompletePresets.filesByExtension(['.json']).searchPaths('');
  console.log('\nJSON files:');
  jsonFiles.slice(0, 5).forEach(file => console.log(`  📄 ${file}`));
  
  const codeFiles = await AutocompletePresets.codeFiles().searchPaths('');
  console.log('\nCode files (first 8):');
  codeFiles.slice(0, 8).forEach(file => console.log(`  💻 ${file}`));
  
  // Test 4: Directory navigation
  console.log('\n=== 4. Directory Navigation ===');
  
  const dirs = await AutocompletePresets.directories().searchPaths('');
  console.log('\nDirectories:');
  dirs.slice(0, 10).forEach(dir => console.log(`  📁 ${dir}`));
  
  // Test 5: Fuzzy search examples
  console.log('\n=== 5. Fuzzy Search ===');
  
  const fuzzyTerms = ['json', 'ts', 'md', 'src'];
  for (const term of fuzzyTerms) {
    const results = await autocomplete.fuzzySearch(term);
    console.log(`\nFuzzy search "${term}" (first 3):`);
    results.slice(0, 3).forEach(item => {
      const type = item.includes('.') ? '📄' : '📁';
      console.log(`  ${type} ${item}`);
    });
  }
  
  // Test 6: Subdirectory exploration
  console.log('\n=== 6. Subdirectory Exploration ===');
  
  if (srcSearch.length > 0) {
    const srcAutocomplete = new PathAutocomplete({
      basePath: './src',
      includeFiles: true,
      includeDirectories: true,
      maxResults: 10
    });
    
    const srcContents = await srcAutocomplete.searchPaths('');
    console.log('\nContents of src/ directory:');
    srcContents.forEach(item => {
      const type = item.endsWith('\\') || item.endsWith('/') ? '📁' : '📄';
      console.log(`  ${type} ${item}`);
    });
  }
  
  // Test 7: Custom extensions
  console.log('\n=== 7. Custom File Extensions ===');
  
  const markdownFiles = await AutocompletePresets.filesByExtension(['.md']).searchPaths('');
  console.log('\nMarkdown files:');
  markdownFiles.forEach(file => console.log(`  📝 ${file}`));
  
  const mediaFiles = await AutocompletePresets.mediaFiles().searchPaths('');
  console.log('\nMedia files (first 5):');
  mediaFiles.slice(0, 5).forEach(file => console.log(`  🎵 ${file}`));
  
  console.log('\n✅ Autocomplete demonstration completed!\n');
  
  // Usage guide
  console.log('📚 Integration Examples:\n');
  console.log('// 1. Basic file browser');
  console.log('const autocomplete = new PathAutocomplete();');
  console.log('const files = await autocomplete.getFileCompletions("src/");');
  console.log('');
  console.log('// 2. Directory picker');
  console.log('const dirs = await AutocompletePresets.directories().searchPaths("");');
  console.log('');
  console.log('// 3. Code file selector');
  console.log('const codeFiles = await AutocompletePresets.codeFiles().searchPaths("");');
  console.log('');
  console.log('// 4. With Inquirer.js');
  console.log('import inquirer from "inquirer";');
  console.log('import inquirerAutocompletePrompt from "inquirer-autocomplete-prompt";');
  console.log('');
  console.log('inquirer.registerPrompt("autocomplete", inquirerAutocompletePrompt);');
  console.log('');
  console.log('const answer = await inquirer.prompt({');
  console.log('  type: "autocomplete",');
  console.log('  name: "selectedFile",');
  console.log('  message: "Select a file:",');
  console.log('  source: createInquirerAutocomplete({ includeFiles: true })');
  console.log('});');
  console.log('');
  console.log('// 5. Custom filtering');
  console.log('const customAutocomplete = new PathAutocomplete({');
  console.log('  basePath: "./src",');
  console.log('  extensions: [".ts", ".tsx"],');
  console.log('  maxResults: 20,');
  console.log('  showHidden: false');
  console.log('});');
}

// Helper function to demonstrate interactive usage (if supported)
async function interactiveDemo() {
  if (!process.stdin.isTTY) {
    console.log('\n⚠️  Interactive demo requires a TTY terminal');
    return;
  }
  
  console.log('\n🎯 Interactive Demo (press Ctrl+C to exit)\n');
  
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  const autocomplete = new PathAutocomplete({ maxResults: 10 });
  
  const askForSearch = () => {
    rl.question('Enter search term (or "quit" to exit): ', async (input) => {
      if (input.toLowerCase() === 'quit') {
        rl.close();
        return;
      }
      
      const results = await autocomplete.searchPaths(input);
      console.log('\n📋 Results:');
      if (results.length === 0) {
        console.log('  No matches found');
      } else {
        results.forEach((item, i) => {
          const type = item.endsWith('\\') || item.endsWith('/') ? '📁' : '📄';
          console.log(`  ${i + 1}. ${type} ${item}`);
        });
      }
      console.log('');
      askForSearch();
    });
  };
  
  console.log('Type file/directory names to search. Examples: "src", "package", ".json"');
  askForSearch();
}

// Run the demonstration
demonstrateAutocomplete()
  .then(() => interactiveDemo())
  .catch(console.error);
