import { spawn } from 'child_process';
import chalk from 'chalk';
import * as fs from 'fs';
import * as path from 'path';

export interface ScriptOptions {
  args?: string[];
  env?: string | Record<string, string>;
  dryRun?: boolean;
  timeout?: number;
}

export interface ScriptInfo {
  name: string;
  type: 'script' | 'command' | 'builtin';
  description?: string;
  path?: string;
  executable?: boolean;
}

export class ScriptRunner {
  private scriptsDir: string;
  private builtinCommands: Map<string, ScriptInfo>;
  private allowedExecutables: Set<string>;

  constructor() {
    this.scriptsDir = path.join(process.cwd(), 'scripts');
    this.builtinCommands = new Map([
      ['ls', { name: 'ls', type: 'command', description: 'List directory contents' }],
      ['dir', { name: 'dir', type: 'command', description: 'List directory contents (Windows)' }],
      ['pwd', { name: 'pwd', type: 'command', description: 'Print working directory' }],
      ['cd', { name: 'cd', type: 'command', description: 'Change directory' }],
      ['echo', { name: 'echo', type: 'command', description: 'Display text' }],
      ['cat', { name: 'cat', type: 'command', description: 'Display file contents' }],
      ['grep', { name: 'grep', type: 'command', description: 'Search text patterns' }],
      ['find', { name: 'find', type: 'command', description: 'Find files and directories' }],
      ['npm', { name: 'npm', type: 'command', description: 'Node Package Manager' }],
      ['git', { name: 'git', type: 'command', description: 'Git version control' }],
      ['node', { name: 'node', type: 'command', description: 'Node.js runtime' }],
      ['python', { name: 'python', type: 'command', description: 'Python interpreter' }],
      ['curl', { name: 'curl', type: 'command', description: 'Transfer data from servers' }],
      ['wget', { name: 'wget', type: 'command', description: 'Download files from web' }]
    ]);
    
    // Whitelist of allowed executables
    this.allowedExecutables = new Set([
      // System commands
      'ls', 'dir', 'pwd', 'cd', 'echo', 'cat', 'grep', 'find', 'which', 'where',
      // Development tools
      'node', 'npm', 'npx', 'yarn', 'pnpm',
      'git', 'python', 'python3', 'pip', 'pip3',
      'curl', 'wget', 'rsync',
      // Shell interpreters
      'bash', 'sh', 'cmd', 'powershell', 'pwsh',
      // TypeScript/JavaScript tools
      'ts-node', 'tsc', 'eslint', 'prettier',
      // Build tools
      'make', 'cmake', 'docker', 'docker-compose'
    ]);
  }

  async executeScript(script: string, options: ScriptOptions = {}): Promise<void> {
    const { args = [], env, dryRun = false, timeout = 30000 } = options;
    
    try {
      // Validate and sanitize the script name
      const sanitizedScript = this.sanitizeInput(script);
      const sanitizedArgs = args.map(arg => this.sanitizeInput(arg));
      
      console.log(chalk.cyan(`🚀 ${dryRun ? 'DRY RUN - ' : ''}Executing: ${sanitizedScript}`));
      
      if (sanitizedArgs.length > 0) {
        console.log(chalk.gray(`📝 Arguments: ${sanitizedArgs.join(' ')}`));
      }

      if (dryRun) {
        console.log(chalk.yellow('🔍 Command that would be executed:'));
        console.log(chalk.gray(`   ${sanitizedScript} ${sanitizedArgs.join(' ')}`));
        
        if (env) {
          console.log(chalk.gray(`   Environment: ${typeof env === 'string' ? env : JSON.stringify(env)}`));
        }
        
        console.log(chalk.green('✅ Dry run completed successfully'));
        return;
      }

      // Parse environment variables
      let envVars = process.env;
      if (env) {
        if (typeof env === 'string') {
          try {
            envVars = { ...process.env, ...JSON.parse(env) };
          } catch (error) {
            console.error(chalk.red('❌ Invalid environment JSON:'), error);
            return;
          }
        } else {
          envVars = { ...process.env, ...env };
        }
      }

      // Check if it's a script file
      const scriptPath = await this.findScript(sanitizedScript);
      
      if (scriptPath) {
        await this.executeScriptFile(scriptPath, sanitizedArgs, envVars, timeout);
      } else {
        await this.executeCommand(sanitizedScript, sanitizedArgs, envVars, timeout);
      }

    } catch (error) {
      console.error(chalk.red('❌ Execution failed:'), error instanceof Error ? error.message : error);
    }
  }

