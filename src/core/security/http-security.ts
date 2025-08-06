/**
 * Secure HTTP Client
 * 
 * Provides secure HTTP operations with:
 * - Security headers enforcement
 * - Request/response validation
 * - Rate limiting for network requests
 * - Certificate validation
 * - Request timeout handling
 */

import * as https from 'https';
import * as http from 'http';
import { URL } from 'url';
import { securityConfig, AuditLogger } from './config';

export interface SecureHttpOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: string | Buffer;
  timeout?: number;
  maxRedirects?: number;
  validateCertificates?: boolean;
  allowedOrigins?: string[];
  rateLimitKey?: string;
}

export interface SecureHttpResponse {
  statusCode: number;
  statusMessage: string;
  headers: Record<string, string | string[]>;
  body: string;
  executionTime: number;
  success: boolean;
  error?: Error;
}

export interface HttpRequestValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Secure HTTP Client Manager
 */
export class SecureHttpClient {
  private auditLogger: AuditLogger;
  private defaultHeaders: Record<string, string>;
  private allowedOrigins: string[];
  private timeout: number;
  private _maxRedirects: number;
  private validateCertificates: boolean;

  constructor() {
    const config = securityConfig.getConfig();
    this.auditLogger = new AuditLogger(config.auditLogging);
    this.defaultHeaders = config.httpSecurity.headers;
    this.allowedOrigins = config.httpSecurity.allowedOrigins;
    this.timeout = config.httpSecurity.timeout;
    this._maxRedirects = config.httpSecurity.maxRedirects;
    this.validateCertificates = config.httpSecurity.validateCertificates;
  }

  /**
   * Make a secure HTTP request
   */
  async request(url: string, options: SecureHttpOptions = {}): Promise<SecureHttpResponse> {
    const startTime = Date.now();
    const requestId = `req_${startTime}_${Math.random().toString(36).substr(2, 9)}`;

    try {
      // Validate request
      const validation = this.validateRequest(url, options);
      if (!validation.valid) {
        throw new Error(`Request validation failed: ${validation.errors.join(', ')}`);
      }

      // Check rate limiting
      const rateLimitKey = options.rateLimitKey || new URL(url).hostname;
      if (!securityConfig.checkRateLimit('networkRequests', rateLimitKey)) {
        throw new Error('Rate limit exceeded for network requests');
      }

      // Prepare request options
      const requestOptions = this.prepareRequestOptions(url, options);
      
      // Execute request
      const response = await this.executeRequest(requestId, requestOptions);
      
      // Log successful request
      this.auditLogger.log('info', 'http_request', `HTTP request completed: ${options.method || 'GET'} ${url}`, true, {
        requestId,
        method: options.method || 'GET',
        url: this.sanitizeUrl(url),
        statusCode: response.statusCode,
        executionTime: response.executionTime
      });

      return response;

    } catch (error) {
      const executionTime = Date.now() - startTime;
      
      // Log failed request
      this.auditLogger.log('error', 'http_request', `HTTP request failed: ${options.method || 'GET'} ${url}`, false, {
        requestId,
        method: options.method || 'GET',
        url: this.sanitizeUrl(url),
        error: (error as any).message,
        executionTime
      });

      return {
        statusCode: 0,
        statusMessage: 'Request Failed',
        headers: {},
        body: '',
        executionTime,
        success: false,
        error: error as Error
      };
    }
  }

  /**
   * Validate HTTP request
   */
  private validateRequest(url: string, options: SecureHttpOptions): HttpRequestValidation {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      const parsedUrl = new URL(url);
      
      // Validate protocol
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        errors.push(`Unsupported protocol: ${parsedUrl.protocol}`);
      }

      // Warn for HTTP in production
      if (parsedUrl.protocol === 'http:' && process.env['NODE_ENV'] === 'production') {
        warnings.push('Using HTTP in production environment is not recommended');
      }

      // Validate origin if restricted
      if (this.allowedOrigins.length > 0) {
        const hostname = parsedUrl.hostname;
        const isAllowed = this.allowedOrigins.some(origin => 
          hostname === origin || hostname.endsWith(`.${origin}`)
        );
        
        if (!isAllowed) {
          errors.push(`Origin not allowed: ${hostname}`);
        }
      }

      // Validate headers
      if (options.headers) {
        for (const [key, value] of Object.entries(options.headers)) {
          if (this.containsSensitiveData(key, value)) {
            warnings.push(`Header ${key} may contain sensitive data`);
          }
        }
      }

