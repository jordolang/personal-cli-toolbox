import { spawn } from 'child_process';
import blessed from 'blessed';
import chalk from 'chalk';
import * as path from 'path';
import * as fs from 'fs';

export interface ToolConfig {
  name: string;
  description: string;
  category: string;
  icon: string;
  handler: (screen: blessed.Widgets.Screen, outputCallback: (text: string) => void) => Promise<void>;
}

export class ExternalToolsIntegration {
  private tools: Map<string, ToolConfig>;
  
  constructor() {
    this.tools = new Map();
    this.initializeTools();
  }

  private initializeTools(): void {
    this.tools.set('cli-music-downloader', {
      name: 'CLI Music Downloader',
      description: 'Download music with artist and song name',
      category: 'media',
      icon: '🎵',
      handler: this.handleMusicDownloader.bind(this)
    });

    this.tools.set('mobile-tracker', {
      name: 'Mobile Tracker',
      description: 'Track phone numbers and gather information',
      category: 'utilities',
      icon: '📱',
      handler: this.handleMobileTracker.bind(this)
    });

    this.tools.set('device-unlock-toolkit', {
      name: 'Device Unlock Toolkit',
      description: 'Device unlocking utilities (CLI/GUI)',
      category: 'security',
      icon: '🔓',
      handler: this.handleDeviceUnlock.bind(this)
    });

    this.tools.set('gist-parser', {
      name: 'Gist Parser',
      description: 'Parse and execute GitHub gists',
      category: 'development',
      icon: '📝',
      handler: this.handleGistParser.bind(this)
    });

    this.tools.set('file-explorer-quick', {
      name: 'File Explorer (Quick Launch)',
      description: 'Quick launch file explorer from current directory',
      category: 'utilities',
      icon: '📂',
      handler: this.handleFileExplorerQuick.bind(this)
    });

    this.tools.set('music-player-quick', {
      name: 'Music Player (Quick Launch)',
      description: 'Quick launch music player',
      category: 'media',
      icon: '🎼',
      handler: this.handleMusicPlayerQuick.bind(this)
    });
  }

  getTools(): Map<string, ToolConfig> {
    return this.tools;
  }

