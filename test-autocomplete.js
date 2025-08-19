const { PathAutocomplete, AutocompletePresets } = require('./dist/utils/autocomplete.js');

async function testAutocomplete() {
  console.log('🔍 Testing Path Autocomplete Module\n');
  
  // Test 1: Basic directory listing
  console.log('=== Test 1: Basic Directory Listing ===');
  const autocomplete = new PathAutocomplete();
  const basicResults = await autocomplete.searchPaths('');
  console.log('Current directory contents (first 10):');
  console.log(basicResults.slice(0, 10));
  
  // Test 2: Files only
  console.log('\n=== Test 2: Files Only ===');
  const fileResults = await autocomplete.getFileCompletions('');
  console.log('Files in current directory (first 5):');
  console.log(fileResults.slice(0, 5));
  
  // Test 3: Directories only
  console.log('\n=== Test 3: Directories Only ===');
  const dirResults = await autocomplete.getDirectoryCompletions('');
  console.log('Directories in current directory:');
  console.log(dirResults.slice(0, 5));
  
  // Test 4: TypeScript files
  console.log('\n=== Test 4: TypeScript Files ===');
  const tsAutocomplete = AutocompletePresets.filesByExtension(['.ts', '.tsx']);
  const tsResults = await tsAutocomplete.searchPaths('');
  console.log('TypeScript files found:');
  console.log(tsResults.slice(0, 5));
  
  // Test 5: JSON files
  console.log('\n=== Test 5: JSON Files ===');
  const jsonResults = await AutocompletePresets.filesByExtension(['.json']).searchPaths('');
  console.log('JSON files found:');
  console.log(jsonResults);
  
  // Test 6: Search with pattern
  console.log('\n=== Test 6: Search with Pattern ===');
  const srcResults = await autocomplete.searchPaths('src');
  console.log('Items starting with "src":');
  console.log(srcResults);
  
  // Test 7: Fuzzy search
  console.log('\n=== Test 7: Fuzzy Search ===');
  const fuzzyResults = await autocomplete.fuzzySearch('pac');
  console.log('Fuzzy search for "pac":');
  console.log(fuzzyResults.slice(0, 5));
  
  console.log('\n✅ All tests completed successfully!');
  
  console.log('\n📖 Usage Examples:');
  console.log(`
// Basic usage
const autocomplete = new PathAutocomplete();
const files = await autocomplete.getFileCompletions('src/');

// Directory navigation
const dirs = await autocomplete.getDirectoryCompletions('');

// Specific file types
const jsFiles = AutocompletePresets.filesByExtension(['.js', '.ts']);
const results = await jsFiles.searchPaths('');

// With custom options
const customAutocomplete = new PathAutocomplete({
  basePath: './src',
  includeFiles: true,
  includeDirectories: false,
  extensions: ['.ts', '.js'],
  maxResults: 20,
  showHidden: false
});
  `);
}

testAutocomplete().catch(console.error);
