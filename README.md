# CLI Toolbox

A comprehensive personal CLI toolbox for automation and productivity, built with TypeScript, Commander.js, Inquirer.js, and Blessed.

## 🚀 Features

### ✨ Core Features
- **Interactive Mode**: Rich terminal UI with navigation menus
- **Direct Command Execution**: Run scripts and commands directly
- **Script Discovery**: Automatically discovers and lists available scripts
- **Multiple UI Modes**: Choose between rich UI (Blessed) or basic prompts (Inquirer)
- **Dry Run Support**: Preview commands before execution
- **Type Safety**: Full TypeScript implementation
- **Cross-Platform**: Works on Windows, macOS, and Linux

### 🎯 Interactive Mode
- **Blessed UI**: Rich terminal interface with menus and real-time information
- **Basic UI**: Simple prompt-based interface for basic terminals
- **Menu Navigation**: Arrow keys, Enter to select, Esc/Q to exit
- **Real-time System Information**: Live memory, CPU, and system stats
- **Help Documentation**: Built-in help system

### 🔧 Command Features
- **Script Execution**: Support for .js, .ts, .py, .sh, .bat, .ps1 files
- **Argument Passing**: Pass arguments to scripts and commands
- **Environment Variables**: Set custom environment variables
- **Timeout Control**: Configurable execution timeouts
- **Error Handling**: Comprehensive error reporting and recovery

## 🚀 Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Build the Project**
   ```bash
   npm run build
   ```

3. **Start Using**
   ```bash
   # Interactive mode (default)
   node dist/index.js
   
   # Show help
   node dist/index.js --help
   
   # Test installation
   node dist/index.js hello
   ```

## 🎮 Usage

### Basic Commands

#### Interactive Mode (Default)
```bash
# Start interactive mode with rich UI
cli-toolbox

# Start interactive mode with basic prompts
cli-toolbox --ui-mode basic

# Explicitly start interactive mode
cli-toolbox interactive
```

#### Direct Command Execution
```bash
# Execute a script
cli-toolbox run system-info

# Execute with arguments
cli-toolbox run my-script --args "arg1 arg2"

# Dry run (preview mode)
cli-toolbox run system-info --dry-run

# Execute with environment variables
cli-toolbox run deploy --env '{"NODE_ENV":"production"}'
```

#### System Information
```bash
# Display comprehensive system information
cli-toolbox info
```

#### Script Management
```bash
# List all available scripts and commands
cli-toolbox list

# List only scripts
cli-toolbox list --type script

# List only commands
cli-toolbox list --type command
```

### Example Usage

```bash
# Test the CLI
$ node dist/index.js hello
🚀 Hello from Personal CLI Toolbox!
✨ Your toolbox is ready to use.
💡 Try running "cli-toolbox" to start interactive mode

# Show system information
$ node dist/index.js info
📊 System Information:
Platform: win32
Node.js Version: v18.17.0
Architecture: x64
Memory Usage: 15 MB
Working Directory: /path/to/project
CLI Version: 1.0.0

# List available scripts
$ node dist/index.js list
📋 Available Scripts and Commands
══════════════════════════════════════════════════

⚡ COMMAND
────────────────────
⚡ npm - Node Package Manager
⚡ git - Git version control
⚡ node - Node.js runtime

📜 SCRIPT
────────────────────
🟨 system-info - .js script
🐍 disk-usage - .py script

📊 Total: 5 items
```

## 📁 Project Structure

```
personal-cli-toolbox/
├── src/
│   ├── cli/
│   │   ├── index.ts          # Main CLI class
│   │   ├── interactive.ts    # Interactive mode with Inquirer
│   │   ├── script-runner.ts  # Script execution engine
│   │   └── ui-manager.ts     # Blessed UI manager
│   ├── types/
│   │   └── index.ts          # TypeScript type definitions
│   └── index.ts              # Application entry point
├── scripts/
│   ├── system-info.js        # System information script
│   └── disk-usage.py         # Disk usage analysis script
├── tests/
│   └── cli.test.ts           # Test suite
├── dist/                     # Compiled JavaScript
├── package.json
├── tsconfig.json
└── README.md
```

## 🛠️ Development

### Available Scripts

- `npm run build` - Build the TypeScript project
- `npm run dev` - Start development mode with watch
- `npm run test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run lint` - Lint TypeScript files
- `npm run lint:fix` - Fix linting issues
- `npm run format` - Format code with Prettier
- `npm run clean` - Clean build artifacts

### Prerequisites

- Node.js >= 16.0.0
- npm or yarn

## 🏗️ Architecture

### Core Components

#### CLI Framework (`src/cli/index.ts`)
- **Commander.js**: Command-line parsing and argument handling
- **Type Safety**: Full TypeScript implementation
- **Error Handling**: Comprehensive error management
- **Plugin Support**: Extensible architecture

#### Interactive Mode (`src/cli/interactive.ts`)
- **Inquirer.js**: Interactive prompts and menus
- **Navigation**: Arrow key navigation and selection
- **Validation**: Input validation and error handling
- **Flow Control**: Multi-step workflows

#### Script Runner (`src/cli/script-runner.ts`)
- **Multi-format Support**: Execute various script types
- **Environment Management**: Custom environment variables
- **Process Management**: Timeout control and cleanup
- **Discovery**: Automatic script detection

#### UI Manager (`src/cli/ui-manager.ts`)
- **Blessed**: Rich terminal user interface
- **Real-time Updates**: Live system information
- **Responsive Design**: Adaptive to terminal size
- **Theming**: Customizable color schemes

### Dependencies

#### Core Dependencies
- **chalk**: Terminal colors and styling
- **commander**: Command-line interface framework
- **inquirer**: Interactive command-line prompts
- **blessed**: Terminal UI library
- **@types/node**: Node.js type definitions

#### Development Dependencies
- **typescript**: TypeScript compiler
- **@types/inquirer**: Inquirer.js type definitions
- **@types/blessed**: Blessed type definitions
- **eslint**: Code linting
- **prettier**: Code formatting
- **jest**: Testing framework

## 📦 Script Support

Scripts are automatically discovered from the `./scripts` directory.

### Supported Script Types
- **JavaScript** (.js): Executed with Node.js
- **TypeScript** (.ts): Executed with ts-node
- **Python** (.py): Executed with python
- **Shell** (.sh): Executed with bash
- **Batch** (.bat): Executed with cmd
- **PowerShell** (.ps1): Executed with powershell

### Example Scripts

**JavaScript Script** (`scripts/hello.js`):
```javascript
#!/usr/bin/env node
console.log('Hello from JavaScript!');
console.log('Arguments:', process.argv.slice(2));
```

**Python Script** (`scripts/disk-usage.py`):
```python
#!/usr/bin/env python3
import sys
import shutil

def main():
    print("💿 Disk Usage Report")
    total, used, free = shutil.disk_usage('.')
    print(f"Total: {total // (1024**3)} GB")
    print(f"Used: {used // (1024**3)} GB")
    print(f"Free: {free // (1024**3)} GB")

if __name__ == "__main__":
    main()
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

MIT License - see the LICENSE file for details.

---

**Happy Coding! 🚀**
