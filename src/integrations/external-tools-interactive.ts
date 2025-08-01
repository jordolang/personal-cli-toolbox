import { spawn } from 'child_process';
import inquirer from 'inquirer';
import chalk from 'chalk';
import * as path from 'path';
import * as fs from 'fs';

export interface InteractiveToolConfig {
  name: string;
  description: string;
  category: string;
  icon: string;
  handler: (outputCallback: (text: string) => void) => Promise<void>;
}

export class ExternalToolsInteractive {
  private tools: Map<string, InteractiveToolConfig>;
  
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
  }

  getTools(): Map<string, InteractiveToolConfig> {
    return this.tools;
  }

  private async handleMusicDownloader(outputCallback: (text: string) => void): Promise<void> {
    const { artistName } = await inquirer.prompt([
      {
        type: 'input',
        name: 'artistName',
        message: '🎵 Enter artist name:',
        validate: (input) => input.trim() !== '' || 'Please enter an artist name'
      }
    ]);

    const { songName } = await inquirer.prompt([
      {
        type: 'input',
        name: 'songName',
        message: '🎵 Enter song name:',
        validate: (input) => input.trim() !== '' || 'Please enter a song name'
      }
    ]);

    const query = `${artistName} - ${songName}`;
    outputCallback(chalk.cyan(`🎵 Searching for: ${query}`));

    try {
      const musicPath = path.join(process.cwd(), 'src', 'music', 'downloader.ts');
      
      if (fs.existsSync(musicPath)) {
        const child = spawn('npx', ['ts-node', musicPath, query], {
          shell: true
        });

        child.stdout.on('data', (data) => {
          outputCallback(data.toString());
        });

        child.stderr.on('data', (data) => {
          outputCallback(chalk.red(data.toString()));
        });

        await new Promise((resolve) => {
          child.on('close', (code) => {
            if (code === 0) {
              outputCallback(chalk.green(`✅ Successfully downloaded: ${query}`));
            } else {
              outputCallback(chalk.red(`❌ Failed to download: ${query}`));
            }
            resolve(null);
          });
        });
      } else {
        outputCallback(chalk.yellow('⚠️  Music downloader not found. Using simulation...'));
        
        outputCallback(chalk.gray('🔍 Searching for track...'));
        await this.sleep(1000);
        outputCallback(chalk.gray('📥 Downloading: 0%'));
        await this.sleep(500);
        outputCallback(chalk.gray('📥 Downloading: 25%'));
        await this.sleep(500);
        outputCallback(chalk.gray('📥 Downloading: 50%'));
        await this.sleep(500);
        outputCallback(chalk.gray('📥 Downloading: 75%'));
        await this.sleep(500);
        outputCallback(chalk.gray('📥 Downloading: 100%'));
        outputCallback(chalk.green(`✅ Downloaded: ${query}`));
      }
    } catch (error) {
      outputCallback(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
    }
  }

  private async handleMobileTracker(outputCallback: (text: string) => void): Promise<void> {
    const { phoneNumber } = await inquirer.prompt([
      {
        type: 'input',
        name: 'phoneNumber',
        message: '📱 Enter phone number (10 digits):',
        validate: (input) => {
          const digits = input.replace(/\D/g, '');
          if (digits.length !== 10) {
            return 'Please enter exactly 10 digits';
          }
          return true;
        },
        transformer: (input) => {
          const digits = input.replace(/\D/g, '');
          return this.formatPhoneNumber(digits);
        }
      }
    ]);

    const cleanNumber = phoneNumber.replace(/\D/g, '');
    const formattedPhone = `+1-${cleanNumber.slice(0, 3)}-${cleanNumber.slice(3, 6)}-${cleanNumber.slice(6)}`;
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

        await new Promise((resolve) => {
          child.on('close', (code) => {
            if (code === 0) {
              outputCallback(chalk.green('✅ Tracking completed'));
            } else {
              outputCallback(chalk.red('❌ Tracking failed'));
            }
            resolve(null);
          });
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
      }
    } catch (error) {
      outputCallback(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
    }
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

  private async handleDeviceUnlock(outputCallback: (text: string) => void): Promise<void> {
    const { mode } = await inquirer.prompt([
      {
        type: 'list',
        name: 'mode',
        message: '🔓 Select mode:',
        choices: [
          { name: '💻 CLI Mode', value: 'cli' },
          { name: '🖥️  GUI Mode', value: 'gui' }
        ]
      }
    ]);

    if (mode === 'cli') {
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

          await new Promise((resolve) => {
            child.on('close', (code) => {
              if (code === 0) {
                outputCallback(chalk.green('✅ Device unlock completed'));
              } else {
                outputCallback(chalk.red('❌ Device unlock failed'));
              }
              resolve(null);
            });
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
        }
      } catch (error) {
        outputCallback(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
      }
    } else {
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
      } catch (error) {
        outputCallback(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
      }
    }
  }

  private async handleGistParser(outputCallback: (text: string) => void): Promise<void> {
    const { gistInput } = await inquirer.prompt([
      {
        type: 'input',
        name: 'gistInput',
        message: '📝 Enter GitHub Gist URL or ID:',
        validate: (input) => input.trim() !== '' || 'Please enter a Gist URL or ID'
      }
    ]);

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

        await new Promise((resolve) => {
          child.on('close', (code) => {
            if (code === 0) {
              outputCallback(chalk.green('✅ Gist parsed successfully'));
            } else {
              outputCallback(chalk.red('❌ Failed to parse gist'));
            }
            resolve(null);
          });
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
      }
    } catch (error) {
      outputCallback(chalk.red(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`));
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}