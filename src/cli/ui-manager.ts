import blessed from 'blessed';
import chalk from 'chalk';

export class UIManager {
  private screen: blessed.Widgets.Screen | null = null;
  constructor() {
    // ScriptRunner will be instantiated when needed
  }

  async startBlessedUI(): Promise<void> {
    try {
      this.screen = blessed.screen({
        smartCSR: true,
        title: 'CLI Toolbox - Interactive Mode',
        fullUnicode: true,
        cursor: {
          artificial: true,
          shape: 'line',
          blink: true,
          color: 'white'
        }
      });

      await this.createMainInterface();
      
      // Handle screen exit
      this.screen.key(['escape', 'q', 'C-c'], () => {
        this.cleanup();
        process.exit(0);
      });

      this.screen.render();
      
    } catch (error) {
      console.error(chalk.red('❌ Failed to start Blessed UI:'), error);
      // Fallback to basic interactive mode
      const { InteractiveMode } = await import('./interactive');
      const interactive = new InteractiveMode();
      await interactive.start();
    }
  }

  private async createMainInterface(): Promise<void> {
    if (!this.screen) return;

    // Create main container
    const mainBox = blessed.box({
      parent: this.screen,
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      style: {
        bg: 'black',
        fg: 'white'
      }
    });

    // Header
    blessed.box({
      parent: mainBox,
      top: 0,
      left: 0,
      width: '100%',
      height: 3,
      content: '{center}{bold}🚀 CLI Toolbox - Interactive Mode{/bold}{/center}\\n' +
               '{center}Use arrow keys to navigate, Enter to select, Esc/Q to exit{/center}',
      tags: true,
      style: {
        bg: 'blue',
        fg: 'white',
        border: {
          fg: 'cyan'
        }
      },
      border: {
        type: 'line'
      }
    });

    // Main menu
    const menu = blessed.list({
      parent: mainBox,
      top: 3,
      left: 0,
      width: '50%',
      height: '70%',
      label: ' 📋 Main Menu ',
      items: [
        '🚀 Execute Script',
        '📜 List Scripts',
        '⚙️  Configuration',
        '📊 System Information',
        '🔧 Tools & Utilities',
        '❓ Help & Documentation',
        '🚪 Exit'
      ],
      keys: true,
      vi: true,
      mouse: true,
      style: {
        bg: 'black',
        fg: 'white',
        selected: {
          bg: 'blue',
          fg: 'white'
        },
        border: {
          fg: 'cyan'
        },
        label: {
          fg: 'yellow'
        } as any
      },
      border: {
        type: 'line'
      },
      scrollbar: {
        ch: ' '
      } as any
    });

    // Content area
    const contentBox = blessed.box({
      parent: mainBox,
      top: 3,
      left: '50%',
      width: '50%',
      height: '70%',
      label: ' 📄 Content ',
      content: 'Select an option from the menu to get started.\\n\\n' +
               '🎯 Welcome to CLI Toolbox!\\n' +
               '✨ This is a comprehensive personal CLI toolkit\\n' +
               '🚀 Built with TypeScript, Commander.js, and Blessed\\n\\n' +
               '🔧 Features:\\n' +
               '• Interactive command execution\\n' +
               '• Script management and discovery\\n' +
               '• System information display\\n' +
               '• Configuration management\\n' +
               '• Built-in utilities and tools',
      tags: true,
      scrollable: true,
      keys: true,
      vi: true,
      mouse: true,
      style: {
        bg: 'black',
        fg: 'white',
        border: {
          fg: 'cyan'
        },
        label: {
          fg: 'yellow'
        } as any
      },
      border: {
        type: 'line'
      },
      scrollbar: {
        ch: ' '
      } as any
    });

    // Status bar
    const statusBar = blessed.box({
      parent: mainBox,
      bottom: 0,
      left: 0,
      width: '100%',
      height: 3,
      content: `{center}Status: Ready | Version: ${require('../../package.json').version} | Platform: ${process.platform} | Node: ${process.version}{/center}`,
      tags: true,
      style: {
        bg: 'green',
        fg: 'white'
      }
    });

    // Menu selection handler
    menu.on('select', async (item) => {
      const selectedText = item.getText();
      await this.handleMenuSelection(selectedText, contentBox, statusBar);
    });

    // Focus on menu initially
    menu.focus();
  }