      // Validate body size
      if (options.body) {
        const bodySize = Buffer.isBuffer(options.body) ? options.body.length : Buffer.byteLength(options.body);
        const maxBodySize = 10 * 1024 * 1024; // 10MB
        
        if (bodySize > maxBodySize) {
          errors.push(`Request body too large: ${bodySize} bytes (max: ${maxBodySize})`);
        }
      }

      // Validate timeout
      if (options.timeout && options.timeout > 300000) { // 5 minutes
        warnings.push('Request timeout is very long (>5 minutes)');
      }

    } catch (error) {
      errors.push(`Invalid URL: ${(error as any).message}`);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Prepare request options
   */
  private prepareRequestOptions(url: string, options: SecureHttpOptions): any {
    const parsedUrl = new URL(url);
    const isHttps = parsedUrl.protocol === 'https:';
    
    // Merge headers with security defaults
    const headers: Record<string, string> = {
      ...this.defaultHeaders,
      ...options.headers,
      'User-Agent': 'SecureHttpClient/1.0.0',
      'Accept': 'application/json, text/plain, */*',
      'Connection': 'close'
    };

    // Add content headers if body is present
    if (options.body) {
      if (!headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
      headers['Content-Length'] = Buffer.isBuffer(options.body) ? 
        options.body.length.toString() : 
        Buffer.byteLength(options.body).toString();
    }

    const requestOptions = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (isHttps ? 443 : 80),
      path: parsedUrl.pathname + parsedUrl.search,
      method: options.method || 'GET',
      headers,
      timeout: options.timeout || this.timeout,
      rejectUnauthorized: options.validateCertificates ?? this.validateCertificates
    };

    return requestOptions;
  }

  /**
   * Execute HTTP request
   */
  private executeRequest(_requestId: string, options: any): Promise<SecureHttpResponse> {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const isHttps = options.port === 443 || options.rejectUnauthorized !== undefined;
      const httpModule = isHttps ? https : http;

      const req = httpModule.request(options, (res) => {
        let body = '';
        
        // Collect response data
        res.on('data', (chunk) => {
          body += chunk.toString();
        });

        res.on('end', () => {
          const executionTime = Date.now() - startTime;
          
          resolve({
            statusCode: res.statusCode || 0,
            statusMessage: res.statusMessage || '',
            headers: res.headers as Record<string, string | string[]> || {},
            body,
            executionTime,
            success: (res.statusCode || 0) >= 200 && (res.statusCode || 0) < 300
          });
        });
      });

      // Handle request errors
      req.on('error', (error) => {
        const executionTime = Date.now() - startTime;
        
        resolve({
          statusCode: 0,
          statusMessage: 'Request Error',
          headers: {},
          body: '',
          executionTime,
          success: false,
          error
        });
      });

      // Handle timeout
      req.on('timeout', () => {
        req.destroy();
        const executionTime = Date.now() - startTime;
        
        resolve({
          statusCode: 0,
          statusMessage: 'Request Timeout',
          headers: {},
          body: '',
          executionTime,
          success: false,
          error: new Error('Request timeout')
        });
      });

      // Write body if present
      if (options.body) {
        req.write(options.body);
      }

      req.end();
    });
  }

  /**
   * Convenience method for GET requests
   */
  async get(url: string, headers?: Record<string, string>): Promise<SecureHttpResponse> {
    return this.request(url, { method: 'GET', ...(headers && { headers }) });
  }

  /**
   * Convenience method for POST requests
   */
  async post(url: string, body?: string | object, headers?: Record<string, string>): Promise<SecureHttpResponse> {
    const requestBody = typeof body === 'object' ? JSON.stringify(body) : body;
    const requestHeaders = {
      'Content-Type': 'application/json',
      ...headers
    };
    
    return this.request(url, { 
      method: 'POST', 
      ...(requestBody && { body: requestBody }),
      headers: requestHeaders 
    });
  }

  /**
   * Convenience method for PUT requests
   */
  async put(url: string, body?: string | object, headers?: Record<string, string>): Promise<SecureHttpResponse> {
    const requestBody = typeof body === 'object' ? JSON.stringify(body) : body;
    const requestHeaders = {
      'Content-Type': 'application/json',
      ...headers
    };
    
    return this.request(url, { 
      method: 'PUT', 
      ...(requestBody && { body: requestBody }),
      headers: requestHeaders 
    });
  }

  /**
   * Convenience method for DELETE requests
   */
  async delete(url: string, headers?: Record<string, string>): Promise<SecureHttpResponse> {
    return this.request(url, { method: 'DELETE', ...(headers && { headers }) });
  }

  /**
   * Download file securely
   */
  async downloadFile(url: string, maxSize: number = 50 * 1024 * 1024): Promise<Buffer> {
    const response = await this.request(url, { method: 'GET' });
    
    if (!response.success) {
      throw new Error(`Download failed: ${response.error?.message || 'Unknown error'}`);
    }

    const buffer = Buffer.from(response.body);
    
    if (buffer.length > maxSize) {
      throw new Error(`File too large: ${buffer.length} bytes (max: ${maxSize})`);
    }

    this.auditLogger.log('info', 'file_download', `File downloaded successfully: ${this.sanitizeUrl(url)}`, true, {
      url: this.sanitizeUrl(url),
      size: buffer.length
    });

    return buffer;
  }

  /**
   * Check if string contains sensitive data
   */
  private containsSensitiveData(key: string, value: string): boolean {
    const sensitivePatterns = [
      /password/i,
      /token/i,
      /key/i,
      /secret/i,
      /credential/i,
      /authorization/i,
      /bearer/i
    ];

    const keyLower = key.toLowerCase();
    const valueLower = value.toLowerCase();

    return sensitivePatterns.some(pattern => 
      pattern.test(keyLower) || pattern.test(valueLower)
    );
  }

  /**
   * Sanitize URL for logging (remove sensitive parameters)
   */
  private sanitizeUrl(url: string): string {
    try {
      const parsedUrl = new URL(url);
      
      // Remove sensitive query parameters
      const sensitiveParams = ['token', 'key', 'password', 'secret', 'api_key', 'access_token'];
      
      for (const param of sensitiveParams) {
        if (parsedUrl.searchParams.has(param)) {
          parsedUrl.searchParams.set(param, '[REDACTED]');
        }
      }
      
      return parsedUrl.toString();
    } catch {
      return '[INVALID_URL]';
    }
  }

  /**
   * Get security headers
   */
  getSecurityHeaders(): Record<string, string> {
    return { ...this.defaultHeaders };
  }

  /**
   * Update security configuration
   */
  updateSecurityConfig(updates: {
    headers?: Record<string, string>;
    allowedOrigins?: string[];
    timeout?: number;
    maxRedirects?: number;
    validateCertificates?: boolean;
  }): void {
    if (updates.headers) {
      this.defaultHeaders = { ...this.defaultHeaders, ...updates.headers };
    }
    
    if (updates.allowedOrigins) {
      this.allowedOrigins = updates.allowedOrigins;
    }
    
    if (updates.timeout) {
      this.timeout = updates.timeout;
    }
    
    if (updates.maxRedirects) {
      this._maxRedirects = updates.maxRedirects;
    }
    
    if (updates.validateCertificates !== undefined) {
      this.validateCertificates = updates.validateCertificates;
    }

    this.auditLogger.log('info', 'http_security_config_updated', 'HTTP security configuration updated', true, updates);
  }

  /**
   * Test network connectivity
   */
  async testConnectivity(url: string = 'https://www.google.com'): Promise<boolean> {
    try {
      const response = await this.request(url, { 
        method: 'GET', 
        timeout: 5000,
        rateLimitKey: 'connectivity_test'
      });
      
      return response.success;
    } catch (error) {
      this.auditLogger.log('warn', 'connectivity_test', 'Network connectivity test failed', false, {
        url: this.sanitizeUrl(url),
        error: (error as any).message
      });
      return false;
    }
  }

  /**
   * Validate SSL certificate
   */
  async validateSslCertificate(hostname: string, port: number = 443): Promise<boolean> {
    return new Promise((resolve) => {
      const options = {
        hostname,
        port,
        method: 'GET',
        rejectUnauthorized: true,
        timeout: 10000
      };

      const req = https.request(options, (_res) => {
        resolve(true);
        req.destroy();
      });

      req.on('error', (error) => {
        this.auditLogger.log('warn', 'ssl_validation', `SSL certificate validation failed for ${hostname}:${port}`, false, {
          hostname,
          port,
          error: error.message
        });
        resolve(false);
      });

      req.on('timeout', () => {
        req.destroy();
        resolve(false);
      });

      req.end();
    });
  }
}

// Export default instance
export const secureHttpClient = new SecureHttpClient();
