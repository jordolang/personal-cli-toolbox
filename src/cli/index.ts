#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { InteractiveMode } from './interactive';
import { ScriptRunner } from './script-runner';
import { ConfigManager } from '../core/ConfigManager';
import { UIManager } from './ui-manager';
import { EnhancedUIManager } from './enhanced-ui-manager';
import { ScriptManager } from '../core/ScriptManager';
import { MusicPlayerLauncher } from '../music/player-index';
import * as path from 'path';
const packageJson = require('../../package.json');
const { version } = packageJson;

export class CLI {
  private program: Command;
  private interactive: InteractiveMode;
  private scriptRunner: ScriptRunner;
  private uiManager: UIManager;
  private enhancedUIManager: EnhancedUIManager;
  private scriptManager: ScriptManager;
  private configManager: ConfigManager;

  constructor() {
    this.program = new Command();
    this.interactive = new InteractiveMode();
    this.scriptRunner = new ScriptRunner();
    this.uiManager = new UIManager();
    this.enhancedUIManager = new EnhancedUIManager();
    const scriptDirectories = [      path.join(process.cwd(), 'scripts'),      path.join(process.cwd(), 'CLI-Music-Downloader'),      path.join(process.cwd(), 'mobile-tracker'),      path.join(process.cwd(), 'gist_parser'),    ];
    this.scriptManager = new ScriptManager(scriptDirectories);
    this.configManager = new ConfigManager();
    this.setupCommands();
  }

