# Gist-to-Script Converter - Requirements Document

## Project Overview

The Gist-to-Script Converter is a CLI feature that will be integrated into the Personal CLI Toolbox to automatically download GitHub Gists and convert them into executable scripts with appropriate metadata and configuration for local execution.

## 1. Supported Gist Formats

### 1.1 GitHub Gist Types
- **Public Gists**: Accessible without authentication
- **Private Gists**: Require GitHub authentication (Personal Access Token)
- **Anonymous Gists**: Public gists without an associated GitHub user
- **User Gists**: Gists associated with a specific GitHub user account

### 1.2 Multi-file Support
- **Single-file Gists**: Convert the single file to an executable script
- **Multi-file Gists**: 
  - Primary execution strategy: Identify main executable file by extension priority
  - Secondary files: Store as supporting resources in same directory
  - Configuration files: Preserve alongside main script

### 1.3 File Format Detection
- **Supported Extensions**: `.js`, `.ts`, `.py`, `.sh`, `.bat`, `.ps1`, `.cmd`, `.go`, `.rb`, `.php`
- **Extension Priority** (for multi-file gists):
  1. Shell scripts (`.sh`, `.bat`, `.ps1`, `.cmd`)
  2. Scripting languages (`.py`, `.js`, `.ts`, `.rb`, `.php`)
  3. Compiled languages (`.go`, `.c`, `.cpp`)
  4. Configuration/Data files (`.json`, `.yaml`, `.xml`, `.md`)

## 2. Target Script Formats

### 2.1 Primary Script Types
- **Bash Scripts** (`.sh`): Linux/macOS shell scripts
- **PowerShell Scripts** (`.ps1`): Windows PowerShell scripts  
- **Batch Scripts** (`.bat`, `.cmd`): Windows command scripts
- **Python Scripts** (`.py`): Cross-platform Python scripts
- **JavaScript/Node.js** (`.js`): Node.js executable scripts
- **TypeScript** (`.ts`): TypeScript scripts (require ts-node)

### 2.2 Script Runtime Detection
```typescript
interface RuntimeMapping {
  '.sh': 'bash',
  '.ps1': 'powershell',
  '.bat': 'cmd',
  '.cmd': 'cmd', 
  '.py': 'python',
  '.js': 'node',
  '.ts': 'node', // with ts-node
  '.rb': 'ruby',
  '.php': 'php',
  '.go': 'go' // requires compilation
}
```

### 2.3 Cross-platform Compatibility
- **Windows**: Prioritize `.ps1`, `.bat`, `.cmd`, `.py`, `.js`
- **Linux/macOS**: Prioritize `.sh`, `.py`, `.js`, `.rb`
- **Universal**: Python and Node.js scripts work across platforms

## 3. Execution Patterns

### 3.1 Sequential Execution (Default)
- Execute files in dependency order
- Main script first, followed by cleanup/post-processing scripts
- Support for pre-execution setup scripts

### 3.2 Conditional Execution
- Parse script headers for execution conditions
- Environment-based execution (dev/prod/test)
- Platform-specific execution paths
- Permission-based execution controls

### 3.3 Parallel Execution
- Support for independent script execution
- Thread-safe execution for non-conflicting scripts
- Resource isolation and management
- Configurable concurrency limits

### 3.4 Execution Metadata
```typescript
interface ExecutionPattern {
  type: 'sequential' | 'conditional' | 'parallel';
  dependencies?: string[];
  conditions?: {
    platform?: string[];
    environment?: Record<string, string>;
    permissions?: string[];
  };
  order?: number;
  timeout?: number;
  retries?: number;
}
```

## 4. Input/Output Interfaces

### 4.1 CLI Command Structure
```bash
# Basic gist import
cli-toolbox gist import <gist-id> [options]

# Import with custom name
cli-toolbox gist import <gist-id> --name "custom-script-name"

# Import to specific category
cli-toolbox gist import <gist-id> --category automation

# Import private gist
cli-toolbox gist import <gist-id> --token <github-token>

# Import by URL
cli-toolbox gist import https://gist.github.com/user/gist-id

# Batch import from user
cli-toolbox gist import-user <username> [--filter <pattern>]

# List imported gists
cli-toolbox gist list

# Update existing gist-based script
cli-toolbox gist update <script-name>

# Remove gist-based script
cli-toolbox gist remove <script-name>
```

### 4.2 Input Parameters
```typescript
interface GistImportOptions {
  gistId: string;
  name?: string;
  category?: 'setup' | 'utilities' | 'automation' | 'custom';
  token?: string; // GitHub Personal Access Token
  overwrite?: boolean;
  dryRun?: boolean;
  includeMetadata?: boolean;
  executionPattern?: ExecutionPattern;
  targetRuntime?: string;
  installDependencies?: boolean;
}
```

### 4.3 Output Formats
- **Script Files**: Converted executable scripts in appropriate directories
- **Metadata Files**: JSON metadata files with gist information
- **Configuration Files**: Runtime-specific configuration files
- **Documentation**: Auto-generated README files with usage instructions

### 4.4 Status Reporting
```typescript
interface ImportResult {
  success: boolean;
  gistId: string;
  scriptName: string;
  filesImported: string[];
  category: string;
  runtime: string;
  errors?: string[];
  warnings?: string[];
  metadata: {
    originalUrl: string;
    importedAt: Date;
    lastUpdated: Date;
    filesCount: number;
    size: number;
  };
}
```

