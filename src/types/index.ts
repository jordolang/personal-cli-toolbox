export interface CLIOptions {
  uiMode?: 'blessed' | 'basic';
  verbose?: boolean;
  debug?: boolean;
}

export interface ScriptExecutionOptions {
  args?: string[];
  env?: string | Record<string, string>;
  dryRun?: boolean;
  timeout?: number;
  workingDirectory?: string;
}

export interface ScriptInfo {
  name: string;
  type: 'script' | 'command' | 'builtin';
  description?: string;
  path?: string;
  executable?: boolean;
  category?: string;
  tags?: string[];
}

export interface ScriptMetadata {
  name: string;
  description: string;
  category: 'setup' | 'utilities' | 'automation' | 'custom';
  version?: string;
  author?: string;
  requirements: {
    runtime: 'shell' | 'python' | 'node' | 'powershell' | 'bash' | 'cmd';
    version?: string;
    dependencies?: string[];
    systemRequirements?: string[];
  };
  parameters?: ScriptParameter[];
  examples?: ScriptExample[];
  created?: Date;
  lastModified?: Date;
  permissions?: {
    user: boolean;
    admin: boolean;
    network: boolean;
  };
  tags?: string[];
  documentation?: string;
}

export interface ScriptParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'file' | 'directory' | 'choice';
  description: string;
  required: boolean;
  default?: any;
  choices?: string[];
  validation?: string; // regex pattern
}

export interface ScriptExample {
  title: string;
  description: string;
  command: string;
  expectedOutput?: string;
}

export interface ScriptExecutionResult {
  success: boolean;
  exitCode: number;
  stdout: string;
  stderr: string;
  executionTime: number;
  metadata: ScriptMetadata;
  startTime: Date;
  endTime: Date;
  error?: Error;
}

export interface ConfigurationValue {
  key: string;
  value: any;
  description?: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  default?: any;
  required?: boolean;
}

export interface SystemInfo {
  platform: string;
  architecture: string;
  nodeVersion: string;
  cliVersion: string;
  processId: number;
  uptime: number;
  workingDirectory: string;
  memoryUsage: {
    heapUsed: number;
    heapTotal: number;
    external: number;
    rss: number;
  };
}

export interface CommandResult {
  success: boolean;
  exitCode?: number;
  stdout?: string;
  stderr?: string;
  executionTime?: number;
  error?: Error;
}

export interface UITheme {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  foreground: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  info: string;
}

export interface MenuItem {
  name: string;
  value: string;
  description?: string;
  icon?: string;
  disabled?: boolean;
  action?: () => Promise<void> | void;
}

export interface ToolboxConfig {
  scriptsDirectory: string;
  defaultTimeout: number;
  maxHistoryEntries: number;
  uiTheme: UITheme;
  enableLogging: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  defaultUIMode: 'blessed' | 'basic';
  autoDiscoverScripts: boolean;
  environment: Record<string, string>;
}

export interface ScriptDiscoveryResult {
  scripts: ScriptInfo[];
  errors: Array<{
    path: string;
    error: string;
  }>;
  totalFound: number;
  totalExecutable: number;
}

export interface ExecutionContext {
  command: string;
  args: string[];
  env: Record<string, string>;
  workingDirectory: string;
  timeout: number;
  dryRun: boolean;
  startTime: Date;
  user: string;
  platform: string;
}

export interface LogEntry {
  timestamp: Date;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  context?: ExecutionContext;
  error?: Error;
  metadata?: Record<string, any>;
}

export type EventType = 
  | 'script_executed'
  | 'script_failed'
  | 'config_updated'
  | 'ui_mode_changed'
  | 'error_occurred'
  | 'cli_started'
  | 'cli_stopped';

export interface ToolboxEvent {
  type: EventType;
  timestamp: Date;
  data: Record<string, any>;
}

export interface PluginInterface {
  name: string;
  version: string;
  description?: string;
  commands?: Record<string, (args: string[]) => Promise<CommandResult>>;
  scripts?: ScriptInfo[];
  initialize?: () => Promise<void>;
  cleanup?: () => Promise<void>;
}

export interface ScriptTemplate {
  name: string;
  extension: string;
  template: string;
  description?: string;
  category?: string;
  variables?: Record<string, string>;
}

export interface NetworkUtilityOptions {
  timeout?: number;
  retries?: number;
  userAgent?: string;
  headers?: Record<string, string>;
}

export interface FileOperationOptions {
  recursive?: boolean;
  force?: boolean;
  backup?: boolean;
  pattern?: string;
  exclude?: string[];
}

export interface SecurityToolOptions {
  algorithm?: string;
  keyLength?: number;
  encoding?: 'hex' | 'base64' | 'utf8';
  salt?: string;
}