  private setupCommands() {
    this.program
      .name('cli-toolbox')
      .description('Personal CLI Toolbox - A comprehensive toolkit for automation and productivity')
      .version(version, '-v, --version', 'Display version information');

    // Interactive mode (default when no command specified)
    this.program
      .command('interactive', { isDefault: true })
      .description('Start interactive mode')
      .option('-ui, --ui-mode <mode>', 'UI mode (enhanced|blessed|basic)', 'enhanced')
      .action(async (options) => {
        await this.startInteractiveMode(options.uiMode);
      });

    // Direct command execution
    this.program
      .command('run <script>')
      .description('Execute a script or command directly')
      .option('-a, --args <args...>', 'Arguments to pass to the script')
      .option('-e, --env <env>', 'Environment variables (JSON format)')
      .option('-d, --dry-run', 'Show what would be executed without running')
      .action(async (script, options) => {
        await this.scriptRunner.executeScript(script, options);
      });

    // System information
    this.program
      .command('info')
      .description('Display system information')
      .action(() => {
        this.showSystemInfo();
      });

    // List available scripts/commands
    this.program
      .command('list')
      .description('List available scripts and commands')
      .option('-t, --type <type>', 'Filter by type (script|command|all)', 'all')
      .action(async (options) => {
        await this.scriptRunner.listScripts(options.type);
      });

    // Configuration management
    this.program
      .command('config')
      .description('Manage configuration')
      .option('-s, --set <key=value>', 'Set a configuration value')
      .option('-g, --get <key>', 'Get a configuration value')
      .option('-l, --list', 'List all configuration values')
      .action(async (options) => {
        await this.handleConfig(options);
      });

    // Script management
    this.program
      .command('add <script-path>')
      .description('Add a custom script to the toolbox')
      .option('-n, --name <name>', 'Custom name for the script')
      .option('-c, --category <category>', 'Category for the script (setup|utilities|automation|custom)', 'custom')
      .action(async (scriptPath, options) => {
        await this.addScript(scriptPath, options);
      });

    // Script discovery and listing
    this.program
      .command('scripts')
      .description('Manage and list scripts')
      .option('-c, --category <category>', 'Filter by category')
      .option('-r, --refresh', 'Refresh script discovery')
      .option('-m, --metadata <script-name>', 'Show metadata for a specific script')
      .action(async (options) => {
        await this.handleScripts(options);
      });

    // Execute script with new manager
    this.program
      .command('execute <script-name>')
      .description('Execute a script by name using the script manager')
      .option('-a, --args <args...>', 'Arguments to pass to the script')
      .option('-e, --env <env>', 'Environment variables (JSON format)')
      .option('-d, --dry-run', 'Show what would be executed without running')
      .option('-t, --timeout <ms>', 'Execution timeout in milliseconds', '30000')
      .action(async (scriptName, options) => {
        await this.executeScriptByName(scriptName, options);
      });

    // Profile management
    this.program
      .command('profile')
      .description('Manage configuration profiles')
      .option('-c, --create <name>', 'Create a new profile')
      .option('-s, --switch <name>', 'Switch to a profile')
      .option('-l, --list', 'List all profiles')
      .option('-d, --delete <name>', 'Delete a profile')
      .option('-i, --info <name>', 'Show profile information')
      .action(async (options) => {
        await this.handleProfile(options);
      });

    // Alias management
    this.program
      .command('alias')
      .description('Manage command aliases')
      .option('-a, --add <name=command>', 'Add an alias')
      .option('-r, --remove <name>', 'Remove an alias')
      .option('-l, --list', 'List all aliases')
      .option('-g, --get <name>', 'Get alias command')
      .action(async (options) => {
        await this.handleAlias(options);
      });

    // Environment variable management
    this.program
      .command('env')
      .description('Manage environment variables')
      .option('-s, --set <name=value>', 'Set environment variable')
      .option('-g, --get <name>', 'Get environment variable')
      .option('-u, --unset <name>', 'Unset environment variable')
      .option('-l, --list', 'List all environment variables')
      .action(async (options) => {
        await this.handleEnvironment(options);
      });

    // Auto-execution management
    this.program
      .command('auto-exec')
      .description('Manage auto-execution configurations')
      .option('-a, --add <name>', 'Add auto-execution config')
      .option('-r, --remove <name>', 'Remove auto-execution config')
      .option('-l, --list', 'List all auto-execution configs')
      .option('-e, --enable <name>', 'Enable auto-execution config')
      .option('-d, --disable <name>', 'Disable auto-execution config')
      .action(async (options) => {
        await this.handleAutoExecution(options);
      });

    // File Explorer command
    this.program
      .command('explorer')
      .description('Launch the interactive file explorer')
      .option('-p, --path <path>', 'Start in specific directory', process.cwd())
      .option('-s, --show-hidden', 'Show hidden files by default', false)
      .option('-v, --view <mode>', 'View mode (list, grid, tree)', 'list')
      .action(async (options) => {
        const { FileExplorer } = await import('../explorer/core/explorer.js');
        const { ExplorerUI } = await import('../explorer/ui/interface.js');
        
        const explorer = new FileExplorer({
          startPath: options.path,
          showHidden: options.showHidden,
          viewMode: options.view
        });
        
        const ui = new ExplorerUI(explorer);
        await ui.start();
      });

    // File browser command
    this.program
      .command('browse <path>')
      .description('Browse a specific path (local, ftp://, smb://, webdav://, nfs://)')
      .option('-r, --recursive', 'List recursively', false)
      .action(async (targetPath, options) => {
        const { FileExplorer } = await import('../explorer/core/explorer.js');
        const explorer = new FileExplorer();
        await explorer.browse(targetPath, options);
      });

    // File preview command
    this.program
      .command('preview <file>')
      .description('Preview a file')
      .option('-t, --type <type>', 'Force preview type (text, image, hex)', 'auto')
      .action(async (file, options) => {
        const { FilePreview } = await import('../explorer/preview/preview.js');
        const preview = new FilePreview();
        const content = await preview.previewFile(file, options.type);
        console.log(content);
      });

    // Music player command
    this.program
      .command('music')
      .description('Launch the full-featured music player')
      .action(async () => {
        console.log(chalk.cyan('🎵 Launching Music Player...'));
        console.log(chalk.gray('Press Q or Esc to exit the player\n'));
        
        try {
          await MusicPlayerLauncher.launch();
        } catch (error) {
          console.error(chalk.red('❌ Failed to launch music player:'), error);
          process.exit(1);
        }
      });

    // NPM command discovery
    this.program
      .command('npm-commands')
      .description('Show notable npm commands and package.json scripts in the current directory')
      .action(async () => {
        const { showNpmCommands } = await import('./npm-commands');
        await showNpmCommands();
      });

    // Test command for quick validation
    this.program
      .command('hello')
      .description('Say hello - test command')
      .action(() => {
        console.log(chalk.green('🚀 Hello from Personal CLI Toolbox!'));
        console.log(chalk.blue('✨ Your toolbox is ready to use.'));
        console.log(chalk.yellow('💡 Try running "cli-toolbox" to start interactive mode'));
      });
  }