## 5. Edge Cases and Limitations

### 5.1 Network and API Limitations
- **Rate Limiting**: GitHub API rate limits (5000/hour authenticated, 60/hour unauthenticated)
- **Large Gists**: Files larger than 1MB may be truncated by GitHub API
- **Network Failures**: Implement retry logic with exponential backoff
- **API Changes**: Handle GitHub API version changes gracefully

### 5.2 File System Limitations
- **Long Filenames**: Handle OS-specific filename length limits
- **Special Characters**: Sanitize filenames for cross-platform compatibility
- **Reserved Names**: Avoid OS-reserved filenames (CON, PRN, AUX on Windows)
- **Path Length**: Handle Windows MAX_PATH limitations

### 5.3 Security Considerations
- **Malicious Code**: Warn users about executing untrusted scripts
- **Permission Escalation**: Prevent automatic privilege escalation
- **Sandbox Execution**: Consider optional sandbox mode for script testing
- **Token Security**: Secure storage of GitHub Personal Access Tokens

### 5.4 Content Processing Limitations
- **Binary Files**: Skip or warn about binary files in gists
- **Large Files**: Handle files exceeding reasonable size limits
- **Encoding Issues**: Handle non-UTF8 encoded files gracefully
- **Broken Syntax**: Validate script syntax before import where possible

### 5.5 Runtime Dependencies
- **Missing Interpreters**: Check for required runtime availability
- **Version Compatibility**: Handle interpreter version requirements
- **System Dependencies**: Identify and warn about missing system tools
- **Package Dependencies**: Parse and optionally install package dependencies

### 5.6 Update and Synchronization
- **Gist Updates**: Track gist revisions and handle updates
- **Conflict Resolution**: Handle local modifications vs. upstream changes
- **Version Control**: Maintain history of imported gist versions
- **Cleanup**: Remove orphaned files when gists are updated

### 5.7 Multi-platform Considerations
- **Shebang Handling**: Process Unix shebang lines appropriately
- **Line Endings**: Convert line endings for target platform
- **Path Separators**: Handle path separator differences
- **Case Sensitivity**: Handle case-sensitive vs case-insensitive filesystems

## 6. Configuration Schema

### 6.1 Global Configuration
```typescript
interface GistConverterConfig {
  defaultCategory: string;
  autoInstallDependencies: boolean;
  securityLevel: 'strict' | 'moderate' | 'permissive';
  maxFileSize: number; // in bytes
  maxFilesPerGist: number;
  timeoutSeconds: number;
  retryAttempts: number;
  githubToken?: string;
  targetRuntimes: string[];
  executionDefaults: ExecutionPattern;
}
```

### 6.2 Script Metadata Schema
```typescript
interface GistScriptMetadata extends ScriptMetadata {
  gist: {
    id: string;
    url: string;
    owner: string;
    description: string;
    public: boolean;
    files: Array<{
      filename: string;
      language: string;
      size: number;
      truncated: boolean;
    }>;
    createdAt: Date;
    updatedAt: Date;
    revision: string;
  };
  import: {
    importedAt: Date;
    importedBy: string;
    options: GistImportOptions;
    localModifications: boolean;
  };
  execution: ExecutionPattern;
}
```

## 7. Implementation Architecture

### 7.1 Core Components
- **GistClient**: GitHub API client for fetching gist data
- **ScriptConverter**: Converts gist files to executable scripts
- **MetadataManager**: Manages script metadata and configuration
- **ExecutionEngine**: Handles different execution patterns
- **DependencyResolver**: Analyzes and resolves script dependencies

### 7.2 Integration Points
- **CLI Interface**: Extends existing CLI command structure
- **Script Manager**: Integrates with existing ScriptManager class
- **Configuration**: Extends existing configuration system
- **File System**: Uses existing script directory structure

### 7.3 Error Handling Strategy
- **Graceful Degradation**: Continue operation when non-critical errors occur
- **User Feedback**: Provide clear, actionable error messages
- **Logging**: Comprehensive logging for debugging
- **Recovery**: Implement rollback mechanisms for failed imports

## 8. Testing Requirements

### 8.1 Unit Tests
- GitHub API client functionality
- Script conversion logic
- Metadata management
- Error handling scenarios

### 8.2 Integration Tests
- End-to-end gist import workflow
- Multi-file gist handling
- Cross-platform compatibility
- Authentication scenarios

### 8.3 Performance Tests
- Large gist handling
- Concurrent import operations
- Network timeout scenarios
- Memory usage optimization

## 9. Documentation Requirements

### 9.1 User Documentation
- Command usage examples
- Configuration options
- Troubleshooting guide
- Security best practices

### 9.2 Developer Documentation
- API documentation
- Architecture overview
- Extension points
- Contributing guidelines

## 10. Future Enhancements

### 10.1 Advanced Features
- **Smart Scheduling**: Automatic gist update checking
- **Template System**: Convert gists to reusable templates
- **Dependency Graph**: Visual dependency mapping
- **Integration Hub**: Connect with other code sharing platforms

### 10.2 Performance Optimizations
- **Caching**: Cache frequently accessed gists
- **Compression**: Compress stored gist data
- **Lazy Loading**: Load gist content on-demand
- **Background Updates**: Update gists in background

This requirements document provides a comprehensive foundation for implementing the gist-to-script converter feature within the Personal CLI Toolbox framework.
