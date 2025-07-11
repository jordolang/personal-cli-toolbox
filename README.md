# Personal CLI Toolbox

A comprehensive personal CLI toolbox for automation and productivity, built with TypeScript for cross-platform compatibility.

## 🚀 Quick Start

1. **Install Dependencies**
   ```bash
   ./bootstrap/install.sh
   ```

2. **Build the Project**
   ```bash
   npm run build
   ```

3. **Start Using**
   ```bash
   npm start
   # or if installed globally
   pct --help
   ```

## 📁 Project Structure

```
personal-cli-toolbox/
├── bootstrap/          # Installation and setup scripts
│   └── install.sh
├── src/               # Source code
│   ├── cli/           # CLI interface and commands
│   ├── core/          # Core functionality and utilities
│   ├── scripts/       # Script modules
│   └── ui/            # User interface components
├── config/            # Configuration files
├── scripts/           # Utility scripts
│   ├── setup/         # Setup scripts
│   ├── utilities/     # Utility scripts
│   └── automation/    # Automation scripts
├── tests/             # Test files
└── package.json       # Node.js project configuration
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

## 📦 Features

- **Cross-platform compatibility** - Works on Windows, macOS, and Linux
- **TypeScript support** - Full TypeScript development environment
- **Modular architecture** - Organized code structure for easy maintenance
- **Testing framework** - Jest testing setup
- **Code quality tools** - ESLint and Prettier configuration
- **Build automation** - Automated build and development workflows

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## 📝 License

MIT License - see the LICENSE file for details.
