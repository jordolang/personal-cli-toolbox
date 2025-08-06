import blessed from 'blessed';
import contrib from 'blessed-contrib';
import chalk from 'chalk';
import hljs from 'highlight.js';
import { ScriptMetadata, ScriptExecutionResult } from '../types/index';
import { ExternalToolsIntegration } from '../integrations/external-tools';

export class EnhancedUIManager {
  private screen: blessed.Widgets.Screen | null = null;
  private currentScripts: ScriptMetadata[] = [];
  private selectedScript: ScriptMetadata | null = null;
  private searchTerm = '';
  private externalTools: ExternalToolsIntegration;

  constructor() {
    // ScriptManager will be initialized when needed
    this.externalTools = new ExternalToolsIntegration();
  }

  async startEnhancedUI(): Promise<void> {
    try {
      this.screen = blessed.screen({
        smartCSR: true,
        title: 'CLI Toolbox - Enhanced Terminal Interface',
        fullUnicode: true,
        cursor: {
          artificial: true,
          shape: 'line',
          blink: true,
          color: 'white'
        },
        dockBorders: true
      });

      await this.createEnhancedInterface();
      
      // Global keybindings
      this.screen.key(['escape', 'q', 'C-c'], () => {
        this.cleanup();
        process.exit(0);
      });

      this.screen.key(['tab'], () => {
        this.focusNext();
      });

      this.screen.key(['S-tab'], () => {
        this.focusPrevious();
      });

      this.screen.render();
      
    } catch (error) {
      console.error(chalk.red('❌ Failed to start Enhanced UI:'), error);
      process.exit(1);
    }
  }

