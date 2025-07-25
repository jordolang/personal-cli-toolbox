#!/bin/sh

# Personal CLI Toolbox - Installation Script
# This script downloads and installs the Personal CLI Toolbox

set -e

# Configuration
REPO_OWNER="jordolang"
REPO_NAME="personal-cli-toolbox"
GITHUB_REPO="$REPO_OWNER/$REPO_NAME"
INSTALL_DIR="$HOME/bin"
CLI_NAME="pct"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo "${RED}❌ $1${NC}"
}

# Detect Operating System
detect_os() {
    if [ "$(uname)" = "Linux" ]; then
        if grep -qEi "(Microsoft|WSL)" /proc/version 2>/dev/null; then
            echo "WSL"
        else
            echo "Linux"
        fi
    elif [ "$(uname)" = "Darwin" ]; then
        echo "macOS"
    else
        log_error "Unsupported operating system: $(uname)"
        exit 1
    fi
}

# Detect architecture
detect_arch() {
    arch=$(uname -m)
    case $arch in
        x86_64|amd64)
            echo "x64"
            ;;
        arm64|aarch64)
            echo "arm64"
            ;;
        *)
            log_error "Unsupported architecture: $arch"
            exit 1
            ;;
    esac
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Get latest release version from GitHub
get_latest_version() {
    if command_exists curl; then
        curl -s "https://api.github.com/repos/$GITHUB_REPO/releases/latest" | \
            grep '"tag_name":' | \
            sed -E 's/.*"([^"]+)".*/\1/'
    elif command_exists wget; then
        wget -qO- "https://api.github.com/repos/$GITHUB_REPO/releases/latest" | \
            grep '"tag_name":' | \
            sed -E 's/.*"([^"]+)".*/\1/'
    else
        log_error "Either curl or wget is required"
        exit 1
    fi
}

# Download and extract release
download_release() {
    local version="$1"
    local os="$2"
    local arch="$3"
    
    # Construct download URL - adjust based on your release naming convention
    local download_url="https://github.com/$GITHUB_REPO/releases/download/$version/${CLI_NAME}-${os}-${arch}.tar.gz"
    local temp_dir="$(mktemp -d)"
    local archive_path="$temp_dir/${CLI_NAME}.tar.gz"
    
    log_info "Downloading $CLI_NAME $version for $os-$arch..."
    
    if command_exists curl; then
        curl -L -o "$archive_path" "$download_url"
    elif command_exists wget; then
        wget -O "$archive_path" "$download_url"
    fi
    
    if [ ! -f "$archive_path" ]; then
        log_error "Failed to download release"
        exit 1
    fi
    
    log_info "Extracting archive..."
    tar -xzf "$archive_path" -C "$temp_dir"
    
    echo "$temp_dir"
}

# Install dependencies based on OS
install_dependencies() {
    local os="$1"
    
    log_info "Installing dependencies for $os..."
    
    case $os in
        "Linux"|"WSL")
            if command_exists apt-get; then
                # Ubuntu/Debian
                if [ "$EUID" -eq 0 ]; then
                    apt-get update && apt-get install -y curl wget tar
                else
                    log_warning "Root privileges may be required for dependency installation"
                    sudo apt-get update && sudo apt-get install -y curl wget tar
                fi
            elif command_exists yum; then
                # RedHat/CentOS
                if [ "$EUID" -eq 0 ]; then
                    yum install -y curl wget tar
                else
                    sudo yum install -y curl wget tar
                fi
            elif command_exists pacman; then
                # Arch Linux
                if [ "$EUID" -eq 0 ]; then
                    pacman -S --noconfirm curl wget tar
                else
                    sudo pacman -S --noconfirm curl wget tar
                fi
            else
                log_warning "Package manager not detected. Please ensure curl, wget, and tar are installed."
            fi
            ;;
        "macOS")
            if command_exists brew; then
                brew install curl wget
            else
                log_warning "Homebrew not found. Please install curl and wget manually if needed."
            fi
            ;;
    esac
}

# Setup CLI in ~/bin
setup_cli() {
    local temp_dir="$1"
    local cli_binary="$temp_dir/$CLI_NAME"
    
    # Create install directory if it doesn't exist
    mkdir -p "$INSTALL_DIR"
    
    # Copy binary to install directory
    if [ -f "$cli_binary" ]; then
        cp "$cli_binary" "$INSTALL_DIR/"
        chmod +x "$INSTALL_DIR/$CLI_NAME"
        log_success "Installed $CLI_NAME to $INSTALL_DIR"
    else
        log_error "Binary not found in extracted archive"
        exit 1
    fi
    
    # Setup PATH if needed
    setup_path
}

# Setup PATH configuration
setup_path() {
    local shell_config=""
    local path_export="export PATH=\"\$PATH:\$HOME/bin\""
    
    # Determine shell configuration file
    if [ -n "$BASH_VERSION" ]; then
        shell_config="$HOME/.bashrc"
    elif [ -n "$ZSH_VERSION" ]; then
        shell_config="$HOME/.zshrc"
    elif [ "$SHELL" = "/bin/bash" ]; then
        shell_config="$HOME/.bashrc"
    elif [ "$SHELL" = "/bin/zsh" ] || [ "$SHELL" = "/usr/bin/zsh" ]; then
        shell_config="$HOME/.zshrc"
    else
        shell_config="$HOME/.profile"
    fi
    
    # Check if PATH already contains ~/bin
    if echo "$PATH" | grep -q "$HOME/bin"; then
        log_info "$HOME/bin is already in PATH"
    else
        # Add to shell configuration
        if [ -f "$shell_config" ]; then
            if ! grep -q "$HOME/bin" "$shell_config"; then
                echo "$path_export" >> "$shell_config"
                log_success "Added $HOME/bin to PATH in $shell_config"
                log_warning "Please restart your terminal or run 'source $shell_config' to update PATH"
            fi
        else
            echo "$path_export" >> "$shell_config"
            log_success "Created $shell_config and added $HOME/bin to PATH"
        fi
    fi
}

# Cleanup temporary files
cleanup() {
    if [ -n "$temp_dir" ] && [ -d "$temp_dir" ]; then
        rm -rf "$temp_dir"
    fi
}

# Main installation function
install() {
    log_info "Starting Personal CLI Toolbox installation..."
    
    # Detect system
    local os=$(detect_os)
    local arch=$(detect_arch)
    
    log_info "Detected OS: $os"
    log_info "Detected Architecture: $arch"
    
    # Install dependencies
    install_dependencies "$os"
    
    # Get latest version
    local version=$(get_latest_version)
    if [ -z "$version" ]; then
        log_error "Failed to get latest version"
        exit 1
    fi
    
    log_info "Latest version: $version"
    
    # Download and extract
    local temp_dir=$(download_release "$version" "$os" "$arch")
    
    # Setup CLI
    setup_cli "$temp_dir"
    
    # Cleanup
    cleanup
    
    log_success "Installation complete!"
    log_info "Run '$CLI_NAME --help' to get started"
    
    # Check if binary is in PATH
    if command_exists "$CLI_NAME"; then
        log_success "$CLI_NAME is ready to use!"
    else
        log_warning "Please restart your terminal or run 'source ~/.bashrc' (or your shell config) to use $CLI_NAME"
    fi
}

# Trap to cleanup on exit
trap cleanup EXIT

# Run installation
install
