# Music Downloader with Error Handling & Validation

A comprehensive music downloading solution with robust error handling, input validation, and user-friendly error reporting for the Personal CLI Toolbox.

## Features

### ✅ Comprehensive Error Handling
- **Custom Error Classes**: Specific error types for different failure scenarios
- **Detailed Error Context**: Tracking operation details, timestamps, and environment info
- **User-Friendly Messages**: Clear, actionable error messages with suggestions
- **Error Recovery**: Automatic retry mechanisms and recovery suggestions

### ✅ Input Validation & Security
- **Query Sanitization**: Prevents command injection and malicious input
- **Path Validation**: Prevents directory traversal attacks
- **Format Validation**: Ensures only supported audio formats are used
- **Length Limits**: Prevents excessively long inputs that could cause issues

### ✅ Dependency Management
- **Automatic Detection**: Checks for required dependencies (Python, yt-dlp, FFmpeg)
- **Alternative Checking**: Falls back to alternative tools when available
- **Clear Instructions**: Provides installation guidance for missing dependencies

### ✅ File System Safety
- **Permission Checking**: Validates write permissions before operations
- **Directory Creation**: Safely creates output directories with proper error handling
- **Unique Naming**: Prevents file conflicts with automatic name generation
- **Disk Space Awareness**: Basic checks for available storage

### ✅ Network Error Handling
- **Connection Validation**: Handles network connectivity issues gracefully
- **Timeout Management**: Prevents hanging operations
- **Retry Logic**: Automatic retries for transient network issues

### ✅ Logging & Debugging
- **Structured Logging**: Comprehensive logging with different severity levels
- **File & Console Output**: Logs to both file and console with color coding
- **Error Tracking**: Unique error IDs for easy troubleshooting
- **Debug Information**: Detailed context for development and support

### ✅ Markdown Configuration Validation
- **Format Validation**: Validates markdown configuration files
- **Code Block Checking**: Validates JSON/YAML within markdown
- **Header Hierarchy**: Ensures proper markdown structure
- **Link Validation**: Checks for malformed links and URLs

## Installation

```bash
# Clone the repository
git clone https://github.com/jordolang/personal-cli-toolbox.git
cd personal-cli-toolbox

# Install dependencies
npm install

# Install system dependencies
# Python
python --version || python3 --version

# yt-dlp (recommended) or youtube-dl
pip install yt-dlp

# FFmpeg
# Ubuntu/Debian: sudo apt install ffmpeg
# macOS: brew install ffmpeg
# Windows: Download from https://ffmpeg.org
```

## Usage

### Basic Usage

```bash
# Download a song with default settings
download_music "The Beatles Hey Jude"

# Download in specific format
download_music -f flac "Queen Bohemian Rhapsody"

# Download to specific directory
download_music -o ~/Downloads "Pink Floyd Comfortably Numb"

# Download with specific quality
download_music -q best "Led Zeppelin Stairway to Heaven"
```

### Advanced Options

```bash
# Skip artwork embedding
download_music --no-artwork "Nirvana Smells Like Teen Spirit"

# Overwrite existing files
download_music --overwrite "The Rolling Stones Paint It Black"

# Combine multiple options
download_music -f wav -o ~/Music/Classical -q best "Bach Brandenburg Concerto"
```

### Help & Information

```bash
# Show help
download_music --help

# Show version
download_music --version
```

## Error Handling Examples

### Input Validation Errors

```bash
# Empty query
$ download_music ""
❌ Error [ABC123-DEF45]: music_download failed

🔍 Input Validation Issue:
   Song query cannot be empty

💡 Suggestion: Provide a song title and artist (e.g., "Queen Bohemian Rhapsody")

🛠️  Troubleshooting Steps:
   1. Check your input format and try again
   2. Remove any special characters from your query
   3. Ensure the song query includes both artist and title
```

### Dependency Errors

```bash
# Missing yt-dlp
$ download_music "Test Song"
❌ Error [GHI789-JKL01]: music_download failed

📦 Missing Dependency:
   Missing dependency: yt-dlp

💡 Suggestion: Install with: pip install yt-dlp

🛠️  Troubleshooting Steps:
   1. Install the missing dependency mentioned above
   2. Ensure the dependency is in your system PATH
   3. Restart your terminal after installation
```

### Permission Errors