  private async createEnhancedInterface(): Promise<void> {
    if (!this.screen) return;

    // Create grid layout
    const grid = new contrib.grid({
      rows: 12,
      cols: 12,
      screen: this.screen
    });

    // Header with title and stats
    grid.set(0, 0, 1, 12, blessed.box, {
      content: '{center}{bold}🚀 CLI Toolbox - Enhanced Terminal Interface{/bold}{/center}',
      tags: true,
      style: {
        bg: '#1a1a1a',
        fg: '#00d4aa',
        border: {
          fg: '#00d4aa'
        }
      },
      border: {
        type: 'line'
      }
    });

    // Category navigation menu
    const categoryMenu = grid.set(1, 0, 4, 3, blessed.list, {
      label: ' 📂 Categories ',
      items: [
        '🏠 Dashboard',
        '📁 File Explorer',
        '🎵 Music Player',
        '📜 Scripts',
        '🧰 External Tools',
        '🔍 Search',
        '⚙️ Config',
        '📊 System',
        '❓ Help'
      ],
      keys: true,
      vi: true,
      mouse: true,
      style: {
        bg: '#1a1a1a',
        fg: '#ffffff',
        selected: {
          bg: '#00d4aa',
          fg: '#000000'
        },
        border: {
          fg: '#00d4aa'
        },
        label: {
          fg: '#ffaa00'
        }
      },
      border: {
        type: 'line'
      },
      scrollbar: {
        ch: ' ',
        track: {
          bg: '#333333'
        },
        style: {
          inverse: true
        }
      }
    });

    // Script list/table
    const scriptTable = grid.set(1, 3, 4, 5, contrib.table, {
      keys: true,
      fg: 'white',
      interactive: true,
      label: ' 📋 Scripts ',
      columnSpacing: 2,
      columnWidth: [20, 30, 15, 15],
      style: {
        bg: '#1a1a1a',
        border: {
          fg: '#00d4aa'
        },
        label: {
          fg: '#ffaa00'
        }
      },
      border: {
        type: 'line'
      }
    });

    // Script preview pane
    const previewBox = grid.set(1, 8, 4, 4, blessed.box, {
      label: ' 👀 Preview ',
      content: 'Select a script to view details...',
      tags: true,
      scrollable: true,
      keys: true,
      vi: true,
      mouse: true,
      style: {
        bg: '#1a1a1a',
        fg: '#ffffff',
        border: {
          fg: '#00d4aa'
        },
        label: {
          fg: '#ffaa00'
        }
      },
      border: {
        type: 'line'
      },
      scrollbar: {
        ch: ' ',
        track: {
          bg: '#333333'
        },
        style: {
          inverse: true
        }
      }
    });

    // Search input
    const searchBox = grid.set(5, 0, 1, 12, blessed.textbox, {
      label: ' 🔍 Search ',
      inputOnFocus: true,
      keys: true,
      mouse: true,
      style: {
        bg: '#1a1a1a',
        fg: '#ffffff',
        border: {
          fg: '#00d4aa'
        },
        label: {
          fg: '#ffaa00'
        }
      },
      border: {
        type: 'line'
      }
    });

    // Progress indicators
    const progressBar = grid.set(6, 0, 1, 8, contrib.gauge, {
      label: ' ⏳ Progress ',
      percent: 0,
      stroke: '#00d4aa',
      fill: '#ffffff',
      style: {
        bg: '#1a1a1a',
        border: {
          fg: '#00d4aa'
        },
        label: {
          fg: '#ffaa00'
        }
      },
      border: {
        type: 'line'
      }
    });

    // Status indicator
    const statusBox = grid.set(6, 8, 1, 4, blessed.box, {
      label: ' 📊 Status ',
      content: '{center}Ready{/center}',
      tags: true,
      style: {
        bg: '#1a1a1a',
        fg: '#00d4aa',
        border: {
          fg: '#00d4aa'
        },
        label: {
          fg: '#ffaa00'
        }
      },
      border: {
        type: 'line'
      }
    });

    // Output display with syntax highlighting
    const outputBox = grid.set(7, 0, 4, 12, blessed.box, {
      label: ' 📄 Output ',
      content: 'Script output will appear here...',
      tags: true,
      scrollable: true,
      keys: true,
      vi: true,
      mouse: true,
      style: {
        bg: '#1a1a1a',
        fg: '#ffffff',
        border: {
          fg: '#00d4aa'
        },
        label: {
          fg: '#ffaa00'
        }
      },
      border: {
        type: 'line'
      },
      scrollbar: {
        ch: ' ',
        track: {
          bg: '#333333'
        },
        style: {
          inverse: true
        }
      }
    });

    // Footer with keybindings
    grid.set(11, 0, 1, 12, blessed.box, {
      content: '{center}Tab: Next | Shift+Tab: Previous | Enter: Select | Esc/Q: Exit | /: Search{/center}',
      tags: true,
      style: {
        bg: '#333333',
        fg: '#ffffff'
      }
    });

    // Event handlers
    categoryMenu.on('select', async (item: any) => {
      const selectedText = item.getText();
      await this.handleCategorySelection(selectedText, scriptTable, previewBox, outputBox, statusBox, progressBar);
    });

    scriptTable.on('select', (item: any) => {
      this.handleScriptSelection(item, previewBox);
    });

    searchBox.on('submit', (text: any) => {
      this.searchTerm = text;
      this.performSearch(scriptTable, statusBox);
    });

    // Initialize with dashboard
    await this.loadDashboard(scriptTable, outputBox, statusBox);
    
    // Load scripts
    await this.loadScripts();
    
    // Focus on category menu initially
    categoryMenu.focus();
  }

  private async handleCategorySelection(
    category: string,
    scriptTable: contrib.Widgets.TableElement,
    _previewBox: blessed.Widgets.BoxElement,
    outputBox: blessed.Widgets.BoxElement,
    statusBox: blessed.Widgets.BoxElement,
    progressBar: contrib.Widgets.GaugeElement
  ): Promise<void> {
    if (!this.screen) return;

    statusBox.setContent('{center}Loading...{/center}');
    this.screen.render();

    try {
      switch (category) {
        case '🏠 Dashboard':
          await this.loadDashboard(scriptTable, outputBox, statusBox);
          break;
        
        case '📁 File Explorer':
          await this.launchFileExplorer(outputBox, statusBox);
          break;
        
        case '🎵 Music Player':
          await this.launchMusicPlayer(outputBox, statusBox);
          break;
        
        case '🚀 Execute':
          await this.showExecuteInterface(outputBox, progressBar, statusBox);
          break;
        
        case '📜 Scripts':
          await this.loadScriptsByCategory(scriptTable, 'all');
          break;
        
        case '🧰 External Tools':
          await this.showExternalTools(scriptTable, outputBox, progressBar, statusBox);
          break;
        
        case '🔍 Search':
          this.showSearchInterface(scriptTable, outputBox, statusBox);
          break;
        
        case '⚙️ Config':
          this.showConfigInterface(outputBox);
          break;
        
        case '📊 System':
          await this.showSystemInfo(outputBox);
          break;
        
        case '❓ Help':
          this.showHelpInterface(outputBox);
          break;
      }

      statusBox.setContent('{center}Ready{/center}');
      this.screen.render();

    } catch (error) {
      statusBox.setContent('{center}{red-fg}Error{/red-fg}{/center}');
      outputBox.setContent(`{red-fg}❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}{/red-fg}`);
      this.screen.render();
    }
  }