  private async handleMenuSelection(
    selection: string, 
    contentBox: blessed.Widgets.BoxElement, 
    statusBar: blessed.Widgets.BoxElement
  ): Promise<void> {
    if (!this.screen) return;

    // Update status
    statusBar.setContent(`{center}Status: Processing "${selection}"...{/center}`);
    this.screen.render();

    try {
      switch (selection) {
        case '🚀 Execute Script':
          await this.showExecuteScriptInterface(contentBox);
          break;
        
        case '📜 List Scripts':
          await this.showScriptsList(contentBox);
          break;
        
        case '⚙️  Configuration':
          this.showConfigurationInterface(contentBox);
          break;
        
        case '📊 System Information':
          this.showSystemInformation(contentBox);
          break;
        
        case '🔧 Tools & Utilities':
          this.showToolsInterface(contentBox);
          break;
        
        case '❓ Help & Documentation':
          this.showHelpInterface(contentBox);
          break;
        
        case '🚪 Exit':
          this.cleanup();
          process.exit(0);
          break;
        
        default:
          contentBox.setContent('Unknown selection. Please try again.');
      }

      // Update status to ready
      statusBar.setContent(`{center}Status: Ready | Version: ${require('../../package.json').version} | Platform: ${process.platform} | Node: ${process.version}{/center}`);
      this.screen.render();

    } catch (error) {
      contentBox.setContent(`{red-fg}❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}{/red-fg}`);
      statusBar.setContent(`{center}{red-fg}Status: Error occurred{/red-fg}{/center}`);
      this.screen.render();
    }
  }

  private async showExecuteScriptInterface(contentBox: blessed.Widgets.BoxElement): Promise<void> {
    const content = `{yellow-fg}{bold}🚀 Execute Script{/bold}{/yellow-fg}\\n\\n` +
                   `{cyan-fg}Options:{/cyan-fg}\\n` +
                   `• Enter command manually\\n` +
                   `• Select from available scripts\\n` +
                   `• Configure execution parameters\\n\\n` +
                   `{gray-fg}Note: Full script execution interface is available\\n` +
                   `in the basic interactive mode. Use 'cli-toolbox --ui-mode basic'\\n` +
                   `for complete script execution capabilities.{/gray-fg}\\n\\n` +
                   `{green-fg}💡 Quick Commands:{/green-fg}\\n` +
                   `• cli-toolbox run <script> - Direct execution\\n` +
                   `• cli-toolbox run <script> --dry-run - Preview mode\\n` +
                   `• cli-toolbox run <script> --args "arg1 arg2" - With arguments`;

    contentBox.setContent(content);
  }

  private async showScriptsList(contentBox: blessed.Widgets.BoxElement): Promise<void> {
    try {
      // Get scripts info
      const scripts = await this.getAllScriptsInfo();
      
      let content = `{yellow-fg}{bold}📜 Available Scripts and Commands{/bold}{/yellow-fg}\\n\\n`;
      
      // Group scripts by type
      const grouped = scripts.reduce((acc, script) => {
        if (!acc[script.type]) acc[script.type] = [];
        acc[script.type].push(script);
        return acc;
      }, {} as Record<string, any[]>);

      for (const [type, scriptList] of Object.entries(grouped)) {
        content += `{cyan-fg}{bold}${type.toUpperCase()}:{/bold}{/cyan-fg}\\n`;
        
        (scriptList as any[]).forEach((script: any) => {
          const icon = this.getScriptIcon(script);
          content += `  ${icon} {white-fg}${script.name}{/white-fg}`;
          if (script.description) {
            content += ` - {gray-fg}${script.description}{/gray-fg}`;
          }
          content += `\\n`;
        });
        
        content += `\\n`;
      }
      
      content += `{green-fg}📊 Total: ${scripts.length} items{/green-fg}`;
      contentBox.setContent(content);
      
    } catch (error) {
      contentBox.setContent(`{red-fg}❌ Error loading scripts: ${error instanceof Error ? error.message : 'Unknown error'}{/red-fg}`);
    }
  }

  private showConfigurationInterface(contentBox: blessed.Widgets.BoxElement): void {
    const content = `{yellow-fg}{bold}⚙️  Configuration Management{/bold}{/yellow-fg}\\n\\n` +
                   `{cyan-fg}Available Options:{/cyan-fg}\\n` +
                   `• View current settings\\n` +
                   `• Update configuration values\\n` +
                   `• Reset to defaults\\n` +
                   `• Export/Import settings\\n\\n` +
                   `{gray-fg}Configuration features coming soon...{/gray-fg}\\n\\n` +
                   `{green-fg}💡 Commands:{/green-fg}\\n` +
                   `• cli-toolbox config --list - View all settings\\n` +
                   `• cli-toolbox config --set key=value - Set value\\n` +
                   `• cli-toolbox config --get key - Get value`;

    contentBox.setContent(content);
  }

