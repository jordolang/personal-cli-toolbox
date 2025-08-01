# Troubleshooting

This guide provides solutions to common problems and frequently asked questions.

## ⁉️ Frequently Asked Questions (FAQ)

### **Q: How do I add a new script to the toolbox?**

**A:** Simply create a new script file (e.g., `.js`, `.py`, `.sh`) and place it in the `scripts/` directory. The CLI will automatically discover and list it.

### **Q: Can I customize the interactive UI?**

**A:** The UI is built with `blessed` and `blessed-contrib`. You can modify the UI by editing the `src/cli/ui-manager.ts` file. You can also create new themes in the `src/themes` directory.

### **Q: How do I use a specific version of a tool (e.g., Python 2 vs. Python 3)?**

**A:** You can specify the interpreter in the shebang line of your script (e.g., `#!/usr/bin/env python3`). The script runner will respect the shebang. If no shebang is present, it will use the default `python` command in your system's PATH.

## 🐛 Common Issues

### **Issue: `pct` command not found**

- **Cause**: The `~/bin` directory is not in your system's `PATH`.
- **Solution**:
  1.  Ensure that you have run the `bootstrap/install.sh` script.
  2.  Restart your terminal or run `source ~/.bashrc` (or `~/.zshrc`).
  3.  Verify that `~/bin` is in your `PATH` by running `echo $PATH`.
  4.  If it's not present, add `export PATH="$PATH:$HOME/bin"` to your shell's configuration file (e.g., `~/.bashrc`, `~/.zshrc`).

### **Issue: Script fails to execute**

- **Cause**: The script may not have execute permissions, or there might be an issue with the script itself.
- **Solution**:
  1.  Ensure the script has execute permissions: `chmod +x scripts/your-script.sh`.
  2.  Run the script directly to see if it works outside of the toolbox: `./scripts/your-script.sh`.
  3.  Check the script for any errors or syntax issues.

### **Issue: Music Downloader fails to download**

- **Cause**: This can be due to various reasons, including network issues, missing dependencies, or problems with the source.
- **Solution**:
  1.  Check your internet connection.
  2.  Ensure you have `yt-dlp` or `youtube-dl` and `ffmpeg` installed and in your `PATH`.
  3.  Try downloading from a different source.
  4.  Refer to the [Music Downloader README](src/music/README.md) for more detailed troubleshooting steps.

### **Issue: Gist Parser fails to fetch a gist**

- **Cause**: This could be due to an invalid Gist ID/URL or an issue with your GitHub token.
- **Solution**:
  1.  Verify that the Gist ID or URL is correct.
  2.  If you are accessing a private gist, ensure you have set your `GITHUB_TOKEN` environment variable correctly.
  3.  Check the [Gist Parser README](gist_parser/README.md) for more information.

### **Issue: Device Unlock Toolkit not detecting a device**

- **Cause**: This is often due to missing or incorrect device drivers.
- **Solution**:
  1.  Ensure you have the correct ADB/Fastboot drivers installed for your device.
  2.  Make sure your device is in the correct mode (e.g., debugging mode, fastboot mode).
  3.  Refer to the [Device Unlock Toolkit README](device-unlock-toolkit/README.md) for more detailed instructions.

### **Issue: Mobile Tracker not showing detailed location information**

- **Cause**: This is likely due to a missing or invalid OpenCage API key.
- **Solution**:
  1.  Make sure you have obtained a free API key from [OpenCage](https://opencagedata.com/).
  2.  Ensure you have set the `OPENCAGE_API_KEY` environment variable correctly.
  3.  Check the [Mobile Tracker README](mobile-tracker/README.md) for more details.