  private async loadDashboard(
    scriptTable: contrib.Widgets.TableElement,
    outputBox: blessed.Widgets.BoxElement,
    _statusBox: blessed.Widgets.BoxElement
  ): Promise<void> {
    const scripts = await this.getAllScripts();
    
    // Dashboard stats
    const categories = [...new Set(scripts.map(s => s.category))];
    const recentScripts = scripts.slice(0, 5);
    
    const dashboardData = {
      headers: ['Metric', 'Value'],
      data: [
        ['Total Scripts', scripts.length.toString()],
        ['Categories', categories.length.toString()],
        ['Recent Scripts', recentScripts.length.toString()],
        ['Status', 'Ready']
      ]
    };

    scriptTable.setData(dashboardData);

    const welcomeContent = `{center}{bold}{#00d4aa-fg}🚀 Welcome to CLI Toolbox{/}{/bold}{/center}

{#ffaa00-fg}📊 Dashboard Overview{/}
────────────────────────────────────────────────────────────

• Total Scripts: {bold}${scripts.length}{/bold}
• Categories: {bold}${categories.join(', ')}{/bold}
• Platform: {bold}${process.platform}{/bold}
• Node Version: {bold}${process.version}{/bold}

{#ffaa00-fg}🎯 Quick Actions{/}
────────────────────────────────────────────────────────────

• Use the category menu to navigate
• Search for scripts using the search box
• View script details in the preview pane
• Execute scripts with real-time progress

{#00d4aa-fg}Ready to boost your productivity!{/}`;

    outputBox.setContent(welcomeContent);
  }

  private async loadScriptsByCategory(
    scriptTable: contrib.Widgets.TableElement,
    category: string
  ): Promise<void> {
    const scripts = await this.getAllScripts();
    let filteredScripts = scripts;

    if (category !== 'all') {
      filteredScripts = scripts.filter(s => s.category === category);
    }

    const tableData = {
      headers: ['Name', 'Description', 'Category', 'Runtime'],
      data: filteredScripts.map(script => [
        script.name,
        script.description.substring(0, 30) + (script.description.length > 30 ? '...' : ''),
        script.category,
        script.requirements.runtime
      ])
    };

    scriptTable.setData(tableData);
    this.currentScripts = filteredScripts;
  }

  private handleScriptSelection(
    item: any,
    previewBox: blessed.Widgets.BoxElement
  ): void {
    if (!this.currentScripts.length) return;

    const selectedIndex = typeof item === 'number' ? item : 0;
    const script = this.currentScripts[selectedIndex];
    
    if (!script) return;

    this.selectedScript = script;

    const previewContent = `{#ffaa00-fg}{bold}📋 ${script.name}{/bold}{/}

{#00d4aa-fg}Description:{/}
${script.description}

{#00d4aa-fg}Category:{/} ${script.category}
{#00d4aa-fg}Runtime:{/} ${script.requirements.runtime}
{#00d4aa-fg}Version:{/} ${script.version || 'N/A'}
{#00d4aa-fg}Author:{/} ${script.author || 'Unknown'}

{#ffaa00-fg}Requirements:{/}
• Runtime: ${script.requirements.runtime}
• Version: ${script.requirements.version || 'Any'}
• Dependencies: ${script.requirements.dependencies?.join(', ') || 'None'}

{#ffaa00-fg}Parameters:{/}
${script.parameters?.map(p => `• ${p.name} (${p.type}): ${p.description}`).join('\n') || 'None'}

{#ffaa00-fg}Examples:{/}
${script.examples?.map(e => `• ${e.title}: ${e.command}`).join('\n') || 'None'}

{#00d4aa-fg}Press Enter to execute this script{/}`;

    previewBox.setContent(previewContent);
  }

