import inquirer from 'inquirer';
import chalk from 'chalk';
import { ScriptRunner } from './script-runner';
import { ExternalToolsInteractive } from '../integrations/external-tools-interactive';
import { MusicPlayerLauncher } from '../music/player-index';

export interface InteractiveChoice {
  name: string;
  value: string;
  description?: string;
}

export class InteractiveMode {
  private scriptRunner: ScriptRunner;
  private isRunning: boolean = false;
  private externalTools: ExternalToolsInteractive;

  constructor() {
    this.scriptRunner = new ScriptRunner();
    this.externalTools = new ExternalToolsInteractive();
  }

  async start(): Promise<void> {
    this.isRunning = true;
    
    console.log(chalk.cyan('🎯 Welcome to CLI Toolbox Interactive Mode!'));
    console.log(chalk.gray('Use arrow keys to navigate, Enter to select, and Ctrl+C to exit\n'));

    while (this.isRunning) {
      try {
        await this.showMainMenu();
      } catch (error) {
        if (error instanceof Error && error.message.includes('User force closed')) {
          console.log(chalk.yellow('\n👋 Goodbye!'));
          break;
        }
        console.error(chalk.red('❌ Error:'), error);
      }
    }
  }

  private async showMainMenu(): Promise<void> {
    const choices: InteractiveChoice[] = [
      { name: '🚀 Execute Script', value: 'execute', description: 'Run a script or command' },
      { name: '📋 List Scripts', value: 'list', description: 'View available scripts' },
      { name: '🎵 Music Player', value: 'music', description: 'Launch full-featured music player' },
      { name: '⚙️  Configuration', value: 'config', description: 'Manage settings' },
      { name: '📊 System Info', value: 'info', description: 'Display system information' },
      { name: '🔧 Tools', value: 'tools', description: 'Additional utilities' },
      { name: '❓ Help', value: 'help', description: 'Show help information' },
      { name: '🚪 Exit', value: 'exit', description: 'Exit interactive mode' }
    ];

    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices: choices.map(choice => ({
          name: `${choice.name} - ${chalk.gray(choice.description || '')}`,
          value: choice.value
        })),
        pageSize: 10
      }
    ]);

    await this.handleAction(action);
  }

  private async handleAction(action: string): Promise<void> {
    switch (action) {
      case 'execute':
        await this.executeScriptFlow();
        break;
      case 'list':
        await this.listScriptsFlow();
        break;
      case 'config':
        await this.configurationFlow();
        break;
      case 'info':
        await this.showSystemInfo();
        break;
      case 'music':
        await this.launchMusicPlayer();
        break;
      case 'tools':
        await this.toolsFlow();
        break;
      case 'help':
        await this.showHelp();
        break;
      case 'exit':
        this.isRunning = false;
        console.log(chalk.yellow('👋 Goodbye!'));
        break;
      default:
        console.log(chalk.red('❌ Unknown action'));
    }
  }

  private async executeScriptFlow(): Promise<void> {
    console.log(chalk.cyan('\n🚀 Script Execution'));
    
    const { scriptType } = await inquirer.prompt([
      {
        type: 'list',
        name: 'scriptType',
        message: 'How would you like to execute a script?',
        choices: [
          { name: 'Enter command manually', value: 'manual' },
          { name: 'Select from available scripts', value: 'select' },
          { name: 'Back to main menu', value: 'back' }
        ]
      }
    ]);

    if (scriptType === 'back') return;

    if (scriptType === 'manual') {
      const { command } = await inquirer.prompt([
        {
          type: 'input',
          name: 'command',
          message: 'Enter the command or script to execute:',
          validate: (input) => input.trim() !== '' || 'Please enter a command'
        }
      ]);

      const { args } = await inquirer.prompt([
        {
          type: 'input',
          name: 'args',
          message: 'Enter arguments (optional):',
          default: ''
        }
      ]);

      const { dryRun } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'dryRun',
          message: 'Dry run? (show what would be executed without running)',
          default: false
        }
      ]);

      const options = {
        args: args.split(' ').filter((arg: string) => arg.trim() !== ''),
        dryRun
      };

      await this.scriptRunner.executeScript(command, options);
    } else {
      // Select from available scripts
      await this.scriptRunner.listScripts('all');
      console.log(chalk.yellow('\n💡 Script selection from list coming soon...'));
    }

    await this.pressEnterToContinue();
  }

  private async listScriptsFlow(): Promise<void> {
    console.log(chalk.cyan('\n📋 Available Scripts'));
    
    const { filterType } = await inquirer.prompt([
      {
        type: 'list',
        name: 'filterType',
        message: 'Filter by type:',
        choices: [
          { name: 'All scripts and commands', value: 'all' },
          { name: 'Scripts only', value: 'script' },
          { name: 'Commands only', value: 'command' }
        ]
      }
    ]);

    await this.scriptRunner.listScripts(filterType);
    await this.pressEnterToContinue();
  }

  private async configurationFlow(): Promise<void> {
    console.log(chalk.cyan('\n⚙️  Configuration Management'));
    
    const { configAction } = await inquirer.prompt([
      {
        type: 'list',
        name: 'configAction',
        message: 'What would you like to do?',
        choices: [
          { name: 'View all settings', value: 'list' },
          { name: 'Set a value', value: 'set' },
          { name: 'Get a value', value: 'get' },
          { name: 'Reset to defaults', value: 'reset' },
          { name: 'Back to main menu', value: 'back' }
        ]
      }
    ]);

    if (configAction === 'back') return;

    console.log(chalk.yellow('⚙️  Configuration management coming soon...'));
    await this.pressEnterToContinue();
  }

  private async showSystemInfo(): Promise<void> {
    console.log(chalk.cyan('\n📊 System Information'));
    console.log(`${chalk.bold('Platform:')} ${process.platform}`);
    console.log(`${chalk.bold('Node.js Version:')} ${process.version}`);
    console.log(`${chalk.bold('Architecture:')} ${process.arch}`);
    console.log(`${chalk.bold('Memory Usage:')} ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`);
    console.log(`${chalk.bold('Working Directory:')} ${process.cwd()}`);
    console.log(`${chalk.bold('Environment:')} ${process.env['NODE_ENV'] || 'development'}`);
    
    await this.pressEnterToContinue();
  }

  private async toolsFlow(): Promise<void> {
    console.log(chalk.cyan('\n🔧 Additional Tools'));
    
    const tools = this.externalTools.getTools();
    const choices = Array.from(tools.entries()).map(([key, tool]) => ({
      name: `${tool.icon} ${tool.name} - ${chalk.gray(tool.description)}`,
      value: key
    }));
    choices.push({ name: '🔙 Back to main menu', value: 'back' });
    
    const { tool } = await inquirer.prompt([
      {
        type: 'list',
        name: 'tool',
        message: 'Select a tool:',
        choices
      }
    ]);

    if (tool === 'back') return;

    const selectedTool = tools.get(tool);
    if (selectedTool) {
      console.log(chalk.cyan(`\n${selectedTool.icon} Running ${selectedTool.name}...\n`));
      
      try {
        // Create a simple output callback for console mode
        const outputCallback = (text: string) => {
          console.log(text);
        };
        
        await selectedTool.handler(outputCallback);
      } catch (error) {
        console.error(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
      }
    }
    
    await this.pressEnterToContinue();
  }

  private async showHelp(): Promise<void> {
    console.log(chalk.cyan('\n❓ Help Information'));
    console.log(chalk.bold('Available Commands:'));
    console.log('• cli-toolbox - Start interactive mode');
    console.log('• cli-toolbox run <script> - Execute a script directly');
    console.log('• cli-toolbox list - List available scripts');
    console.log('• cli-toolbox info - Show system information');
    console.log('• cli-toolbox config - Manage configuration');
    console.log('• cli-toolbox hello - Test command');
    console.log('• cli-toolbox --help - Show command help');
    console.log('• cli-toolbox --version - Show version');
    
    console.log(chalk.bold('\nInteractive Mode:'));
    console.log('• Use arrow keys to navigate menus');
    console.log('• Press Enter to select an option');
    console.log('• Press Ctrl+C to exit at any time');
    
    await this.pressEnterToContinue();
  }

  private async pressEnterToContinue(): Promise<void> {
    await inquirer.prompt([
      {
        type: 'input',
        name: 'continue',
        message: 'Press Enter to continue...',
        transformer: () => ''
      }
    ]);
  }

  private async launchMusicPlayer(): Promise<void> {
    console.log(chalk.cyan('\n🎵 Launching Music Player...'));
    console.log(chalk.gray('Press Q or Esc to return to the main menu\n'));
    
    try {
      // The music player will take over the terminal
      await MusicPlayerLauncher.launch();
    } catch (error) {
      console.error(chalk.red('❌ Failed to launch music player:'), error);
      await this.pressEnterToContinue();
    }
  }

  stop(): void {
    this.isRunning = false;
  }
}
