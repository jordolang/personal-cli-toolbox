# CLI Toolbox

**A comprehensive suite of command-line tools for automation, productivity, and system management**

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node.js](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-4.x-blue.svg)
![Python](https://img.shields.io/badge/Python-3.8%2B-yellow.svg)

The Personal CLI Toolbox is a modular collection of specialized command-line tools designed to streamline various workflows including automation, music downloading, OSINT research, device management, and more. Built with modern technologies and following best practices for reliability, security, and usability.

## 🚀 Features

##  Modules

This toolbox is organized into several modules, each providing a distinct set of functionalities:

- **[Core CLI Framework](#-core-cli-framework)**: The foundation of the toolbox, providing the main CLI interface, script management, and user interface.
- **[Music Downloader](#-music-downloader)**: A comprehensive tool for downloading music from various sources with metadata and album art support.
- **[Gist Parser](#-gist-parser)**: A modular system for fetching, analyzing, and processing GitHub gists.
- **[Device Unlock Toolkit](#-device-unlock-toolkit)**: A professional toolkit for unlocking and recovering data from mobile devices.
- **[Mobile Tracker](#-mobile-tracker)**: An OSINT tool for phone number analysis and geographic location tracking.

---

### ✨ Core CLI Framework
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

## 💿 Installation

### 🚀 Quick Install (Recommended)

**1. Clone the repository:**

```bash
git clone https://github.com/jordolang/personal-cli-toolbox.git
cd personal-cli-toolbox
```

**2. Run the bootstrap installer:**

```bash
# Make the installer executable
chmod +x bootstrap/install.sh

# Run the installer
./bootstrap/install.sh
```

This will:
- Detect your operating system and architecture
- Install necessary dependencies
- Download and install the `pct` command to `~/bin`
- Add `~/bin` to your PATH

**3. Verify installation:**

```bash
# Test the installation
pct --help

# Or start interactive mode
pct
```

### 🛠️ Manual Installation

**1. Clone and setup:**

```bash
git clone https://github.com/jordolang/personal-cli-toolbox.git
cd personal-cli-toolbox
```

**2. Install Node.js dependencies:**

```bash
npm install
```

**3. Build the project:**

```bash
npm run build
```

**4. Test the installation:**

```bash
# Interactive mode (default)
node dist/index.js

# Show help
node dist/index.js --help

# Test basic functionality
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

## 📱 Module Details

### 🎵 Music Downloader

**Location:** `CLI-Music-Downloader/` and `src/music/`

A comprehensive music downloading solution with robust error handling, input validation, and user-friendly error reporting.

**Key Features:**
- **Smart Downloads**: High-quality audio extraction from YouTube and other sources
- **Metadata Enhancement**: Automatic fetching of metadata and album art from iTunes, MusicBrainz, Shazam, and other sources
- **Advanced Album Art Processing**: Primary iTunes API (600x600px), fallback Google Images with quality filtering
- **Comprehensive Validation**: Phone number validation and formatting with multiple format options
- **Error Handling**: Comprehensive error handling with detailed error reporting

**Usage Examples:**
```bash
# Basic download
download_music "The Beatles Hey Jude"

# Download with enhanced metadata
download_music "Adele Rolling in the Deep" --metadata-source musicbrainz

# Skip metadata enhancement
download_music "Queen Bohemian Rhapsody" --skip-metadata

# Force metadata refresh
download_music "Pink Floyd Comfortably Numb" --force-metadata
```

**Installation:**
```bash
cd CLI-Music-Downloader
./scripts/install.sh
```

**Documentation:** [Music Downloader README](src/music/README.md)

---

### 📝 Gist Parser

**Location:** `gist_parser/`

A modular parser system designed to fetch, analyze, and process GitHub gists with intelligent file ordering and multi-language support.

**Key Features:**
- **GitHub API Integration**: Fetch gist content via HTTPS authentication
- **Multi-Language Support**: Parse Python, JavaScript, Bash, and configuration files
- **Intelligent File Ordering**: Dependency-based execution order using topological sorting
- **Metadata Extraction**: Comments, instructions, dependencies
- **Extensible Architecture**: Plugin-based parser system

**Usage Examples:**
```bash
# Parse a gist and display analysis
python main.py https://gist.github.com/username/gist_id

# Export as executable script
python main.py abc123def456 output_script.sh

# Set GitHub token for private gists
export GITHUB_TOKEN="your_github_token_here"
python main.py private_gist_id
```

**Installation:**
```bash
cd gist_parser
pip install -r requirements.txt
```

**Documentation:** [Gist Parser README](gist_parser/README.md)

---

### 📱 Device Unlock Toolkit

**Location:** `device-unlock-toolkit/`

A professional mobile device unlocking and recovery toolkit with wide device support and multiple unlock methods.

**Key Features:**
- **Wide Device Support**: Unlock devices from Apple, Samsung, Google, LG, and more
- **Multiple Unlock Methods**: FRP bypass, carrier unlock, screen lock removal
- **Advanced Data Recovery**: Recover deleted files, photos, contacts, messages
- **Device Restoration**: Fix boot loops, black screens, and soft-bricks
- **User-Friendly Interface**: Available in both GUI and CLI modes

**Usage Examples:**
```bash
# Launch GUI mode
python main.py --gui

# CLI mode with device detection
device-unlock-toolkit --detect

# Help and available commands
device-unlock-toolkit --help
```

**Installation:**
```bash
cd device-unlock-toolkit
pip install -r requirements.txt
python setup.py install
```

**Documentation:** [Device Unlock Toolkit README](device-unlock-toolkit/README.md)

---

### 🕵️ Mobile Tracker

**Location:** `mobile-tracker/`

An enhanced OSINT (Open Source Intelligence) tool for phone number analysis with detailed geographic location data.

**Key Features:**
- **Basic Phone Analysis**: Phone number validation, country code identification, carrier lookup
- **Enhanced Geographic Information**: Detailed address formatting via OpenCage API
- **Comprehensive Validation**: Advanced number validation with detailed error reporting
- **Multiple Output Formats**: Terminal output, markdown reports, batch processing
- **Timezone Information**: Primary timezone and current local time

**Usage Examples:**
```bash
# Basic analysis
python mobile-tracker.py "+1-740-616-6798"

# Generate markdown report
python mobile-tracker.py "+44 20 7946 0958" --markdown

# Batch processing
python mobile-tracker.py --batch numbers.txt

# Phone number validation
python phonenumber_validator.py --interactive
```

**Installation:**
```bash
cd mobile-tracker
pip install -r requirements.txt
export OPENCAGE_API_KEY="your_api_key_here"
```

**Documentation:** [Mobile Tracker README](mobile-tracker/README.md)

---

## 🛠️ Troubleshooting

For common issues and frequently asked questions, see the [Troubleshooting Guide](TROUBLESHOOTING.md).

**Quick Solutions:**
- **`pct` command not found**: Ensure `~/bin` is in your PATH and restart your terminal
- **Script execution fails**: Check file permissions with `chmod +x scripts/your-script.sh`
- **Module-specific issues**: Refer to individual module README files for detailed troubleshooting

## 🔒 Security

**Personal CLI Toolbox implements comprehensive security measures to protect against common vulnerabilities:**

### Security Features
- **Command Injection Prevention**: Shell metacharacter filtering and command whitelisting
- **Path Traversal Protection**: Path normalization and directory traversal blocking
- **Input Validation**: Comprehensive sanitization of all user inputs
- **File System Security**: Filename sanitization and extension validation
- **Dependency Security**: Regular vulnerability scanning and secure dependency management

### Security Documentation
- **[Security Policy](SECURITY.md)**: Vulnerability reporting and security practices
- **[Security Guidelines](docs/security-guidelines.md)**: Development security checklist and best practices
- **[Security Testing](docs/security-testing.md)**: Comprehensive security testing procedures
- **[Dependency Management](docs/dependency-management.md)**: Secure dependency update procedures

### Reporting Security Issues
If you discover a security vulnerability, please review our [Security Policy](SECURITY.md) for responsible disclosure guidelines. **Do not create public GitHub issues for security vulnerabilities.**

### Security Best Practices for Users
- **Keep Updated**: Always use the latest version for security fixes
- **Secure Environment**: Run in isolated environments when processing untrusted input
- **Input Validation**: Be cautious with script files and user input from untrusted sources
- **Minimal Permissions**: Run with only necessary system permissions
- **Monitor Activity**: Review logs for any suspicious command execution attempts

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