  private async showExecuteInterface(
    outputBox: blessed.Widgets.BoxElement,
    progressBar: contrib.Widgets.GaugeElement,
    statusBox: blessed.Widgets.BoxElement
  ): Promise<void> {
    if (!this.selectedScript) {
      outputBox.setContent('{red-fg}Please select a script first{/red-fg}');
      return;
    }

    statusBox.setContent('{center}{yellow-fg}Executing...{/yellow-fg}{/center}');
    progressBar.setPercent(0);
    
    try {
      // Simulate execution with progress
      const steps = 5;
      for (let i = 0; i < steps; i++) {
        await this.sleep(500);
        progressBar.setPercent(((i + 1) / steps) * 100);
        this.screen?.render();
      }

      // Execute the script
      const result = await this.executeScript(this.selectedScript);
      
      // Display result with syntax highlighting
      const highlightedOutput = this.highlightOutput(result.stdout, 'bash');
      
      outputBox.setContent(`{#00d4aa-fg}✅ Execution completed in ${result.executionTime}ms{/}

{#ffaa00-fg}Output:{/}
${highlightedOutput}

{#ffaa00-fg}Exit Code:{/} ${result.exitCode}
{#ffaa00-fg}Success:{/} ${result.success ? 'Yes' : 'No'}`);

      statusBox.setContent('{center}{green-fg}Complete{/green-fg}{/center}');
      
    } catch (error) {
      outputBox.setContent(`{red-fg}❌ Execution failed: ${error instanceof Error ? error.message : 'Unknown error'}{/red-fg}`);
      statusBox.setContent('{center}{red-fg}Failed{/red-fg}{/center}');
    }
  }

  private showSearchInterface(
    _scriptTable: contrib.Widgets.TableElement,
    outputBox: blessed.Widgets.BoxElement,
    _statusBox: blessed.Widgets.BoxElement
  ): void {
    outputBox.setContent(`{#ffaa00-fg}🔍 Search Scripts{/}

Use the search box above to find scripts by:
• Name
• Description
• Category
• Tags
• Requirements

{#00d4aa-fg}Search Tips:{/}
• Use partial matches
• Search is case-insensitive
• Multiple words are AND matched
• Use quotes for exact phrases

{#00d4aa-fg}Current search:{/} ${this.searchTerm || 'None'}`);
  }

  private performSearch(
    scriptTable: contrib.Widgets.TableElement,
    statusBox: blessed.Widgets.BoxElement
  ): void {
    if (!this.searchTerm.trim()) {
      this.loadScriptsByCategory(scriptTable, 'all');
      return;
    }

    const filteredScripts = this.currentScripts.filter(script => {
      const searchLower = this.searchTerm.toLowerCase();
      return (
        script.name.toLowerCase().includes(searchLower) ||
        script.description.toLowerCase().includes(searchLower) ||
        script.category.toLowerCase().includes(searchLower) ||
        script.tags?.some(tag => tag.toLowerCase().includes(searchLower))
      );
    });

    const tableData = {
      headers: ['Name', 'Description', 'Category', 'Runtime'],
      data: filteredScripts.map(script => [
        script.name,
        script.description.substring(0, 30) + (script.description.length > 30 ? '...' : ''),
        script.category,
        script.requirements.runtime
      ])
    };

    scriptTable.setData(tableData);
    statusBox.setContent(`{center}Found ${filteredScripts.length} results{/center}`);
  }

  private showConfigInterface(outputBox: blessed.Widgets.BoxElement): void {
    outputBox.setContent(`{#ffaa00-fg}⚙️ Configuration{/}

{#00d4aa-fg}Current Settings:{/}
• Scripts Directory: ./scripts
• UI Theme: Enhanced Dark
• Default Timeout: 30s
• Auto-discover: Enabled
• Logging: Enabled

{#00d4aa-fg}Available Actions:{/}
• View current configuration
• Update settings
• Reset to defaults
• Export/Import configuration

{#00d4aa-fg}Configuration file:{/} ~/.cli-toolbox/config.json`);
  }