export interface PerformanceMetrics {
  executionTime: number;
  memoryUsage: {
    before: NodeJS.MemoryUsage;
    after: NodeJS.MemoryUsage;
    peak: NodeJS.MemoryUsage;
  };
  cpuUsage: {
    user: number;
    system: number;
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  suggestions?: string[];
}

export interface AutoCompleteResult {
  suggestions: string[];
  partial: string;
  context: 'command' | 'script' | 'argument' | 'path';
}

export interface BookmarkEntry {
  name: string;
  command: string;
  description?: string;
  tags?: string[];
  createdAt: Date;
  lastUsed?: Date;
  useCount: number;
}

export interface HistoryEntry {
  id: string;
  command: string;
  args: string[];
  timestamp: Date;
  result: CommandResult;
  executionTime: number;
  workingDirectory: string;
}

export interface Task {
  id: string;
  name: string;
  command: string;
  args: string[];
  schedule?: string; // cron format
  enabled: boolean;
  createdAt: Date;
  lastRun?: Date;
  nextRun?: Date;
  runCount: number;
  successCount: number;
  failureCount: number;
}

export interface BackupInfo {
  path: string;
  timestamp: Date;
  size: number;
  checksum: string;
  type: 'config' | 'scripts' | 'data';
}

export interface ImportExportOptions {
  includeConfig?: boolean;
  includeScripts?: boolean;
  includeHistory?: boolean;
  includeBookmarks?: boolean;
  compression?: boolean;
  encryption?: boolean;
  password?: string;
}

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  updateAvailable: boolean;
  releaseNotes?: string;
  downloadUrl?: string;
  publishedAt?: Date;
}

export interface DiagnosticInfo {
  system: SystemInfo;
  configuration: Partial<ToolboxConfig>;
  scriptsFound: number;
  lastError?: LogEntry;
  performanceMetrics?: PerformanceMetrics;
  dependencies: Record<string, string>;
  permissions: {
    canExecuteScripts: boolean;
    canWriteConfig: boolean;
    canCreateFiles: boolean;
  };
}

// Configuration Management Types
export interface ConfigurationManager {
  load(): Promise<void>;
  save(): Promise<void>;
  get<T>(key: string): T | undefined;
  set<T>(key: string, value: T): void;
  has(key: string): boolean;
  delete(key: string): void;
  getAll(): Record<string, any>;
  reset(): void;
  getProfile(name: string): ProfileConfig | undefined;
  setProfile(name: string, config: ProfileConfig): void;
  getActiveProfile(): string;
  setActiveProfile(name: string): void;
  getAlias(name: string): string | undefined;
  setAlias(name: string, command: string): void;
  deleteAlias(name: string): void;
  listAliases(): Record<string, string>;
}

export interface ProfileConfig {
  name: string;
  description?: string;
  environment: Record<string, string>;
  aliases: Record<string, string>;
  shortcuts: Record<string, string>;
  scriptsDirectory: string;
  autoExecution: AutoExecutionConfig[];
  theme: Partial<UITheme>;
  settings: Record<string, any>;
  created: Date;
  lastUsed?: Date;
}

export interface AutoExecutionConfig {
  name: string;
  description?: string;
  trigger: 'startup' | 'profile_switch' | 'directory_change' | 'time_based';
  condition?: string; // Pattern or expression
  commands: string[];
  environment?: Record<string, string>;
  enabled: boolean;
  priority: number;
}

export interface ConfigurationSchema {
  profiles: Record<string, ProfileConfig>;
  activeProfile: string;
  globalSettings: {
    scriptsDirectory: string;
    configDirectory: string;
    defaultTimeout: number;
    maxHistoryEntries: number;
    enableLogging: boolean;
    logLevel: 'debug' | 'info' | 'warn' | 'error';
    defaultUIMode: 'blessed' | 'basic' | 'enhanced';
    autoDiscoverScripts: boolean;
    backupOnChange: boolean;
    autoUpdate: boolean;
    telemetry: boolean;
  };
  aliases: Record<string, string>;
  shortcuts: Record<string, string>;
  environment: Record<string, string>;
  autoExecution: AutoExecutionConfig[];
  themes: Record<string, UITheme>;
  plugins: PluginConfig[];
  security: SecurityConfig;
  version: string;
  lastModified: Date;
}

export interface PluginConfig {
  name: string;
  version: string;
  enabled: boolean;
  path: string;
  settings?: Record<string, any>;
}

export interface SecurityConfig {
  allowScriptExecution: boolean;
  allowNetworkAccess: boolean;
  allowFileSystemAccess: boolean;
  trustedPaths: string[];
  encryptSensitiveData: boolean;
  requireConfirmation: boolean;
}

export interface ConfigurationBackup {
  timestamp: Date;
  version: string;
  data: ConfigurationSchema;
  checksum: string;
  description?: string;
}

export interface ConfigurationMigration {
  fromVersion: string;
  toVersion: string;
  migrate(config: any): ConfigurationSchema;
  validate(config: any): ValidationResult;
}

export interface EnvironmentVariableConfig {
  name: string;
  value: string;
  description?: string;
  scope: 'global' | 'profile' | 'session';
  encrypted?: boolean;
  required?: boolean;
  defaultValue?: string;
}

export interface ShortcutConfig {
  name: string;
  keys: string;
  command: string;
  description?: string;
  context?: 'global' | 'interactive' | 'script';
  enabled: boolean;
}

export interface ScriptConfig {
  name: string;
  description: string;
  category: string;
  tags: string[];
  path: string;
  executable: boolean;
  requiresConfirmation: boolean;
  timeout: number;
  env: Record<string, string>;
  arguments: Array<{
    name: string;
    description: string;
    required: boolean;
    type: string;
    default?: string;
    validation?: {
      pattern: string;
      message: string;
    };
  }>;
  examples: Array<{
    command: string;
    description: string;
  }>;
  dependencies: Array<{
    name: string;
    description: string;
    command: string;
    installInstructions: string;
  }>;
  errorHandling: {
    retryCount: number;
    retryDelay: number;
    handleError: (error: Error, context: any) => Promise<any>;
  };
}