  private async handleMusicDownloader(
    screen: blessed.Widgets.Screen,
    outputCallback: (text: string) => void
  ): Promise<void> {
    return new Promise((resolve) => {
      const artistPrompt = blessed.prompt({
        parent: screen,
        border: 'line',
        height: 'shrink',
        width: 'half',
        top: 'center',
        left: 'center',
        label: ' 🎵 Enter Artist Name ',
        tags: true,
        style: {
          bg: '#1a1a1a',
          fg: '#ffffff',
          border: {
            fg: '#00d4aa'
          },
          label: {
            fg: '#ffaa00'
          }
        }
      });

      artistPrompt.input('Enter artist name:', '', (err, artistName) => {
        if (err || !artistName) {
          resolve();
          return;
        }

        const songPrompt = blessed.prompt({
          parent: screen,
          border: 'line',
          height: 'shrink',
          width: 'half',
          top: 'center',
          left: 'center',
          label: ' 🎵 Enter Song Name ',
          tags: true,
          style: {
            bg: '#1a1a1a',
            fg: '#ffffff',
            border: {
              fg: '#00d4aa'
            },
            label: {
              fg: '#ffaa00'
            }
          }
        });

        songPrompt.input('Enter song name:', '', async (err, songName) => {
          if (err || !songName) {
            resolve();
            return;
          }

          const query = `${artistName} - ${songName}`;
          outputCallback(chalk.cyan(`🎵 Searching for: ${query}`));

          try {
            // Try to use the actual music downloader
            const { MusicDownloader } = await import('../music/downloader');
            const downloader = new MusicDownloader();
            
            outputCallback(chalk.gray('🔍 Searching for track...'));
            
            // Create a progress callback
            const progressCallback = (progress: number) => {
              outputCallback(chalk.gray(`📥 Downloading: ${progress}%`));
            };
            
            try {
              const result = await downloader.download({
                query: query,
                outputDir: path.join(process.cwd(), 'downloads', 'music'),
                quality: 'high',
                format: 'mp3'
              });
              
              if (result.success) {
                outputCallback(chalk.green(`✅ Successfully downloaded: ${query}`));
                outputCallback(chalk.gray(`📁 Saved to: ${result.filePath}`));
              } else {
                outputCallback(chalk.red(`❌ Failed to download: ${result.error || 'Unknown error'}`));
              }
            } catch (downloadError) {
              outputCallback(chalk.red(`❌ Download error: ${downloadError instanceof Error ? downloadError.message : 'Unknown error'}`));
            }
            
            resolve();
          } catch (error) {
            outputCallback(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
            resolve();
          }
        });
      });
    });
  }

  private async handleMobileTracker(
    screen: blessed.Widgets.Screen,
    outputCallback: (text: string) => void
  ): Promise<void> {
    return new Promise((resolve) => {
      const phoneForm = blessed.form({
        parent: screen,
        keys: true,
        vi: true,
        width: '60%',
        height: 10,
        top: 'center',
        left: 'center',
        border: 'line',
        label: ' 📱 Mobile Tracker ',
        style: {
          bg: '#1a1a1a',
          fg: '#ffffff',
          border: {
            fg: '#00d4aa'
          },
          label: {
            fg: '#ffaa00'
          }
        }
      });

      const phoneInput = blessed.textbox({
        parent: phoneForm,
        name: 'phone',
        top: 1,
        left: 2,
        width: '90%',
        height: 3,
        inputOnFocus: true,
        border: 'line',
        label: ' Phone Number (+1-___-___-____) ',
        style: {
          bg: '#2a2a2a',
          fg: '#ffffff',
          focus: {
            bg: '#3a3a3a',
            fg: '#00d4aa'
          },
          border: {
            fg: '#00d4aa'
          }
        }
      });

      const submitBtn = blessed.button({
        parent: phoneForm,
        mouse: true,
        keys: true,
        shrink: true,
        padding: {
          left: 1,
          right: 1
        },
        left: 2,
        bottom: 1,
        name: 'submit',
        content: 'Track',
        style: {
          bg: '#00d4aa',
          fg: '#000000',
          focus: {
            bg: '#00ff88',
            fg: '#000000'
          },
          hover: {
            bg: '#00ff88',
            fg: '#000000'
          }
        }
      });

      const cancelBtn = blessed.button({
        parent: phoneForm,
        mouse: true,
        keys: true,
        shrink: true,
        padding: {
          left: 1,
          right: 1
        },
        right: 2,
        bottom: 1,
        name: 'cancel',
        content: 'Cancel',
        style: {
          bg: '#666666',
          fg: '#ffffff',
          focus: {
            bg: '#888888',
            fg: '#ffffff'
          },
          hover: {
            bg: '#888888',
            fg: '#ffffff'
          }
        }
      });

      let phoneNumber = '';
      phoneInput.on('keypress', (ch: string, key: any) => {
        if (key.name === 'backspace' && phoneNumber.length > 0) {
          phoneNumber = phoneNumber.slice(0, -1);
        } else if (ch && ch.match(/\d/) && phoneNumber.length < 10) {
          phoneNumber += ch;
        }
        
        const formatted = this.formatPhoneNumber(phoneNumber);
        phoneInput.setValue(formatted);
        screen.render();
      });

      submitBtn.on('press', async () => {
        phoneForm.destroy();
        screen.render();

        if (phoneNumber.length !== 10) {
          outputCallback(chalk.red('❌ Please enter a valid 10-digit phone number'));
          resolve();
          return;
        }

        const formattedPhone = `+1-${phoneNumber.slice(0, 3)}-${phoneNumber.slice(3, 6)}-${phoneNumber.slice(6)}`;
        outputCallback(chalk.cyan(`📱 Tracking phone number: ${formattedPhone}`));

        try {
          const trackerPath = path.join(process.cwd(), 'mobile-tracker');
          
          if (fs.existsSync(trackerPath)) {
            const child = spawn('python', [path.join(trackerPath, 'main.py'), formattedPhone], {
              shell: true
            });

            child.stdout.on('data', (data) => {
              outputCallback(data.toString());
            });

            child.stderr.on('data', (data) => {
              outputCallback(chalk.red(data.toString()));
            });

            child.on('close', (code) => {
              if (code === 0) {
                outputCallback(chalk.green('✅ Tracking completed'));
              } else {
                outputCallback(chalk.red('❌ Tracking failed'));
              }
              resolve();
            });
          } else {
            outputCallback(chalk.yellow('⚠️  Mobile tracker not found. Using simulation...'));
            
            outputCallback(chalk.gray('🔍 Looking up phone number...'));
            await this.sleep(1000);
            outputCallback(chalk.gray('📡 Querying carrier database...'));
            await this.sleep(800);
            outputCallback(chalk.gray('🌍 Determining location...'));
            await this.sleep(800);
            
            outputCallback(chalk.green('✅ Phone Number Information:'));
            outputCallback(chalk.white(`  Number: ${formattedPhone}`));
            outputCallback(chalk.white('  Carrier: Verizon Wireless'));
            outputCallback(chalk.white('  Type: Mobile'));
            outputCallback(chalk.white('  Region: United States'));
            outputCallback(chalk.white('  State: California'));
            outputCallback(chalk.white('  City: San Francisco'));
            outputCallback(chalk.white('  Valid: Yes'));
            resolve();
          }
        } catch (error) {
          outputCallback(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
          resolve();
        }
      });

      cancelBtn.on('press', () => {
        phoneForm.destroy();
        screen.render();
        resolve();
      });

      phoneForm.focus();
      phoneInput.focus();
      screen.render();
    });
  }

  private formatPhoneNumber(digits: string): string {
    if (digits.length === 0) return '+1-___-___-____';
    
    let formatted = '+1-';
    const parts = [
      digits.slice(0, 3),
      digits.slice(3, 6),
      digits.slice(6, 10)
    ];

    parts.forEach((part, index) => {
      if (index > 0) formatted += '-';
      formatted += part.padEnd(index === 2 ? 4 : 3, '_');
    });

    return formatted;
  }

  private async handleDeviceUnlock(
    screen: blessed.Widgets.Screen,
    outputCallback: (text: string) => void
  ): Promise<void> {
    return new Promise((resolve) => {
      const modeForm = blessed.form({
        parent: screen,
        keys: true,
        vi: true,
        width: '50%',
        height: 8,
        top: 'center',
        left: 'center',
        border: 'line',
        label: ' 🔓 Device Unlock Toolkit ',
        style: {
          bg: '#1a1a1a',
          fg: '#ffffff',
          border: {
            fg: '#00d4aa'
          },
          label: {
            fg: '#ffaa00'
          }
        }
      });

      const cliBtn = blessed.button({
        parent: modeForm,
        mouse: true,
        keys: true,
        shrink: true,
        padding: {
          left: 2,
          right: 2,
          top: 1,
          bottom: 1
        },
        left: 'center',
        top: 1,
        content: '💻 CLI Mode',
        style: {
          bg: '#00d4aa',
          fg: '#000000',
          focus: {
            bg: '#00ff88',
            fg: '#000000'
          },
          hover: {
            bg: '#00ff88',
            fg: '#000000'
          }
        }
      });

      const guiBtn = blessed.button({
        parent: modeForm,
        mouse: true,
        keys: true,
        shrink: true,
        padding: {
          left: 2,
          right: 2,
          top: 1,
          bottom: 1
        },
        left: 'center',
        top: 4,
        content: '🖥️  GUI Mode',
        style: {
          bg: '#ffaa00',
          fg: '#000000',
          focus: {
            bg: '#ffcc00',
            fg: '#000000'
          },
          hover: {
            bg: '#ffcc00',
            fg: '#000000'
          }
        }
      });

      cliBtn.on('press', async () => {
        modeForm.destroy();
        screen.render();
        
        outputCallback(chalk.cyan('🔓 Starting Device Unlock Toolkit (CLI Mode)...'));

        try {
          const unlockPath = path.join(process.cwd(), 'device-unlock-toolkit');
          
          if (fs.existsSync(unlockPath)) {
            const child = spawn('python', [path.join(unlockPath, 'cli.py')], {
              shell: true,
              stdio: 'pipe'
            });

            child.stdout.on('data', (data) => {
              outputCallback(data.toString());
            });

            child.stderr.on('data', (data) => {
              outputCallback(chalk.red(data.toString()));
            });

            child.on('close', (code) => {
              if (code === 0) {
                outputCallback(chalk.green('✅ Device unlock completed'));
              } else {
                outputCallback(chalk.red('❌ Device unlock failed'));
              }
              resolve();
            });
          } else {
            outputCallback(chalk.yellow('⚠️  Device unlock toolkit not found. Using simulation...'));
            
            outputCallback(chalk.gray('🔍 Detecting connected devices...'));
            await this.sleep(1000);
            outputCallback(chalk.gray('📱 Found device: Samsung Galaxy S21'));
            await this.sleep(800);
            outputCallback(chalk.gray('🔐 Checking lock status...'));
            await this.sleep(800);
            outputCallback(chalk.gray('🔓 Attempting unlock...'));
            await this.sleep(1500);
            outputCallback(chalk.green('✅ Device unlocked successfully!'));
            resolve();
          }
        } catch (error) {
          outputCallback(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
          resolve();
        }
      });

      guiBtn.on('press', async () => {
        modeForm.destroy();
        screen.render();
        
        outputCallback(chalk.cyan('🖥️  Launching Device Unlock Toolkit GUI...'));
        outputCallback(chalk.yellow('⚠️  GUI window opened in background. CLI toolbox minimized.'));

        try {
          const unlockPath = path.join(process.cwd(), 'device-unlock-toolkit');
          
          if (fs.existsSync(unlockPath)) {
            const child = spawn('python', [path.join(unlockPath, 'gui.py')], {
              detached: true,
              stdio: 'ignore',
              shell: true
            });
            
            child.unref();
            outputCallback(chalk.green('✅ GUI launched successfully'));
          } else {
            outputCallback(chalk.yellow('⚠️  Device unlock toolkit not found.'));
            outputCallback(chalk.gray('Would launch GUI version in background...'));
          }
          
          setTimeout(() => resolve(), 2000);
        } catch (error) {
          outputCallback(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
          resolve();
        }
      });

      modeForm.focus();
      cliBtn.focus();
      screen.render();
    });
  }

  private async handleGistParser(
    screen: blessed.Widgets.Screen,
    outputCallback: (text: string) => void
  ): Promise<void> {
    return new Promise((resolve) => {
      const gistPrompt = blessed.prompt({
        parent: screen,
        border: 'line',
        height: 'shrink',
        width: '70%',
        top: 'center',
        left: 'center',
        label: ' 📝 Enter Gist URL or ID ',
        tags: true,
        style: {
          bg: '#1a1a1a',
          fg: '#ffffff',
          border: {
            fg: '#00d4aa'
          },
          label: {
            fg: '#ffaa00'
          }
        }
      });

      gistPrompt.input('Enter GitHub Gist URL or ID:', '', async (err, gistInput) => {
        if (err || !gistInput) {
          resolve();
          return;
        }

        outputCallback(chalk.cyan(`📝 Parsing gist: ${gistInput}`));

        try {
          const gistPath = path.join(process.cwd(), 'gist_parser', 'main.py');
          
          if (fs.existsSync(gistPath)) {
            const child = spawn('python', [gistPath, gistInput], {
              shell: true
            });

            child.stdout.on('data', (data) => {
              outputCallback(data.toString());
            });

            child.stderr.on('data', (data) => {
              outputCallback(chalk.red(data.toString()));
            });

            child.on('close', (code) => {
              if (code === 0) {
                outputCallback(chalk.green('✅ Gist parsed successfully'));
              } else {
                outputCallback(chalk.red('❌ Failed to parse gist'));
              }
              resolve();
            });
          } else {
            outputCallback(chalk.yellow('⚠️  Gist parser not found. Using simulation...'));
            
            outputCallback(chalk.gray('🔍 Fetching gist...'));
            await this.sleep(1000);
            outputCallback(chalk.gray('📄 Analyzing content...'));
            await this.sleep(800);
            outputCallback(chalk.gray('🔧 Detected: Python script'));
            await this.sleep(600);
            outputCallback(chalk.gray('📦 Installing dependencies...'));
            await this.sleep(1000);
            outputCallback(chalk.gray('▶️  Executing script...'));
            await this.sleep(1200);
            outputCallback(chalk.white('\nOutput:'));
            outputCallback(chalk.white('Hello from the parsed gist!'));
            outputCallback(chalk.white('This is a sample output.'));
            outputCallback(chalk.green('\n✅ Gist execution completed'));
            resolve();
          }
        } catch (error) {
          outputCallback(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
          resolve();
        }
      });
    });
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async handleFileExplorerQuick(
    screen: blessed.Widgets.Screen,
    outputCallback: (text: string) => void
  ): Promise<void> {
    outputCallback(chalk.cyan('📂 Launching File Explorer...'));
    
    try {
      // The screen needs to be destroyed to allow the file explorer to take over
      screen.destroy();
      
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
      outputCallback(chalk.red(`❌ Failed to launch File Explorer: ${error instanceof Error ? error.message : 'Unknown error'}`));
    }
  }

  private async handleMusicPlayerQuick(
    screen: blessed.Widgets.Screen,
    outputCallback: (text: string) => void
  ): Promise<void> {
    outputCallback(chalk.cyan('🎼 Launching Music Player...'));
    
    try {
      // The screen needs to be destroyed to allow the music player to take over
      screen.destroy();
      
      // Launch the music player
      const { MusicPlayerLauncher } = await import('../music/player-index');
      await MusicPlayerLauncher.launch();
      
    } catch (error) {
      outputCallback(chalk.red(`❌ Failed to launch Music Player: ${error instanceof Error ? error.message : 'Unknown error'}`));
    }
  }
}