  private async findScript(scriptName: string): Promise<string | null> {
    // Check if it's an absolute path
    if (path.isAbsolute(scriptName) && fs.existsSync(scriptName)) {
      return scriptName;
    }

    // Check if it's a relative path
    if (scriptName.includes('/') || scriptName.includes('\\')) {
      const resolvedPath = path.resolve(scriptName);
      if (fs.existsSync(resolvedPath)) {
        return resolvedPath;
      }
    }

    // Check in scripts directory
    if (fs.existsSync(this.scriptsDir)) {
      const extensions = ['.js', '.ts', '.py', '.sh', '.bat', '.ps1', ''];
      
      for (const ext of extensions) {
        const scriptPath = path.join(this.scriptsDir, scriptName + ext);
        if (fs.existsSync(scriptPath)) {
          return scriptPath;
        }
      }
    }

    return null;
  }

  private async executeScriptFile(scriptPath: string, args: string[], env: NodeJS.ProcessEnv, timeout: number): Promise<void> {
    const extension = path.extname(scriptPath).toLowerCase();
    let command: string;
    let commandArgs: string[];

    switch (extension) {
      case '.js':
        command = 'node';
        commandArgs = [scriptPath, ...args];
        break;
      case '.ts':
        command = 'npx';
        commandArgs = ['ts-node', scriptPath, ...args];
        break;
      case '.py':
        command = 'python';
        commandArgs = [scriptPath, ...args];
        break;
      case '.sh':
        command = 'bash';
        commandArgs = [scriptPath, ...args];
        break;
      case '.bat':
        command = 'cmd';
        commandArgs = ['/c', scriptPath, ...args];
        break;
      case '.ps1':
        command = 'powershell';
        commandArgs = ['-File', scriptPath, ...args];
        break;
      default:
        // Try to execute directly
        command = scriptPath;
        commandArgs = args;
    }

    console.log(chalk.gray(`📂 Script path: ${scriptPath}`));
    await this.executeCommand(command, commandArgs, env, timeout);
  }

  private async executeCommand(command: string, args: string[], env: NodeJS.ProcessEnv, timeout: number): Promise<void> {
    return new Promise((resolve, reject) => {
      console.log(chalk.cyan('⚡ Starting execution...'));
      
      // Validate command against whitelist
      if (!this.isAllowedExecutable(command)) {
        reject(new Error(`Command '${command}' is not in the allowed executables whitelist`));
        return;
      }
      
      const child = spawn(command, args, {
        env,
        stdio: 'inherit',
        shell: false
      });

      const timeoutHandle = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error(`Command timed out after ${timeout}ms`));
      }, timeout);

      child.on('close', (code) => {
        clearTimeout(timeoutHandle);
        
        if (code === 0) {
          console.log(chalk.green('✅ Command executed successfully'));
          resolve();
        } else {
          console.log(chalk.red(`❌ Command failed with exit code ${code}`));
          reject(new Error(`Command failed with exit code ${code}`));
        }
      });

