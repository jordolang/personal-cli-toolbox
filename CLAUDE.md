# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal CLI Toolbox is a comprehensive TypeScript-based command-line toolkit for automation, productivity, and system management. It features a modular architecture with multiple specialized tools and emphasizes security-first development.

## Common Development Commands

```bash
# Build and Development
npm run build          # Compile TypeScript to JavaScript
npm run dev           # Run TypeScript compiler in watch mode
npm start             # Run the compiled application (dist/index.js)

# Testing
npm test              # Run all tests
npm run test:watch    # Run tests in watch mode
jest path/to/test     # Run a specific test file

# Code Quality
npm run lint          # Check for linting errors
npm run lint:fix      # Auto-fix linting errors
npm run format        # Format code with Prettier

# Cleanup
npm run clean         # Remove dist directory
```

## Architecture Overview

The project uses a modular plugin architecture where each tool/feature is self-contained:

- **CLI Framework** (`src/cli/`): Handles command parsing, UI management, and script execution
- **Core Modules** (`src/core/`): Configuration management, script loading, security utilities
- **Feature Modules**: Each major feature (music, explorer, etc.) has its own directory
- **Security Layer** (`src/core/security/`): Comprehensive input validation and security checks

### Key Architectural Patterns

1. **Plugin System**: Scripts are dynamically loaded from the `/scripts` directory
2. **Multi-UI Support**: Three UI modes (Enhanced, Blessed, Basic) selected based on terminal capabilities
3. **Configuration Profiles**: Support for multiple configuration profiles with aliases
4. **Security Validation**: All user inputs pass through security validators before execution

## Critical Security Considerations

This project implements defense-in-depth security. When modifying code:

1. **Always validate user inputs** using the security utilities:
   ```typescript
   import { validateInput, sanitizePath } from './core/security/inputValidator';
   ```

2. **Use secure command execution**:
   ```typescript
   import { executeSecureCommand } from './core/security/commandExecutor';
   ```

3. **Path operations must use sanitization**:
   ```typescript
   const safePath = sanitizePath(userInput);
   ```

4. **Never construct shell commands with string concatenation** - use parameterized execution

## Module-Specific Guidelines

### Gist Parser (`/gist_parser`)
- Python-based module for parsing GitHub gists
- Uses interactive prompt system for user queries
- Implements markdown parsing with code block extraction

### Music Module (`/src/music`)
- Integrates with yt-dlp for downloading
- Handles metadata enhancement and file organization
- Implements retry logic and error recovery

### File Explorer (`/src/explorer`)
- Supports multiple protocols (FTP, SMB, WebDAV, NFS)
- Implements secure path traversal prevention
- Uses protocol-specific authentication

### Device Unlock Toolkit
- Handles Android/iOS device operations
- Implements secure ADB/libimobiledevice communication
- Validates all device identifiers

## Testing Requirements

- All new features must include unit tests
- Security-critical functions require integration tests
- Use Jest mocks for external dependencies
- Test file naming: `*.test.ts` or `*.spec.ts`

## Common Development Tasks

### Adding a New Command
1. Create script in `/scripts` directory
2. Export a `run()` function
3. Add metadata export with name, description, and category
4. Test with `npm start` and select your script

### Adding a New Core Module
1. Create directory under `/src/`
2. Add `index.ts` with main exports
3. Update `src/types/index.ts` if new types needed
4. Add unit tests in `/tests/`

## Performance Considerations

- Use lazy loading for large modules
- Implement caching for repeated operations
- Stream large files instead of loading into memory
- Use worker threads for CPU-intensive tasks

## Error Handling Patterns

Always provide meaningful error messages:
```typescript
try {
  // operation
} catch (error) {
  throw new Error(`Failed to ${action}: ${error.message}`);
}
```

## Known Limitations

- Git operations use sync methods (performance impact on large repos)
- Some network protocols have limited error recovery
- Terminal UI modes have varying feature support
- Windows path handling requires special attention

## Important Documentation

- `README.md` - Complete project overview and usage
- `SECURITY.md` - Security policies and vulnerability reporting
- `docs/` - Detailed security implementation guides
- Module-specific README files in each directory