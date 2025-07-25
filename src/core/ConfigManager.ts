import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import {
  ConfigurationManager,
  ConfigurationSchema,
  ProfileConfig
} from '../types';

export class ConfigManager implements ConfigurationManager {
  private config: ConfigurationSchema;
  private configDir: string;
  private configFile: string;

  constructor() {
    this.configDir = path.join(process.env['HOME'] || process.env['USERPROFILE'] || '', '.config', 'cli-toolbox');
    this.configFile = path.join(this.configDir, 'config.yaml');
    this.config = this.loadConfig();
  }

  private loadConfig(): ConfigurationSchema {
    if (!fs.existsSync(this.configFile)) {
      fs.mkdirSync(this.configDir, { recursive: true });
      const defaultConfig: ConfigurationSchema = {
        profiles: {},
        activeProfile: '',
        globalSettings: {
          scriptsDirectory: '',
          configDirectory: this.configDir,
          defaultTimeout: 30000,
          maxHistoryEntries: 100,
          enableLogging: false,
          logLevel: 'info',
          defaultUIMode: 'enhanced',
          autoDiscoverScripts: true,
          backupOnChange: false,
          autoUpdate: false,
          telemetry: false,
        },
        aliases: {},
        shortcuts: {},
        environment: {},
        autoExecution: [],
        themes: {},
        plugins: [],
        security: {
          allowScriptExecution: true,
          allowNetworkAccess: true,
          allowFileSystemAccess: true,
          trustedPaths: [],
          encryptSensitiveData: false,
          requireConfirmation: true
        },
        version: '1.0.0',
        lastModified: new Date()
      };
      this.saveConfig(defaultConfig);
      return defaultConfig;
    }

    const fileContent = fs.readFileSync(this.configFile, 'utf8');
    return yaml.load(fileContent) as ConfigurationSchema;
  }

  private saveConfig(config: ConfigurationSchema): void {
    config.lastModified = new Date();
    const yamlStr = yaml.dump(config);
    fs.writeFileSync(this.configFile, yamlStr, 'utf8');
  }

  async load(): Promise<void> {
    this.config = this.loadConfig();
  }

  async save(): Promise<void> {
    this.saveConfig(this.config);
  }

  get<T>(key: string): T | undefined {
    return (this.config as any)[key];
  }

  set<T>(key: string, value: T): void {
    (this.config as any)[key] = value;
  }

  has(key: string): boolean {
    return (this.config as any).hasOwnProperty(key);
  }

  delete(key: string): void {
    delete (this.config as any)[key];
  }

  getAll(): Record<string, any> {
    return this.config;
  }

  reset(): void {
    this.config = this.loadConfig();
  }

  getProfile(name: string): ProfileConfig | undefined {
    return this.config.profiles[name];
  }

  setProfile(name: string, config: ProfileConfig): void {
    this.config.profiles[name] = config;
  }

  getActiveProfile(): string {
    return this.config.activeProfile;
  }

  setActiveProfile(name: string): void {
    this.config.activeProfile = name;
  }

  getAlias(name: string): string | undefined {
    return this.config.aliases[name];
  }

  setAlias(name: string, command: string): void {
    this.config.aliases[name] = command;
  }

  deleteAlias(name: string): void {
    delete this.config.aliases[name];
  }

  listAliases(): Record<string, string> {
    return this.config.aliases;
  }
}