  private async showSystemInfo(outputBox: blessed.Widgets.BoxElement): Promise<void> {
    const memory = process.memoryUsage();
    const uptime = process.uptime();
    
    const systemInfo = `{#ffaa00-fg}📊 System Information{/}

{#00d4aa-fg}Runtime Environment:{/}
• Platform: ${process.platform}
• Architecture: ${process.arch}
• Node.js: ${process.version}
• CLI Version: ${require('../../package.json').version}

{#00d4aa-fg}Process Information:{/}
• PID: ${process.pid}
• Uptime: ${Math.floor(uptime / 60)}m ${Math.floor(uptime % 60)}s
• Working Directory: ${process.cwd()}

{#00d4aa-fg}Memory Usage:{/}
• Heap Used: ${Math.round(memory.heapUsed / 1024 / 1024)} MB
• Heap Total: ${Math.round(memory.heapTotal / 1024 / 1024)} MB
• External: ${Math.round(memory.external / 1024 / 1024)} MB
• RSS: ${Math.round(memory.rss / 1024 / 1024)} MB

{#00d4aa-fg}Environment Variables:{/}
• HOME: ${process.env['HOME'] || process.env['USERPROFILE']}
• PATH: ${process.env['PATH']?.split(';').slice(0, 3).join(';')}...
• NODE_ENV: ${process.env['NODE_ENV'] || 'development'}`;

    outputBox.setContent(systemInfo);
  }

  private async showExternalTools(
    scriptTable: contrib.Widgets.TableElement,
    outputBox: blessed.Widgets.BoxElement,
    progressBar: contrib.Widgets.GaugeElement,
    statusBox: blessed.Widgets.BoxElement
  ): Promise<void> {
    if (!this.screen) return;

    const tools = this.externalTools.getTools();
    
    const tableData = {
      headers: ['Tool', 'Description', 'Category', 'Action'],
      data: Array.from(tools.entries()).map(([, tool]) => [
        `${tool.icon} ${tool.name}`,
        tool.description,
        tool.category,
        'Press Enter to run'
      ])
    };

    scriptTable.setData(tableData);

    // Store tool keys for selection
    const toolKeys = Array.from(tools.keys());

    // Handle tool selection
    scriptTable.removeAllListeners('select');
    scriptTable.on('select', async (_item: any, index?: number) => {
      const selectedIndex = index ?? 0;
      const selectedToolKey = toolKeys[selectedIndex];
      const selectedTool = selectedToolKey ? tools.get(selectedToolKey) : undefined;

      if (selectedTool && this.screen) {
        statusBox.setContent('{center}Running tool...{/center}');
        outputBox.setContent('');
        progressBar.setPercent(0);
        this.screen.render();

        try {
          await selectedTool.handler(this.screen, (text: string) => {
            const currentContent = outputBox.getContent() || '';
            outputBox.setContent(currentContent + '\n' + text);
            this.screen?.render();
          });
          
          statusBox.setContent('{center}Tool completed{/center}');
        } catch (error) {
          statusBox.setContent('{center}{red-fg}Tool failed{/red-fg}{/center}');
          outputBox.setContent(`{red-fg}❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}{/red-fg}`);
        }
        
        this.screen.render();
      }
    });

    outputBox.setContent(`{#ffaa00-fg}🧰 External Tools{/}

Available tools to enhance your productivity:

{#00d4aa-fg}🎵 CLI Music Downloader{/}
Download music by providing artist and song name

{#00d4aa-fg}📱 Mobile Tracker{/}
Track phone numbers with automatic formatting

{#00d4aa-fg}🔓 Device Unlock Toolkit{/}
Device unlocking utilities with CLI and GUI modes

{#00d4aa-fg}📝 Gist Parser{/}
Parse and execute GitHub gists

Select a tool from the table and press Enter to run it.`);
  }

  private showHelpInterface(outputBox: blessed.Widgets.BoxElement): void {
    outputBox.setContent(`{#ffaa00-fg}❓ Help & Documentation{/}

{#00d4aa-fg}Navigation:{/}
• Tab / Shift+Tab: Navigate between panels
• Arrow Keys: Move within panels
• Enter: Select/Execute
• Esc/Q: Exit application
• /: Focus search box

{#00d4aa-fg}Categories:{/}
• Dashboard: Overview and stats
• Execute: Run selected scripts
• Scripts: Browse all scripts
• External Tools: Access integrated CLI tools
• Search: Find scripts by various criteria
• Config: Manage settings
• System: View system information

{#00d4aa-fg}Script Management:{/}
• Scripts are auto-discovered from ./scripts
• Supported types: .js, .ts, .py, .sh, .bat, .ps1
• Metadata is parsed from script comments
• Preview shows requirements and examples

{#00d4aa-fg}Execution:{/}
• Real-time progress indicators
• Syntax-highlighted output
• Error handling and reporting
• Execution time tracking

{#00d4aa-fg}Tips:{/}
• Use search to quickly find scripts
• Check preview before execution
• Monitor progress during execution
• Review output for debugging`);
  }