  private async startInteractiveMode(uiMode: string): Promise<void> {
    console.log(chalk.cyan('🎯 Starting Interactive Mode...'));
    
    if (uiMode === 'enhanced') {
      await this.enhancedUIManager.startEnhancedUI();
    } else if (uiMode === 'blessed') {
      await this.uiManager.startBlessedUI();
    } else {
      await this.interactive.start();
    }
  }

  private showSystemInfo(): void {
    console.log(chalk.cyan('📊 System Information:'));
    console.log(`${chalk.bold('Platform:')} ${process.platform}`);
    console.log(`${chalk.bold('Node.js Version:')} ${process.version}`);
    console.log(`${chalk.bold('Architecture:')} ${process.arch}`);
    console.log(`${chalk.bold('Memory Usage:')} ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`);
    console.log(`${chalk.bold('Working Directory:')} ${process.cwd()}`);
    console.log(`${chalk.bold('CLI Version:')} ${version}`);
  }

  private async handleConfig(options: any): Promise<void> {
    if (options.set) {
      const [key, value] = options.set.split('=');
      this.configManager.set(key, value);
      await this.configManager.save();
      console.log(chalk.green(`✅ Configuration ${key} set to ${value}`));
    } else if (options.get) {
      const value = this.configManager.get(options.get);
      if (value !== undefined) {
        console.log(chalk.cyan(`🔧 ${options.get}: ${value}`));
      } else {
        console.log(chalk.red(`❌ Configuration ${options.get} not found`));
      }
    } else if (options.list) {
      const config = this.configManager.getAll();
      console.log(chalk.cyan('⚙️  Configuration Listing:'));
      console.log(config);
    }
  }

  private async addScript(scriptPath: string, options: any): Promise<void> {
    try {
      console.log(chalk.blue(`📁 Adding script from: ${scriptPath}`));
      
      if (!require('fs').existsSync(scriptPath)) {
        console.error(chalk.red(`❌ Script file not found: ${scriptPath}`));
        return;
      }

      const success = await this.scriptManager.addScript(scriptPath, options.name);
      
      if (success) {
        console.log(chalk.green(`✅ Successfully added script to ${options.category || 'custom'} category`));
        console.log(chalk.cyan(`💡 You can now run it with: cli-toolbox execute ${options.name || require('path').basename(scriptPath, require('path').extname(scriptPath))}`));
      } else {
        console.error(chalk.red('❌ Failed to add script'));
      }
    } catch (error) {
      console.error(chalk.red('❌ Error adding script:'), error instanceof Error ? error.message : error);
    }
  }

