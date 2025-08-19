#!/usr/bin/env node

import { PathAutocomplete, AutocompletePresets, createInquirerAutocomplete } from '../utils/autocomplete.js';
import inquirer from 'inquirer';
import inquirerAutocompletePrompt from 'inquirer-autocomplete-prompt';

// Register the autocomplete prompt with inquirer
inquirer.registerPrompt('autocomplete', inquirerAutocompletePrompt);

async function demonstrateBasicAutocomplete() {
  console.log('=== Basic Path Autocomplete Demo ===\n');
  
  const autocomplete = new PathAutocomplete({
    basePath: process.cwd(),
    includeFiles: true,
    includeDirectories: true,
    maxResults: 10
  });

  // Test basic search
  console.log('Searching for files/directories starting with "src":');
  const srcResults = await autocomplete.searchPaths('src');
  console.log(srcResults.slice(0, 5));

  console.log('\nSearching for TypeScript files:');
  const tsAutocomplete = AutocompletePresets.filesByExtension(['.ts', '.tsx']);
  const tsResults = await tsAutocomplete.searchPaths('');
  console.log(tsResults.slice(0, 5));

  console.log('\nSearching for directories only:');
  const dirResults = await autocomplete.getDirectoryCompletions('');
  console.log(dirResults.slice(0, 5));
}

async function demonstrateInquirerIntegration() {
  console.log('\n=== Inquirer Integration Demo ===\n');

  try {
    // Create autocomplete functions for different scenarios
    const fileAutocomplete = createInquirerAutocomplete({
      includeFiles: true,
      includeDirectories: false,
      maxResults: 15
    });

    const dirAutocomplete = createInquirerAutocomplete({
      includeFiles: false,
      includeDirectories: true,
      maxResults: 10
    });

    const codeFileAutocomplete = createInquirerAutocomplete({
      includeFiles: true,
      includeDirectories: true,
      extensions: ['.js', '.ts', '.jsx', '.tsx', '.json'],
      maxResults: 20
    });

    const answers = await inquirer.prompt([
      {
        type: 'autocomplete',
        name: 'selectedFile',
        message: 'Select a file:',
        source: fileAutocomplete,
        pageSize: 10
      },
      {
        type: 'autocomplete',
        name: 'selectedDir',
        message: 'Select a directory:',
        source: dirAutocomplete,
        pageSize: 8
      },
      {
        type: 'autocomplete',
        name: 'selectedCodeFile',
        message: 'Select a code file:',
        source: codeFileAutocomplete,
        pageSize: 12
      }
    ]);

    console.log('\nSelected paths:');
    console.log('File:', answers.selectedFile);
    console.log('Directory:', answers.selectedDir);
    console.log('Code file:', answers.selectedCodeFile);

  } catch (error) {
    console.log('Inquirer demo skipped (requires interactive terminal)');
    console.log('Error:', error.message);
  }
}

async function demonstrateFuzzySearch() {
  console.log('\n=== Fuzzy Search Demo ===\n');

  const autocomplete = new PathAutocomplete({
    basePath: process.cwd(),
    includeFiles: true,
    includeDirectories: true,
    maxResults: 8
  });

  // Test fuzzy search
  const searchTerms = ['pac', 'src', 'ts', 'json'];
  
  for (const term of searchTerms) {
    console.log(`Fuzzy search for "${term}":`);
    const results = await autocomplete.fuzzySearch(term);
    console.log(results.slice(0, 3));
    console.log('');
  }
}

async function demonstrateGlobSearch() {
  console.log('\n=== Glob Pattern Search Demo ===\n');

  const autocomplete = new PathAutocomplete({
    basePath: process.cwd(),
    maxResults: 10
  });

  const patterns = [
    '*.json',
    'src/**/*.ts',
    '**/package*',
    '**/*.md'
  ];

  for (const pattern of patterns) {
    console.log(`Glob search for "${pattern}":`);
    try {
      const results = await autocomplete.globSearch(pattern);
      console.log(results.slice(0, 5));
    } catch (error) {
      console.log('Error:', error.message);
    }
    console.log('');
  }
}

async function demonstratePresets() {
  console.log('\n=== Autocomplete Presets Demo ===\n');

  console.log('Code files:');
  const codeFiles = await AutocompletePresets.codeFiles().searchPaths('');
  console.log(codeFiles.slice(0, 5));

  console.log('\nDirectories only:');
  const dirs = await AutocompletePresets.directories().searchPaths('');
  console.log(dirs.slice(0, 5));

  console.log('\nJSON files only:');
  const jsonFiles = await AutocompletePresets.filesByExtension(['.json']).searchPaths('');
  console.log(jsonFiles.slice(0, 3));
}

async function main() {
  console.log('🚀 Path Autocomplete Module Demo\n');
  console.log(`Working directory: ${process.cwd()}\n`);

  try {
    await demonstrateBasicAutocomplete();
    await demonstrateFuzzySearch();
    await demonstrateGlobSearch();
    await demonstratePresets();
    
    // Only run interactive demo if we detect an interactive terminal
    if (process.stdin.isTTY && process.stdout.isTTY) {
      await demonstrateInquirerIntegration();
    } else {
      console.log('\n=== Skipping Interactive Demo (non-TTY environment) ===');
    }

    console.log('\n✅ Autocomplete demo completed successfully!');
    console.log('\nUsage in your code:');
    console.log(`
import { PathAutocomplete, AutocompletePresets } from './utils/autocomplete.js';

// Basic usage
const autocomplete = new PathAutocomplete();
const files = await autocomplete.getFileCompletions('src/');

// With inquirer
import inquirer from 'inquirer';
import inquirerAutocompletePrompt from 'inquirer-autocomplete-prompt';

inquirer.registerPrompt('autocomplete', inquirerAutocompletePrompt);

const answer = await inquirer.prompt({
  type: 'autocomplete',
  name: 'file',
  message: 'Select a file:',
  source: createInquirerAutocomplete({ includeFiles: true })
});
    `);

  } catch (error) {
    console.error('Demo failed:', error);
    process.exit(1);
  }
}

// Run the demo
if (require.main === module) {
  main();
}

export { main as runAutocompleteDemo };