  private highlightOutput(output: string, language: string): string {
    try {
      const highlighted = hljs.highlight(output, { language }).value;
      return highlighted;
    } catch {
      return output;
    }
  }

  private async getAllScripts(): Promise<ScriptMetadata[]> {
    // Mock script data for demonstration
    return [
      {
        name: 'system-info',
        description: 'Display comprehensive system information',
        category: 'utilities',
        requirements: { runtime: 'node', version: '>=16.0.0' },
        parameters: [],
        examples: [
          {
            title: 'Basic usage',
            description: 'Run system info script',
            command: 'node scripts/system-info.js'
          }
        ],
        tags: ['system', 'info', 'diagnostics']
      },
      {
        name: 'disk-usage',
        description: 'Show disk usage information for all drives',
        category: 'utilities',
        requirements: { runtime: 'python', version: '>=3.6' },
        parameters: [],
        examples: [
          {
            title: 'Check disk usage',
            description: 'Display disk usage with visual bars',
            command: 'python scripts/disk-usage.py'
          }
        ],
        tags: ['disk', 'storage', 'usage']
      }
    ];
  }

  private async executeScript(script: ScriptMetadata): Promise<ScriptExecutionResult> {
    // Mock execution for demonstration
    return {
      success: true,
      exitCode: 0,
      stdout: `Executing ${script.name}...\nSystem information gathered successfully!\nProcess completed.`,
      stderr: '',
      executionTime: 1500,
      metadata: script,
      startTime: new Date(),
      endTime: new Date()
    };
  }

  private async loadScripts(): Promise<void> {
    this.currentScripts = await this.getAllScripts();
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private focusNext(): void {
    if (!this.screen) return;
    this.screen.focusNext();
  }

  private focusPrevious(): void {
    if (!this.screen) return;
    this.screen.focusPrevious();
  }

  private cleanup(): void {
    if (this.screen) {
      this.screen.destroy();
      this.screen = null;
    }
  }

  private async launchFileExplorer(
    outputBox: blessed.Widgets.BoxElement,
    statusBox: blessed.Widgets.BoxElement
  ): Promise<void> {
    if (!this.screen) return;

    outputBox.setContent('{center}{#00d4aa-fg}📁 Launching File Explorer...{/}{/center}');
    statusBox.setContent('{center}Starting Explorer...{/center}');
    this.screen.render();

    try {
      // Destroy current screen to allow file explorer to take over
      this.cleanup();
      
      // Launch the file explorer
      const { FileExplorer } = await import('../explorer/core/explorer');
      const { ExplorerUI } = await import('../explorer/ui/interface');
      
      const explorer = new FileExplorer({
        startPath: process.cwd(),
        showHidden: false,
        viewMode: 'list'
      });
      
      const ui = new ExplorerUI(explorer);
      await ui.start();
      
    } catch (error) {
      // Re-create screen if explorer fails
      this.screen = blessed.screen({
        smartCSR: true,
        title: 'CLI Toolbox - Enhanced Terminal Interface',
        fullUnicode: true
      });
      
      outputBox.setContent(`{red-fg}❌ Failed to launch File Explorer: ${error instanceof Error ? error.message : 'Unknown error'}{/red-fg}`);
      statusBox.setContent('{center}{red-fg}Failed{/red-fg}{/center}');
      this.screen.render();
    }
  }

  private async launchMusicPlayer(
    outputBox: blessed.Widgets.BoxElement,
    statusBox: blessed.Widgets.BoxElement
  ): Promise<void> {
    if (!this.screen) return;

    outputBox.setContent('{center}{#00d4aa-fg}🎵 Launching Music Player...{/}{/center}');
    statusBox.setContent('{center}Starting Player...{/center}');
    this.screen.render();

    try {
      // Destroy current screen to allow music player to take over
      this.cleanup();
      
      // Launch the music player
      const { MusicPlayerLauncher } = await import('../music/player-index');
      await MusicPlayerLauncher.launch();
      
    } catch (error) {
      // Re-create screen if player fails
      this.screen = blessed.screen({
        smartCSR: true,
        title: 'CLI Toolbox - Enhanced Terminal Interface',
        fullUnicode: true
      });
      
      outputBox.setContent(`{red-fg}❌ Failed to launch Music Player: ${error instanceof Error ? error.message : 'Unknown error'}{/red-fg}`);
      statusBox.setContent('{center}{red-fg}Failed{/red-fg}{/center}');
      this.screen.render();
    }
  }
}
