import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';
import { spawn } from 'child_process';
import chalk from 'chalk';
import { 
  ScriptMetadata, 
  ScriptExecutionResult, 
  ScriptExecutionOptions,
  ScriptInfo 
} from '../types';

const readFile = promisify(fs.readFile);
const writeFile = promisify(fs.writeFile);
const readdir = promisify(fs.readdir);
const stat = promisify(fs.stat);

export class ScriptManager {
  private scriptsDirectories: string[];
  private scriptCache: Map<string, ScriptMetadata> = new Map();
  private supportedExtensions = ['.js', '.ts', '.py', '.sh', '.ps1', '.bat', '.cmd'];

  constructor(scriptsDirectories: string[] | string = [path.join(process.cwd(), 'scripts')]) {
    // Handle backward compatibility - if string is passed, convert to array
    if (typeof scriptsDirectories === 'string') {
      this.scriptsDirectories = [scriptsDirectories];
    } else {
      // Ensure we always have at least the default scripts directory
      this.scriptsDirectories = scriptsDirectories.length > 0 
        ? scriptsDirectories 
        : [path.join(process.cwd(), 'scripts')];
    }
    this.ensureScriptsDirectories();
  }

  private ensureScriptsDirectories(): void {
    try {
      for (const scriptsDirectory of this.scriptsDirectories) {
        if (!fs.existsSync(scriptsDirectory)) {
          fs.mkdirSync(scriptsDirectory, { recursive: true });
          console.log(chalk.green(`✅ Created scripts directory: ${scriptsDirectory}`));
        }
        
        // Create category subdirectories for the primary directory (first one)
        if (scriptsDirectory === this.scriptsDirectories[0]) {
          const categories = ['setup', 'utilities', 'automation', 'custom'];
          categories.forEach(category => {
            const categoryPath = path.join(scriptsDirectory, category);
            if (!fs.existsSync(categoryPath)) {
              fs.mkdirSync(categoryPath, { recursive: true });
            }
          });
        }
      }
    } catch (error) {
      console.error(chalk.red('❌ Error creating scripts directories:'), error);
    }
  }

  async discoverScripts(): Promise<ScriptInfo[]> {
    const scripts: ScriptInfo[] = [];
    
    try {
      // Walk through all configured directories
      for (const scriptsDirectory of this.scriptsDirectories) {
        if (fs.existsSync(scriptsDirectory)) {
          await this.walkDirectory(scriptsDirectory, scripts, scriptsDirectory);
        }
      }
      
      // Update cache
      for (const script of scripts) {
        if (script.path) {
          const metadata = await this.loadScriptMetadata(script.path);
          if (metadata) {
            this.scriptCache.set(script.name, metadata);
          }
        }
      }
      
      console.log(chalk.blue(`📋 Discovered ${scripts.length} scripts from ${this.scriptsDirectories.length} directories`));
      return scripts;
    } catch (error) {
      console.error(chalk.red('❌ Error discovering scripts:'), error);
      return [];
    }
  }

  private async walkDirectory(dir: string, scripts: ScriptInfo[], baseDir: string): Promise<void> {
    try {
      const items = await readdir(dir);
      
      for (const item of items) {
        const itemPath = path.join(dir, item);
        const itemStat = await stat(itemPath);
        
        if (itemStat.isDirectory()) {
          await this.walkDirectory(itemPath, scripts, baseDir);
        } else if (itemStat.isFile()) {
          const ext = path.extname(item).toLowerCase();
          if (this.supportedExtensions.includes(ext)) {
            const relativePath = path.relative(baseDir, itemPath);
            const category = this.getCategoryFromPath(relativePath, baseDir);
            
            const description = await this.getScriptDescription(itemPath);
            scripts.push({
              name: path.basename(item, ext),
              type: 'script',
              path: itemPath,
              executable: await this.isExecutable(itemPath),
              category: category,
              description: description || 'No description available'
            });
          }
        }
      }
    } catch (error) {
      console.error(chalk.red(`❌ Error reading directory ${dir}:`), error);
    }
  }