  private async handleScripts(options: any): Promise<void> {
    try {
      if (options.metadata) {
        // Show metadata for a specific script
        const metadata = this.scriptManager.getScriptMetadata(options.metadata);
        if (metadata) {
          console.log(chalk.cyan(`📄 Script Metadata: ${metadata.name}`));
          console.log(chalk.gray('─'.repeat(50)));
          console.log(`${chalk.bold('Name:')} ${metadata.name}`);
          console.log(`${chalk.bold('Description:')} ${metadata.description}`);
          console.log(`${chalk.bold('Category:')} ${metadata.category}`);
          console.log(`${chalk.bold('Runtime:')} ${metadata.requirements.runtime}`);
          if (metadata.version) console.log(`${chalk.bold('Version:')} ${metadata.version}`);
          if (metadata.author) console.log(`${chalk.bold('Author:')} ${metadata.author}`);
          if (metadata.created) console.log(`${chalk.bold('Created:')} ${metadata.created.toLocaleDateString()}`);
          if (metadata.lastModified) console.log(`${chalk.bold('Last Modified:')} ${metadata.lastModified.toLocaleDateString()}`);
          if (metadata.tags && metadata.tags.length > 0) {
            console.log(`${chalk.bold('Tags:')} ${metadata.tags.join(', ')}`);
          }
        } else {
          console.error(chalk.red(`❌ Script not found: ${options.metadata}`));
        }
        return;
      }

      // List scripts
      const scripts = await this.scriptManager.listScripts(options.category);
      
      if (scripts.length === 0) {
        console.log(chalk.yellow('📋 No scripts found'));
        return;
      }

      console.log(chalk.cyan(`📋 Available Scripts${options.category ? ` (${options.category})` : ''}: ${scripts.length} found`));
      console.log(chalk.gray('─'.repeat(60)));
      
      // Group by category
      const categorized = await this.scriptManager.getScriptsByCategory();
      
      for (const [category, categoryScripts] of Object.entries(categorized)) {
        if (options.category && category !== options.category) continue;
        
        console.log(chalk.bold.magenta(`\n📁 ${category.toUpperCase()}:`));
        
        for (const script of categoryScripts) {
          const icon = script.executable ? '🚀' : '📄';
          console.log(`  ${icon} ${chalk.green(script.name)}`);
          if (script.description) {
            console.log(`    ${chalk.gray(script.description)}`);
          }
          if (script.path) {
            console.log(`    ${chalk.dim(script.path)}`);
          }
        }
      }
      
      console.log(chalk.gray('\n─'.repeat(60)));
      console.log(chalk.cyan(`💡 Use 'cli-toolbox scripts -m <script-name>' to see detailed metadata`));
      console.log(chalk.cyan(`💡 Use 'cli-toolbox execute <script-name>' to run a script`));
      
    } catch (error) {
      console.error(chalk.red('❌ Error listing scripts:'), error instanceof Error ? error.message : error);
    }
  }

  private async executeScriptByName(scriptName: string, options: any): Promise<void> {
    try {
      // Find the script
      const scripts = await this.scriptManager.listScripts();
      const script = scripts.find(s => s.name === scriptName);
      
      if (!script || !script.path) {
        console.error(chalk.red(`❌ Script not found: ${scriptName}`));
        console.log(chalk.yellow('💡 Use \'cli-toolbox scripts\' to see available scripts'));
        return;
      }

      // Parse environment variables if provided
      let env: Record<string, string> | undefined;
      if (options.env) {
        try {
          env = JSON.parse(options.env);
        } catch {
          console.error(chalk.red('❌ Invalid JSON format for environment variables'));
          return;
        }
      }

      // Execute the script
      const result = await this.scriptManager.executeScript(script.path, {
        args: options.args,
        ...(env && { env }),
        dryRun: options.dryRun,
        timeout: parseInt(options.timeout)
      });

      // Display results
      if (result.success) {
        console.log(chalk.green(`✅ Script executed successfully in ${result.executionTime}ms`));
        if (result.stdout) {
          console.log(chalk.cyan('📤 Output:'));
          console.log(result.stdout);
        }
      } else {
        console.error(chalk.red(`❌ Script execution failed (exit code: ${result.exitCode})`));
        if (result.stderr) {
          console.error(chalk.red('📥 Error output:'));
          console.error(result.stderr);
        }
        if (result.error) {
          console.error(chalk.red('Error details:'), result.error.message);
        }
      }
      
    } catch (error) {
      console.error(chalk.red('❌ Error executing script:'), error instanceof Error ? error.message : error);
    }
  }

  private async handleProfile(options: any): Promise<void> {
    // TODO: Implement profile management
    console.log(chalk.yellow('Profile management not yet implemented'));
    console.log('Options:', options);
  }

  private async handleAlias(options: any): Promise<void> {
    // TODO: Implement alias management
    console.log(chalk.yellow('Alias management not yet implemented'));
    console.log('Options:', options);
  }

  private async handleEnvironment(options: any): Promise<void> {
    // TODO: Implement environment variable management
    console.log(chalk.yellow('Environment variable management not yet implemented'));
    console.log('Options:', options);
  }

  private async handleAutoExecution(options: any): Promise<void> {
    // TODO: Implement auto-execution management
    console.log(chalk.yellow('Auto-execution management not yet implemented'));
    console.log('Options:', options);
  }

  async run(): Promise<void> {
    try {
      // If no arguments provided, start interactive mode
      if (process.argv.length === 2) {
        await this.startInteractiveMode('enhanced');
        return;
      }
      
      await this.program.parseAsync(process.argv);
    } catch (error) {
      console.error(chalk.red('❌ Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  }
}