  private showSystemInformation(contentBox: blessed.Widgets.BoxElement): void {
    const memory = process.memoryUsage();
    const uptime = process.uptime();
    
    const content = `{yellow-fg}{bold}📊 System Information{/bold}{/yellow-fg}\\n\\n` +
                   `{cyan-fg}Runtime Environment:{/cyan-fg}\\n` +
                   `• Platform: {white-fg}${process.platform}{/white-fg}\\n` +
                   `• Architecture: {white-fg}${process.arch}{/white-fg}\\n` +
                   `• Node.js Version: {white-fg}${process.version}{/white-fg}\\n` +
                   `• CLI Version: {white-fg}${require('../../package.json').version}{/white-fg}\\n\\n` +
                   `{cyan-fg}Process Information:{/cyan-fg}\\n` +
                   `• Process ID: {white-fg}${process.pid}{/white-fg}\\n` +
                   `• Uptime: {white-fg}${Math.floor(uptime / 60)}m ${Math.floor(uptime % 60)}s{/white-fg}\\n` +
                   `• Working Directory: {white-fg}${process.cwd()}{/white-fg}\\n\\n` +
                   `{cyan-fg}Memory Usage:{/cyan-fg}\\n` +
                   `• Heap Used: {white-fg}${Math.round(memory.heapUsed / 1024 / 1024)} MB{/white-fg}\\n` +
                   `• Heap Total: {white-fg}${Math.round(memory.heapTotal / 1024 / 1024)} MB{/white-fg}\\n` +
                   `• External: {white-fg}${Math.round(memory.external / 1024 / 1024)} MB{/white-fg}\\n` +
                   `• RSS: {white-fg}${Math.round(memory.rss / 1024 / 1024)} MB{/white-fg}`;

    contentBox.setContent(content);
  }

  private showToolsInterface(contentBox: blessed.Widgets.BoxElement): void {
    const content = `{yellow-fg}{bold}🔧 Tools & Utilities{/bold}{/yellow-fg}\\n\\n` +
                   `{cyan-fg}Available Tools:{/cyan-fg}\\n` +
                   `• 🌐 Network utilities\\n` +
                   `• 📁 File operations\\n` +
                   `• 🔐 Security tools\\n` +
                   `• 📈 Performance monitoring\\n` +
                   `• 🔄 Process management\\n` +
                   `• 📊 System diagnostics\\n\\n` +
                   `{gray-fg}Additional tools are being developed...{/gray-fg}\\n\\n` +
                   `{green-fg}💡 Coming Soon:{/green-fg}\\n` +
                   `• File system browser\\n` +
                   `• Network connectivity tests\\n` +
                   `• System resource monitor\\n` +
                   `• Log file viewer\\n` +
                   `• Environment variable manager`;

    contentBox.setContent(content);
  }

  private showHelpInterface(contentBox: blessed.Widgets.BoxElement): void {
    const content = `{yellow-fg}{bold}❓ Help & Documentation{/bold}{/yellow-fg}\\n\\n` +
                   `{cyan-fg}Available Commands:{/cyan-fg}\\n` +
                   `• {white-fg}cli-toolbox{/white-fg} - Start interactive mode\\n` +
                   `• {white-fg}cli-toolbox run <script>{/white-fg} - Execute script directly\\n` +
                   `• {white-fg}cli-toolbox list{/white-fg} - List available scripts\\n` +
                   `• {white-fg}cli-toolbox info{/white-fg} - Show system information\\n` +
                   `• {white-fg}cli-toolbox config{/white-fg} - Manage configuration\\n` +
                   `• {white-fg}cli-toolbox --help{/white-fg} - Show command help\\n` +
                   `• {white-fg}cli-toolbox --version{/white-fg} - Show version\\n\\n` +
                   `{cyan-fg}Interactive Mode:{/cyan-fg}\\n` +
                   `• Use arrow keys to navigate\\n` +
                   `• Press Enter to select options\\n` +
                   `• Press Esc or Q to exit\\n` +
                   `• Use mouse for navigation (if supported)\\n\\n` +
                   `{cyan-fg}UI Modes:{/cyan-fg}\\n` +
                   `• {white-fg}cli-toolbox --ui-mode blessed{/white-fg} - Rich UI (default)\\n` +
                   `• {white-fg}cli-toolbox --ui-mode basic{/white-fg} - Basic prompts\\n\\n` +
                   `{green-fg}💡 Tips:{/green-fg}\\n` +
                   `• Scripts are auto-discovered from ./scripts directory\\n` +
                   `• Supports .js, .ts, .py, .sh, .bat, .ps1 files\\n` +
                   `• Use --dry-run to preview commands`;

    contentBox.setContent(content);
  }

  private async getAllScriptsInfo(): Promise<any[]> {
    // This is a simplified version for UI display
    // In a real implementation, you'd want to get this from ScriptRunner
    return [
      { name: 'npm', type: 'command', description: 'Node Package Manager' },
      { name: 'git', type: 'command', description: 'Git version control' },
      { name: 'node', type: 'command', description: 'Node.js runtime' },
      { name: 'ls', type: 'command', description: 'List directory contents' },
      { name: 'cd', type: 'command', description: 'Change directory' },
      { name: 'echo', type: 'command', description: 'Display text' },
      // Add more as needed
    ];
  }

  private getScriptIcon(script: any): string {
    switch (script.type) {
      case 'command': return '⚡';
      case 'script': return '📜';
      case 'builtin': return '🔧';
      default: return '📄';
    }
  }

  private cleanup(): void {
    if (this.screen) {
      this.screen.destroy();
      this.screen = null;
    }
  }
}