  private getCategoryFromPath(relativePath: string, baseDir: string): string {
    const pathParts = relativePath.split(path.sep);

    if (baseDir.includes('CLI-Music-Downloader')) {
      return 'music';
    } else if (baseDir.includes('mobile-tracker')) {
      return 'mobile';
    } else if (baseDir.includes('gist_parser')) {
      return 'gist';
    }

    // Handle subdirectories for other script types
    const validCategories = ['setup', 'utilities', 'automation', 'custom', 'music', 'mobile', 'gist'];
    
    for (const part of pathParts) {
      if (validCategories.includes(part)) {
        return part;
      }
    }
    
    return 'custom';
  }

  private async isExecutable(filePath: string): Promise<boolean> {
    try {
      const stats = await stat(filePath);
      // On Windows, check if it's a script file; on Unix, check execute permissions
      if (process.platform === 'win32') {
        const ext = path.extname(filePath).toLowerCase();
        return ['.bat', '.cmd', '.exe', '.ps1'].includes(ext);
      } else {
        return !!(stats.mode & parseInt('111', 8));
      }
    } catch {
      return false;
    }
  }

  private async getScriptDescription(filePath: string): Promise<string | undefined> {
    try {
      const content = await readFile(filePath, 'utf8');
      const lines = content.split('\n').slice(0, 10); // Check first 10 lines
      
      for (const line of lines) {
        const trimmed = line.trim();
        // Look for description comments
        if (trimmed.startsWith('#') || trimmed.startsWith('//') || trimmed.startsWith('"""')) {
          const desc = trimmed.replace(/^[#\/\"]*\s*/, '').trim();
          if (desc.toLowerCase().includes('description:')) {
            return desc.replace(/description:\s*/i, '');
          }
        }
      }
    } catch {
      // Ignore errors
    }
    return undefined;
  }

  async loadScriptMetadata(scriptPath: string): Promise<ScriptMetadata | null> {
    try {
      const metadataPath = this.getMetadataPath(scriptPath);
      
      if (fs.existsSync(metadataPath)) {
        const content = await readFile(metadataPath, 'utf8');
        return JSON.parse(content) as ScriptMetadata;
      }
      
      // If no metadata file, try to extract from script comments
      return await this.extractMetadataFromScript(scriptPath);
    } catch (error) {
      console.error(chalk.red(`❌ Error loading metadata for ${scriptPath}:`), error);
      return null;
    }
  }

  private getMetadataPath(scriptPath: string): string {
    const dir = path.dirname(scriptPath);
    const name = path.basename(scriptPath, path.extname(scriptPath));
    return path.join(dir, `${name}.meta.json`);
  }

  private async extractMetadataFromScript(scriptPath: string): Promise<ScriptMetadata | null> {
    try {
      const content = await readFile(scriptPath, 'utf8');
      const ext = path.extname(scriptPath).toLowerCase();
      const name = path.basename(scriptPath, ext);
      
      // Find the base directory for the script
      const baseDir = this.scriptsDirectories.find(dir => scriptPath.startsWith(dir));
      if (!baseDir) {
        throw new Error(`Could not find a base directory for script: ${scriptPath}`);
      }

      // Default metadata
      const metadata: ScriptMetadata = {
        name,
        description: 'No description available',
        category: this.getCategoryFromPath(path.relative(baseDir, scriptPath), baseDir) as any,
        requirements: {
          runtime: this.getRuntimeFromExtension(ext)
        }
      };

      // Try to extract metadata from comments
      const lines = content.split('\n');
      let inMetadataBlock = false;
      
      for (const line of lines) {
        const trimmed = line.trim();
        
        if (trimmed.includes('@metadata-start') || trimmed.includes('"""metadata')) {
          inMetadataBlock = true;
          continue;
        }
        
        if (trimmed.includes('@metadata-end') || (inMetadataBlock && trimmed.includes('"""'))) {
          break;
        }
        
        if (inMetadataBlock || trimmed.startsWith('#') || trimmed.startsWith('//')) {
          // Extract common metadata fields
          if (trimmed.includes('description:')) {
            const descParts = trimmed.split('description:');
            if (descParts.length > 1 && descParts[1]) {
              metadata.description = descParts[1].trim().replace(/[#\/\"]*/, '');
            }
          }
          if (trimmed.includes('author:')) {
            const authorParts = trimmed.split('author:');
            if (authorParts.length > 1 && authorParts[1]) {
              metadata.author = authorParts[1].trim().replace(/[#\/\"]*/, '');
            }
          }
          if (trimmed.includes('version:')) {
            const versionParts = trimmed.split('version:');
            if (versionParts.length > 1 && versionParts[1]) {
              metadata.version = versionParts[1].trim().replace(/[#\/\"]*/, '');
            }
          }
        }
      }
      
      return metadata;
    } catch (error) {
      console.error(chalk.red(`❌ Error extracting metadata from ${scriptPath}:`), error);
      return null;
    }
  }

  private getRuntimeFromExtension(ext: string): ScriptMetadata['requirements']['runtime'] {
    switch (ext) {
      case '.js':
        return 'node';
      case '.ts':
        return 'node';
      case '.py':
        return 'python';
      case '.sh':
        return 'bash';
      case '.ps1':
        return 'powershell';
      case '.bat':
      case '.cmd':
        return 'cmd';
      default:
        return 'shell';
    }
  }

  async executeScript(
    scriptPath: string, 
    options: ScriptExecutionOptions = {}
  ): Promise<ScriptExecutionResult> {
    const startTime = new Date();
    const metadata = await this.loadScriptMetadata(scriptPath);
    
    if (!metadata) {
      throw new Error(`Cannot load metadata for script: ${scriptPath}`);
    }

    console.log(chalk.blue(`🚀 Executing script: ${metadata.name}`));
    
    if (options.dryRun) {
      console.log(chalk.yellow(`🔍 DRY RUN - Would execute: ${scriptPath}`));
      return {
        success: true,
        exitCode: 0,
        stdout: 'DRY RUN - Script not actually executed',
        stderr: '',
        executionTime: 0,
        metadata,
        startTime,
        endTime: new Date()
      };
    }

    try {
      const result = await this.runScript(scriptPath, metadata, options);
      const endTime = new Date();
      
      return {
        success: result.exitCode === 0,
        exitCode: result.exitCode || 0,
        stdout: result.stdout || '',
        stderr: result.stderr || '',
        executionTime: endTime.getTime() - startTime.getTime(),
        metadata,
        startTime,
        endTime,
        ...(result.error && { error: result.error })
      };
    } catch (error) {
      const endTime = new Date();
      
      return {
        success: false,
        exitCode: -1,
        stdout: '',
        stderr: error instanceof Error ? error.message : String(error),
        executionTime: endTime.getTime() - startTime.getTime(),
        metadata,
        startTime,
        endTime,
        error: error instanceof Error ? error : new Error(String(error))
      };
    }
  }

  private async runScript(
    scriptPath: string, 
    metadata: ScriptMetadata, 
    options: ScriptExecutionOptions
  ): Promise<{ exitCode: number; stdout: string; stderr: string; error?: Error }> {
    const { runtime } = metadata.requirements;
    const args = options.args || [];
    const env = { ...process.env, ...(typeof options.env === 'object' ? options.env : {}) };
    const timeout = options.timeout || 30000;
    const workingDirectory = options.workingDirectory || path.dirname(scriptPath);

    let command: string;
    let commandArgs: string[];

    switch (runtime) {
      case 'node':
        command = 'node';
        commandArgs = [scriptPath, ...args];
        break;
      case 'python':
        command = 'python';
        commandArgs = [scriptPath, ...args];
        break;
      case 'bash':
        command = 'bash';
        commandArgs = [scriptPath, ...args];
        break;
      case 'powershell':
        command = 'powershell';
        commandArgs = ['-ExecutionPolicy', 'Bypass', '-File', scriptPath, ...args];
        break;
      case 'cmd':
        command = 'cmd';
        commandArgs = ['/c', scriptPath, ...args];
        break;
      default:
        command = scriptPath;
        commandArgs = args;
    }

    return new Promise((resolve) => {
      const child = spawn(command, commandArgs, {
        cwd: workingDirectory,
        env,
        timeout,
        stdio: 'pipe'
      });

      let stdout = '';
      let stderr = '';

      child.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        resolve({
          exitCode: code || 0,
          stdout,
          stderr
        });
      });

      child.on('error', (error) => {
        resolve({
          exitCode: -1,
          stdout,
          stderr,
          error
        });
      });
    });
  }

  async addScript(sourcePath: string, targetName?: string): Promise<boolean> {
    try {
      const sourceExt = path.extname(sourcePath);
      const sourceName = path.basename(sourcePath, sourceExt);
      const finalName = targetName || sourceName;
      
      // Use the primary scripts directory (first one in the array)
      const primaryScriptsDirectory = this.scriptsDirectories[0] || path.join(process.cwd(), 'scripts');
      
      // Determine category (default to custom)
      const category = 'custom';
      const targetDir = path.join(primaryScriptsDirectory, category);
      const targetPath = path.join(targetDir, `${finalName}${sourceExt}`);
      
      // Ensure target directory exists
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      
      // Copy the script file
      const sourceContent = await readFile(sourcePath, 'utf8');
      await writeFile(targetPath, sourceContent);
      
      // Create metadata file
      const metadata: ScriptMetadata = {
        name: finalName,
        description: 'Imported script',
        category: 'custom',
        requirements: {
          runtime: this.getRuntimeFromExtension(sourceExt)
        },
        created: new Date(),
        lastModified: new Date()
      };
      
      const metadataPath = this.getMetadataPath(targetPath);
      await writeFile(metadataPath, JSON.stringify(metadata, null, 2));
      
      console.log(chalk.green(`✅ Added script: ${finalName} -> ${targetPath}`));
      
      // Update cache
      this.scriptCache.set(finalName, metadata);
      
      return true;
    } catch (error) {
      console.error(chalk.red(`❌ Error adding script: ${sourcePath}`), error);
      return false;
    }
  }

  async listScripts(category?: string): Promise<ScriptInfo[]> {
    const allScripts = await this.discoverScripts();
    
    if (category) {
      return allScripts.filter(script => script.category === category);
    }
    
    return allScripts;
  }

  async getScriptsByCategory(): Promise<Record<string, ScriptInfo[]>> {
    const scripts = await this.discoverScripts();
    const categorized: Record<string, ScriptInfo[]> = {};
    
    for (const script of scripts) {
      const category = script.category || 'custom';
      if (!categorized[category]) {
        categorized[category] = [];
      }
      categorized[category].push(script);
    }
    
    return categorized;
  }

  getScriptMetadata(scriptName: string): ScriptMetadata | undefined {
    return this.scriptCache.get(scriptName);
  }

  async updateScriptMetadata(scriptName: string, metadata: Partial<ScriptMetadata>): Promise<boolean> {
    try {
      const existingMetadata = this.scriptCache.get(scriptName);
      if (!existingMetadata) {
        console.error(chalk.red(`❌ Script not found: ${scriptName}`));
        return false;
      }

      const updatedMetadata = { ...existingMetadata, ...metadata, lastModified: new Date() };
      
      // Find the script path
      const scripts = await this.discoverScripts();
      const script = scripts.find(s => s.name === scriptName);
      
      if (!script || !script.path) {
        console.error(chalk.red(`❌ Script path not found: ${scriptName}`));
        return false;
      }

      const metadataPath = this.getMetadataPath(script.path);
      await writeFile(metadataPath, JSON.stringify(updatedMetadata, null, 2));
      
      this.scriptCache.set(scriptName, updatedMetadata);
      
      console.log(chalk.green(`✅ Updated metadata for: ${scriptName}`));
      return true;
    } catch (error) {
      console.error(chalk.red(`❌ Error updating metadata for ${scriptName}:`), error);
      return false;
    }
  }
}
