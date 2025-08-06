# Command Injection Vulnerability Fixes

## Overview
Fixed critical command injection vulnerabilities in `src/cli/script-runner.ts` and `src/core/utils.ts` to prevent malicious command execution.

## Changes Made

### 1. Replaced `shell: true` with `shell: false`
**Files Modified:** `src/cli/script-runner.ts`, `src/core/utils.ts`

- **Before:** `spawn(command, args, { shell: true })`
- **After:** `spawn(command, args, { shell: false })`

This prevents shell interpretation of metacharacters and command injection attacks.

### 2. Implemented Array-Based Command Arguments
**Files Modified:** `src/cli/script-runner.ts`, `src/core/utils.ts`

- Commands now use proper argument arrays instead of string concatenation
- Arguments are passed as separate array elements to `spawn()`
- Prevents shell injection through argument manipulation

### 3. Added Command Whitelist Validation
**Files Modified:** `src/cli/script-runner.ts`, `src/core/utils.ts`

**Allowed Executables:**
- System commands: `ls`, `dir`, `pwd`, `cd`, `echo`, `cat`, `grep`, `find`, `which`, `where`
- Development tools: `node`, `npm`, `npx`, `yarn`, `pnpm`, `git`, `python`, `python3`, `pip`, `pip3`
- Network tools: `curl`, `wget`, `rsync`
- Shell interpreters: `bash`, `sh`, `cmd`, `powershell`, `pwsh`
- Build tools: `make`, `cmake`, `docker`, `docker-compose`
- TypeScript/JavaScript tools: `ts-node`, `tsc`, `eslint`, `prettier`

### 4. Implemented Strict Input Validation
**Files Modified:** `src/cli/script-runner.ts`, `src/core/utils.ts`

**Input Sanitization:**
```typescript
private sanitizeInput(input: string): string {
  return input
    .replace(/[;&|`$(){}\\[\\]<>\\"'\\\\]/g, '') // Remove shell metacharacters
    .replace(/\\s+/g, ' ') // Normalize whitespace
    .trim();
}
```

**Blocked Characters:**
- `;` - Command separator
- `&` - Background execution
- `|` - Pipe operator
- `` ` `` - Command substitution
- `$` - Variable expansion
- `()` - Subshell execution
- `{}` - Brace expansion
- `[]` - Character classes
- `<>` - Redirection operators
- `"'` - Quote characters
- `\\` - Escape character

### 5. Added Path Safety for File Operations
**File Modified:** `src/core/utils.ts`

**Path Sanitization:**
```typescript
static sanitizePath(inputPath: string): string {
  const normalizedPath = path.normalize(inputPath);
  
  // Prevent directory traversal attacks
  if (normalizedPath.includes('..')) {
    throw new Error('Path traversal detected in path');
  }
  
  return normalizedPath;
}
```

**File Name Escaping:**
```typescript
static escapeFileName(fileName: string): string {
  return fileName
    .replace(/[<>:"\/\\\\|?*]/g, '_') // Replace invalid filename characters
    .replace(/\\s+/g, '_') // Replace spaces with underscores
    .trim();
}
```

### 6. Removed Direct String Interpolation
**Files Modified:** `src/cli/script-runner.ts`, `src/core/utils.ts`

- All command construction now uses array-based arguments
- No more string concatenation for command building
- Arguments are properly escaped when necessary

### 7. Enhanced File Path Handling
**File Modified:** `src/core/utils.ts`

- Replaced string concatenation with `path.join()` for cross-platform compatibility
- Added path normalization and validation
- Prevented directory traversal attacks

## Security Benefits

1. **Command Injection Prevention:** Shell metacharacters are sanitized and shell interpretation is disabled
2. **Argument Injection Prevention:** Arguments are passed as separate array elements
3. **Unauthorized Command Execution Prevention:** Only whitelisted executables can be run
4. **Path Traversal Prevention:** Directory traversal attempts are blocked
5. **Input Validation:** All user inputs are sanitized before processing

## Testing Recommendations

1. Test with malicious inputs containing shell metacharacters
2. Verify whitelist enforcement with non-allowed executables
3. Test path traversal attempts with `../` sequences
4. Validate argument injection attempts
5. Ensure legitimate commands still work correctly

## Impact

These changes significantly reduce the attack surface and prevent common command injection vulnerabilities while maintaining the intended functionality of the CLI toolbox.
