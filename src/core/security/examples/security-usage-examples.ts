/**
 * Security Configuration Usage Examples
 * 
 * This file demonstrates how to use the comprehensive security configuration
 * management system in your CLI toolbox applications.
 */

import {
  securityConfig,
  processPermissions,
  secureHttpClient,
  SecurityConfig,
  // ProcessExecutionOptions,
  // SecureHttpOptions
} from '../index';

/**
 * Example 1: Initialize Security Configuration
 */
export async function initializeSecurity(): Promise<void> {
  try {
    console.log('🔒 Initializing security configuration...');
    
    // Load and validate configuration
    await securityConfig.loadConfig();
    
    // Validate environment variables
    const envValidation = securityConfig.validateEnvironment();
    if (!envValidation.valid) {
      console.error('❌ Environment validation failed:', envValidation.errors);
      // Handle validation errors appropriately
      for (const error of envValidation.errors) {
        console.error(`  - ${error}`);
      }
    } else {
      console.log('✅ Environment validation passed');
    }
    
    // Show warnings if any
    if (envValidation.warnings.length > 0) {
      console.warn('⚠️  Environment warnings:');
      for (const warning of envValidation.warnings) {
        console.warn(`  - ${warning}`);
      }
    }
    
    // Sanitize environment variables
    securityConfig.sanitizeEnvironment();
    console.log('✅ Environment variables sanitized');
    
  } catch (error) {
    console.error('❌ Failed to initialize security:', (error as any).message);
    throw error;
  }
}

/**
 * Example 2: Secrets Management
 */
export async function secretsManagementExample(): Promise<void> {
  try {
    console.log('🔐 Managing secrets...');
    
    // Store API keys securely
    await securityConfig.setSecret('github_token', 'ghp_example_token_here');
    await securityConfig.setSecret('api_key', 'sk-example-api-key');
    
    // Store secret with expiration
    const expirationDate = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    await securityConfig.setSecret('temp_token', 'temp_value', expirationDate);
    
    console.log('✅ Secrets stored securely');
    
    // Retrieve secrets
    const githubToken = await securityConfig.getSecret('github_token');
    const apiKey = await securityConfig.getSecret('api_key');
    
    if (githubToken && apiKey) {
      console.log('✅ Secrets retrieved successfully');
      // Use the secrets in your application
      // Note: Never log actual secret values
    }
    
    // Clean up expired secrets
    const expiredSecret = await securityConfig.getSecret('temp_token');
    if (!expiredSecret) {
      console.log('✅ Expired secret automatically cleaned up');
    }
    
  } catch (error) {
    console.error('❌ Secrets management failed:', (error as any).message);
    throw error;
  }
}

/**
 * Example 3: Secure Process Execution
 */
export async function secureProcessExecutionExample(): Promise<void> {
  try {
    console.log('⚙️  Executing processes securely...');
    
    // Execute a simple command
    const echoResult = await processPermissions.executeProcess({
      command: 'echo',
      args: ['Hello, Secure World!'],
      timeout: 5000
    });
    
    if (echoResult.success) {
      console.log('✅ Echo command succeeded:', echoResult.stdout.trim());
    }
    
    // Execute git status with timeout
    const gitResult = await processPermissions.executeProcess({
      command: 'git',
      args: ['status', '--porcelain'],
      timeout: 10000
    });
    
    if (gitResult.success) {
      console.log('✅ Git status succeeded');
      if (gitResult.stdout.trim()) {
        console.log('📝 Git changes detected');
      } else {
        console.log('✨ Working directory clean');
      }
    } else {
      console.warn('⚠️  Git command failed (might not be in a git repository)');
    }
    
    // Try to execute a blocked command (this should fail)
    const blockedResult = await processPermissions.executeProcess({
      command: 'sudo',
      args: ['ls'],
      timeout: 5000
    });
    
    if (!blockedResult.success) {
      console.log('✅ Blocked command correctly rejected:', blockedResult.stderr);
    }
    
  } catch (error) {
    console.error('❌ Process execution failed:', (error as any).message);
  }
}

/**
 * Example 4: File Operations with Security
 */
export async function secureFileOperationsExample(): Promise<void> {
  try {
    console.log('📁 Performing secure file operations...');
    
    // Check file permissions before operations
    const homeDir = process.env['HOME'] || process.env['USERPROFILE'] || '';
    const testFile = `${homeDir}/test-security.txt`;
    
    const readCheck = processPermissions.checkFilePermissions(testFile, 'read');
    if (readCheck.allowed) {
      console.log('✅ File read access granted');
    } else {
      console.log('❌ File read access denied:', readCheck.reason);
    }
    
    const writeCheck = processPermissions.checkFilePermissions(testFile, 'write');
    if (writeCheck.allowed) {
      console.log('✅ File write access granted');
    } else {
      console.log('❌ File write access denied:', writeCheck.reason);
    }
    
    // Create a temporary file securely
    const tempContent = 'This is a secure temporary file\nCreated with proper permissions';
    const tempFile = await processPermissions.createTemporaryFile(tempContent, '.txt');
    console.log('✅ Temporary file created:', tempFile);
    
    // Set secure permissions on a file
    try {
      await processPermissions.setFilePermissions(tempFile, 0o600); // Owner read/write only
      console.log('✅ File permissions set securely');
    } catch (error) {
      console.warn('⚠️  Could not set file permissions:', (error as any).message);
    }
    
  } catch (error) {
    console.error('❌ File operations failed:', (error as any).message);
  }
}

/**
 * Example 5: Secure HTTP Operations
 */