```bash
# No write permission
$ download_music -o /root/music "Test Song"
❌ Error [MNO234-PQR56]: music_download failed

🔒 Permission Issue:
   Permission denied: Cannot write to /root/music

💡 Suggestion: Check file/directory permissions or run with appropriate privileges

🛠️  Troubleshooting Steps:
   1. Check file and directory permissions
   2. Try running with appropriate privileges
   3. Choose a different output directory
```

## Configuration

### Markdown Configuration Format

Create a configuration file in markdown format:

```markdown
# Music Downloader Configuration

## Download Settings

```json
{
  "format": "mp3",
  "quality": "best",
  "include_artwork": true
}
```

## Output Configuration

```yaml
output_directory: "~/Music"
organize_by_artist: true
create_subdirectories: true
```

| Setting | Value | Description |
|---------|-------|-------------|
| format | mp3 | Default audio format |
| quality | best | Download quality |
| output | ~/Music | Output directory |
```

### Environment Variables

```bash
# Set default output directory
export MUSIC_DOWNLOADER_OUTPUT_DIR="~/Music"

# Set log level
export MUSIC_DOWNLOADER_LOG_LEVEL="INFO"

# Set timeout (in seconds)
export MUSIC_DOWNLOADER_TIMEOUT="300"
```

## API Reference

### Core Classes

#### MusicDownloader

```typescript
class MusicDownloader {
  constructor(outputDir?: string)
  
  async download(options: DownloadOptions): Promise<DownloadResult>
}

interface DownloadOptions {
  query: string;
  outputDir?: string;
  format?: string;
  quality?: string;
  includeArtwork?: boolean;
  overwrite?: boolean;
}

interface DownloadResult {
  success: boolean;
  filePath?: string;
  error?: string;
  duration?: number;
  metadata?: {
    title: string;
    artist: string;
    album?: string;
    duration?: string;
  };
}
```

#### Error Classes

```typescript
// Base error class
class MusicDownloaderError extends Error {
  constructor(message: string, code: string, suggestion?: string, cause?: Error)
}

// Specific error types
class ValidationError extends MusicDownloaderError
class DependencyError extends MusicDownloaderError
class PermissionError extends MusicDownloaderError
class NetworkError extends MusicDownloaderError
```

#### Validation Utilities

```typescript
class InputValidator {
  static validateSongQuery(query: string): void
  static validateOutputPath(outputPath: string): void
  static validateAudioFormat(format: string): void
}

class DependencyChecker {
  static async checkPythonDependency(): Promise<void>
  static async checkYoutubeDlDependency(): Promise<void>
  static async checkFfmpegDependency(): Promise<void>
  static async checkAllDependencies(): Promise<void>
}
```

#### Enhanced Error Handling

```typescript
class EnhancedErrorHandler {
  static async handleError(error: Error, context: ErrorContext): Promise<string>
  static createContext(operation: string, additionalData?: Record<string, any>): ErrorContext
  static async handleRecovery(error: Error, context: ErrorContext): Promise<boolean>
}

interface ErrorContext {
  operation: string;
  timestamp: Date;
  userId?: string;
  sessionId?: string;
  environment: string;
  additionalData?: Record<string, any>;
}
```

## Logging

The music downloader provides comprehensive logging capabilities:

### Log Levels

- **DEBUG**: Detailed debugging information
- **INFO**: General information about operations
- **WARN**: Warnings that don't prevent operation
- **ERROR**: Errors that prevent successful operation

### Log File Location

By default, logs are written to `music-downloader.log` in the current working directory.

### Log Format

```
[2024-01-15T10:30:45.123Z] INFO: Starting download: The Beatles Hey Jude
[2024-01-15T10:30:45.456Z] DEBUG: Python dependency check passed
[2024-01-15T10:30:45.789Z] DEBUG: yt-dlp dependency check passed
[2024-01-15T10:30:46.012Z] INFO: Created directory: /home/user/Music
[2024-01-15T10:30:47.345Z] INFO: Download completed in 2000ms: /home/user/Music/The_Beatles_Hey_Jude.mp3
```

## Testing

Run the comprehensive test suite:

```bash
# Run all tests
npm test

# Run specific test suite
npm test -- --testPathPattern=music

# Run with coverage
npm test -- --coverage
```

### Test Coverage

