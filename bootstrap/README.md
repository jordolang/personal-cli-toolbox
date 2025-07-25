# Personal CLI Toolbox - Bootstrap Installation

This directory contains the bootstrap installation script for the Personal CLI Toolbox.

## Installation

### Quick Install (Recommended)

```bash
curl -sSL https://your-domain.com/install.sh | sh
```

### Manual Install

1. Download the script:
   ```bash
   curl -sSL https://raw.githubusercontent.com/jordolang/personal-cli-toolbox/main/bootstrap/install.sh -o install.sh
   ```

2. Make it executable:
   ```bash
   chmod +x install.sh
   ```

3. Run the installation:
   ```bash
   ./install.sh
   ```

## What the Script Does

The installation script automatically:

1. **Detects your operating system** (Linux, macOS, or Windows WSL)
2. **Detects your architecture** (x64 or arm64)
3. **Installs necessary dependencies** based on your OS:
   - **Linux/WSL**: Uses `apt-get`, `yum`, or `pacman` to install `curl`, `wget`, and `tar`
   - **macOS**: Uses `brew` to install `curl` and `wget` (if Homebrew is available)
4. **Downloads the latest release** from GitHub
5. **Extracts and installs** the CLI binary to `~/bin`
6. **Sets up your PATH** by adding `~/bin` to your shell configuration
7. **Cleans up** temporary files

## Requirements

- **curl** or **wget** for downloading
- **tar** for extracting archives
- **Internet connection** to download the latest release

## Supported Platforms

- **Linux** (Ubuntu, Debian, CentOS, RHEL, Arch Linux)
- **macOS** (Intel and Apple Silicon)
- **Windows WSL** (Windows Subsystem for Linux)

## Configuration

The script installs the CLI with the following defaults:

- **CLI Name**: `pct` (Personal CLI Toolbox)
- **Installation Directory**: `~/bin`
- **GitHub Repository**: `jordolang/personal-cli-toolbox`

## Troubleshooting

### PATH Issues

If the CLI isn't found after installation:

1. **Restart your terminal** or run:
   ```bash
   source ~/.bashrc  # For bash
   source ~/.zshrc   # For zsh
   ```

2. **Verify PATH** contains `~/bin`:
   ```bash
   echo $PATH | grep "$HOME/bin"
   ```

3. **Manually add to PATH** if needed:
   ```bash
   export PATH="$PATH:$HOME/bin"
   ```

### Permission Issues

If you encounter permission errors:

1. **For system dependencies**, the script will prompt for `sudo` access
2. **For installation directory**, ensure `~/bin` is writable
3. **For shell configuration**, ensure your shell config file is writable

### Download Issues

If downloads fail:

1. **Check internet connection**
2. **Verify GitHub repository exists** and has releases
3. **Check if corporate firewall** is blocking GitHub access
4. **Try manual download** and installation

## Manual Cleanup

To remove the installation:

```bash
rm -f ~/bin/pct
# Remove PATH entry from your shell config file
```

## Development

To test the installation script locally:

```bash
# Make sure the script is executable
chmod +x bootstrap/install.sh

# Run the script
./bootstrap/install.sh
```

## Security

The installation script:

- **Uses HTTPS** for all downloads
- **Verifies downloaded files** exist before proceeding
- **Uses temporary directories** that are automatically cleaned up
- **Only modifies** `~/bin` and shell configuration files
- **Requires explicit permission** for system dependency installation

## Support

For issues with the installation script, please:

1. **Check the troubleshooting section** above
2. **Open an issue** on the GitHub repository
3. **Include your OS and architecture** information
4. **Include the error message** you're seeing