      child.on('error', (error) => {
        clearTimeout(timeoutHandle);
        console.error(chalk.red('❌ Failed to start command:'), error.message);
        reject(error);
      });
    });
  }

  async listScripts(filterType: string = 'all'): Promise<void> {
    console.log(chalk.cyan('📋 Available Scripts and Commands'));
    console.log(chalk.gray('═'.repeat(50)));

    const allScripts = await this.getAllScripts();
    const filteredScripts = allScripts.filter(script => {
      if (filterType === 'all') return true;
      return script.type === filterType;
    });

    if (filteredScripts.length === 0) {
      console.log(chalk.yellow('⚠️  No scripts found for the selected filter'));
      return;
    }

    // Group by type
    const grouped = filteredScripts.reduce((acc, script) => {
      if (!acc[script.type]) acc[script.type] = [];
      acc[script.type]!.push(script);
      return acc;
    }, {} as Record<string, ScriptInfo[]>);

    for (const [type, scripts] of Object.entries(grouped)) {
      console.log(chalk.bold(`\n${this.getTypeIcon(type)} ${type.toUpperCase()}`));
      console.log(chalk.gray('─'.repeat(20)));
      
      scripts.forEach(script => {
        const icon = this.getScriptIcon(script);
        const name = chalk.bold(script.name);
        const description = script.description ? chalk.gray(` - ${script.description}`) : '';
        const path = script.path ? chalk.dim(` (${script.path})`) : '';
        
        console.log(`${icon} ${name}${description}${path}`);
      });
    }

    console.log(chalk.gray('\n═'.repeat(50)));
    console.log(chalk.cyan(`📊 Total: ${filteredScripts.length} items`));
  }

  private async getAllScripts(): Promise<ScriptInfo[]> {
    const scripts: ScriptInfo[] = [];

    // Add builtin commands
    scripts.push(...Array.from(this.builtinCommands.values()));

    // Add scripts from scripts directory
    if (fs.existsSync(this.scriptsDir)) {
      try {
        const files = await fs.promises.readdir(this.scriptsDir);
        
        for (const file of files) {
          const filePath = path.join(this.scriptsDir, file);
          const stat = await fs.promises.stat(filePath);
          
          if (stat.isFile()) {
            const name = path.parse(file).name;
            const extension = path.extname(file);
            
            scripts.push({
              name,
              type: 'script',
              description: `${extension} script`,
              path: filePath,
              executable: this.isExecutableExtension(extension)
            });
          }
        }
      } catch (error) {
        console.warn(chalk.yellow('⚠️  Could not read scripts directory:'), error);
      }
    }

    return scripts.sort((a, b) => a.name.localeCompare(b.name));
  }

  private getTypeIcon(type: string): string {
    switch (type) {
      case 'script': return '📜';
      case 'command': return '⚡';
      case 'builtin': return '🔧';
      default: return '📄';
    }
  }

  private getScriptIcon(script: ScriptInfo): string {
    if (script.type === 'command') return '⚡';
    if (script.type === 'builtin') return '🔧';
    
    if (script.path) {
      const ext = path.extname(script.path).toLowerCase();
      switch (ext) {
        case '.js': return '🟨';
        case '.ts': return '🔷';
        case '.py': return '🐍';
        case '.sh': return '🐚';
        case '.bat': return '🪟';
        case '.ps1': return '💙';
        default: return '📜';
      }
    }
    
    return '📄';
  }

  private isExecutableExtension(extension: string): boolean {
    const executableExtensions = ['.js', '.ts', '.py', '.sh', '.bat', '.ps1'];
    return executableExtensions.includes(extension.toLowerCase());
  }

  private sanitizeInput(input: string): string {
    // Remove or escape dangerous characters
    return input
      .replace(/[;&|`$(){}\[\]<>\"'\\]/g, '') // Remove shell metacharacters
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  private isAllowedExecutable(command: string): boolean {
    // Extract base command name (remove path)
    const baseCommand = path.basename(command).toLowerCase();
    
    // Remove common extensions
    const withoutExt = baseCommand.replace(/\.(exe|cmd|bat|sh)$/i, '');
    
    return this.allowedExecutables.has(baseCommand) || this.allowedExecutables.has(withoutExt);
  }


  async createScriptsDirectory(): Promise<void> {
    if (!fs.existsSync(this.scriptsDir)) {
      try {
        await fs.promises.mkdir(this.scriptsDir, { recursive: true });
        console.log(chalk.green(`✅ Created scripts directory: ${this.scriptsDir}`));
      } catch (error) {
        console.error(chalk.red('❌ Failed to create scripts directory:'), error);
      }
    }
  }
}