The test suite covers:
- ✅ Input validation (malicious input, format validation, length limits)
- ✅ Error handling (all error types, recovery mechanisms)
- ✅ Dependency checking (Python, yt-dlp, FFmpeg detection)
- ✅ File system operations (permissions, directory creation)
- ✅ Network error simulation
- ✅ Logging functionality
- ✅ CLI argument parsing
- ✅ Markdown validation
- ✅ Integration scenarios

## Troubleshooting

### Common Issues

#### 1. "Missing dependency: python"

**Solution:**
```bash
# Install Python
# Ubuntu/Debian
sudo apt install python3

# macOS
brew install python

# Windows
# Download from https://python.org
```

#### 2. "Missing dependency: yt-dlp"

**Solution:**
```bash
# Install yt-dlp
pip install yt-dlp

# Or install youtube-dl as fallback
pip install youtube-dl
```

#### 3. "Missing dependency: FFmpeg"

**Solution:**
```bash
# Ubuntu/Debian
sudo apt install ffmpeg

# macOS
brew install ffmpeg

# Windows
# Download from https://ffmpeg.org
```

#### 4. "Permission denied: Cannot write to /path"

**Solutions:**
- Choose a different output directory: `-o ~/Music`
- Fix permissions: `chmod 755 /path`
- Run with appropriate privileges (not recommended for regular use)

#### 5. "Network connection failed"

**Solutions:**
- Check internet connectivity
- Try again in a few minutes
- Verify the song/video is still available
- Check firewall settings

### Debug Mode

Enable debug logging for detailed troubleshooting:

```bash
# Set environment variable
export MUSIC_DOWNLOADER_LOG_LEVEL="DEBUG"

# Run with debug info
download_music "Test Song"
```

### Log Analysis

Check the log file for detailed error information:

```bash
# View recent logs
tail -f music-downloader.log

# Search for errors
grep "ERROR" music-downloader.log

# Search for specific error ID
grep "ABC123-DEF45" music-downloader.log
```

## Integration

### Personal CLI Toolbox Integration

The music downloader integrates seamlessly with the Personal CLI Toolbox:

```typescript
import { MusicDownloaderIntegration } from './src/music';

// Get script configuration
const config = MusicDownloaderIntegration.getScriptConfig();

// Validate system requirements
const integration = new MusicDownloaderIntegration();
const validation = await integration.validateSystemRequirements();

// Get system status
const status = await integration.getSystemStatus();
```

### Custom Integration

```typescript
import { MusicDownloader, EnhancedErrorHandler } from './src/music';

const downloader = new MusicDownloader('~/Music');

try {
  const result = await downloader.download({
    query: 'The Beatles Hey Jude',
    format: 'mp3'
  });
  
  if (result.success) {
    console.log('Downloaded:', result.filePath);
  } else {
    console.error('Download failed:', result.error);
  }
} catch (error) {
  const context = EnhancedErrorHandler.createContext('custom_download');
  const errorMessage = await EnhancedErrorHandler.handleError(error, context);
  console.error(errorMessage);
}
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes with proper error handling
4. Add tests for new functionality
5. Run the test suite: `npm test`
6. Commit your changes: `git commit -m 'Add amazing feature'`
7. Push to the branch: `git push origin feature/amazing-feature`
8. Open a Pull Request

### Guidelines

- Follow TypeScript best practices
- Include comprehensive error handling
- Add tests for new functionality
- Update documentation
- Use meaningful commit messages
- Ensure backward compatibility

## License

This project is licensed under the MIT License - see the [LICENSE](../../LICENSE) file for details.

## Support

- 📧 Email: support@personal-cli-toolbox.com
- 🐛 Issues: [GitHub Issues](https://github.com/jordolang/personal-cli-toolbox/issues)
- 📖 Documentation: [Wiki](https://github.com/jordolang/personal-cli-toolbox/wiki)
- 💬 Discussions: [GitHub Discussions](https://github.com/jordolang/personal-cli-toolbox/discussions)

## Acknowledgments

- [yt-dlp](https://github.com/yt-dlp/yt-dlp) - Excellent YouTube downloader
- [FFmpeg](https://ffmpeg.org) - Comprehensive multimedia framework
- [Node.js](https://nodejs.org) - JavaScript runtime
- [TypeScript](https://typescriptlang.org) - Typed JavaScript