export async function secureHttpOperationsExample(): Promise<void> {
  try {
    console.log('🌐 Performing secure HTTP operations...');
    
    // Test network connectivity
    const isConnected = await secureHttpClient.testConnectivity();
    if (isConnected) {
      console.log('✅ Network connectivity confirmed');
    } else {
      console.warn('⚠️  Network connectivity test failed');
      return;
    }
    
    // Make a secure GET request
    const getResponse = await secureHttpClient.get('https://api.github.com/zen');
    if (getResponse.success) {
      console.log('✅ GET request succeeded');
      console.log('📜 GitHub Zen:', getResponse.body.trim());
    }
    
    // Make a POST request with data
    const postData = {
      name: 'CLI Toolbox',
      description: 'A secure CLI toolbox application',
      timestamp: new Date().toISOString()
    };
    
    const postResponse = await secureHttpClient.post(
      'https://httpbin.org/post',
      postData
    );
    
    if (postResponse.success) {
      console.log('✅ POST request succeeded');
      const responseData = JSON.parse(postResponse.body);
      console.log('📦 Received data keys:', Object.keys(responseData));
    }
    
    // Validate SSL certificate
    const isCertValid = await secureHttpClient.validateSslCertificate('github.com');
    if (isCertValid) {
      console.log('✅ SSL certificate validation passed');
    } else {
      console.warn('⚠️  SSL certificate validation failed');
    }
    
  } catch (error) {
    console.error('❌ HTTP operations failed:', (error as any).message);
  }
}

/**
 * Example 6: Rate Limiting Demonstration
 */
export async function rateLimitingExample(): Promise<void> {
  try {
    console.log('🚦 Demonstrating rate limiting...');
    
    // Test command execution rate limiting
    let successCount = 0;
    let blockedCount = 0;
    
    for (let i = 0; i < 10; i++) {
      const canExecute = securityConfig.checkRateLimit('commandExecution', 'test-command');
      if (canExecute) {
        successCount++;
      } else {
        blockedCount++;
      }
    }
    
    console.log(`✅ Commands allowed: ${successCount}, blocked: ${blockedCount}`);
    
    // Test network request rate limiting
    let networkSuccess = 0;
    let networkBlocked = 0;
    
    for (let i = 0; i < 5; i++) {
      const canRequest = securityConfig.checkRateLimit('networkRequests', 'example.com');
      if (canRequest) {
        networkSuccess++;
      } else {
        networkBlocked++;
      }
    }
    
    console.log(`🌐 Network requests allowed: ${networkSuccess}, blocked: ${networkBlocked}`);
    
  } catch (error) {
    console.error('❌ Rate limiting test failed:', (error as any).message);
  }
}

/**
 * Example 7: Configuration Management
 */
export async function configurationManagementExample(): Promise<void> {
  try {
    console.log('⚙️  Managing security configuration...');
    
    // Get current configuration
    const currentConfig = securityConfig.getConfig();
    console.log('📋 Current audit logging enabled:', currentConfig.auditLogging.enabled);
    
    // Update configuration
    const updates: Partial<SecurityConfig> = {
      rateLimiting: {
        ...currentConfig.rateLimiting,
        commandExecution: {
          ...currentConfig.rateLimiting.commandExecution,
          maxRequests: 150 // Increase limit
        }
      }
    };
    
    await securityConfig.updateConfig(updates);
    console.log('✅ Security configuration updated');
    
    // Get security headers for HTTP operations
    const securityHeaders = securityConfig.getSecurityHeaders();
    console.log('🔒 Security headers configured:', Object.keys(securityHeaders));
    
  } catch (error) {
    console.error('❌ Configuration management failed:', (error as any).message);
  }
}

/**
 * Example 8: Comprehensive Security Workflow
 */
export async function comprehensiveSecurityWorkflow(): Promise<void> {
  try {
    console.log('🛡️  Running comprehensive security workflow...');
    
    // 1. Initialize security
    await initializeSecurity();
    
    // 2. Setup secrets for the session
    const apiKey = await securityConfig.getSecret('api_key');
    if (!apiKey) {
      await securityConfig.setSecret('api_key', 'demo-key-for-example');
      console.log('🔐 Demo API key stored');
    }
    
    // 3. Perform secure operations
    await Promise.all([
      secureProcessExecutionExample(),
      secureFileOperationsExample(),
      secureHttpOperationsExample()
    ]);
    
    // 4. Check rate limiting status
    await rateLimitingExample();
    
    // 5. Cleanup (optional)
    console.log('🧹 Workflow completed successfully');
    
  } catch (error) {
    console.error('❌ Comprehensive workflow failed:', (error as any).message);
    throw error;
  }
}

/**
 * Main example runner
 */
export async function runSecurityExamples(): Promise<void> {
  console.log('🚀 Starting security configuration examples...\n');
  
  try {
    // Run examples in sequence
    await initializeSecurity();
    console.log('');
    
    await secretsManagementExample();
    console.log('');
    
    await secureProcessExecutionExample();
    console.log('');
    
    await secureFileOperationsExample();
    console.log('');
    
    await secureHttpOperationsExample();
    console.log('');
    
    await rateLimitingExample();
    console.log('');
    
    await configurationManagementExample();
    console.log('');
    
    console.log('✨ All security examples completed successfully!');
    
  } catch (error) {
    console.error('💥 Security examples failed:', (error as any).message);
    process.exit(1);
  }
}

// Export for use in other files
export {
  securityConfig,
  processPermissions,
  secureHttpClient
};

// If running this file directly
if (require.main === module) {
  runSecurityExamples().catch(console.error);
}
