# Dependency Management and Update Procedures

## Overview

This document outlines the procedures for managing dependencies securely in the Personal CLI Toolbox, including update procedures, vulnerability monitoring, and security assessments.

## Dependency Security Principles

### 1. **Principle of Least Privilege**
- Only include dependencies that are absolutely necessary
- Regularly audit and remove unused dependencies
- Use minimal permission sets for package installations

### 2. **Supply Chain Security**
- Verify package integrity and authenticity
- Monitor for supply chain attacks and compromised packages
- Use lock files to ensure reproducible builds

### 3. **Regular Updates**
- Keep dependencies updated to latest secure versions
- Monitor for security advisories and patches
- Implement automated vulnerability scanning

### 4. **Risk Assessment**
- Evaluate security posture of new dependencies
- Consider alternatives with better security records
- Assess impact of dependency updates on system security

## Dependency Categories

### Core Dependencies

**Runtime Dependencies** - Critical for application functionality:
```json
{
  "chalk": "^4.1.2",           // Terminal styling
  "commander": "^9.4.1",       // CLI framework
  "inquirer": "^9.1.4",        // Interactive prompts
  "blessed": "^0.1.81"         // Terminal UI
}
```

**Security Status**: High priority for updates and monitoring

### Development Dependencies

**Build and Testing Tools** - Required for development:
```json
{
  "typescript": "^4.9.4",      // TypeScript compiler
  "eslint": "^8.30.0",         // Code linting
  "prettier": "^2.8.1",        // Code formatting
  "jest": "^29.3.1"            // Testing framework
}
```

**Security Status**: Medium priority, but important for development security

### Transitive Dependencies

**Indirect Dependencies** - Dependencies of dependencies:
- Monitored through npm audit
- Managed via dependency overrides when necessary
- High risk due to limited direct control

## Vulnerability Monitoring

### Automated Monitoring

#### 1. **NPM Audit Integration**
```bash
# Daily automated check
npm audit

# Generate detailed audit report
npm audit --json > audit-report.json

# Fix vulnerabilities automatically where possible
npm audit fix
```

#### 2. **GitHub Security Advisories**
- Enable Dependabot alerts in repository settings
- Configure automatic security updates for low-risk patches
- Review and approve security updates for major changes

#### 3. **Third-Party Security Services**
```bash
# Snyk integration
npm install -g snyk
snyk auth
snyk test
snyk monitor

# Alternative: OWASP Dependency Check
dependency-check --project "Personal CLI Toolbox" --scan ./
```

### Manual Monitoring

#### Weekly Security Review
1. **Check npm audit results**
2. **Review GitHub security advisories**
3. **Monitor security mailing lists and blogs**
4. **Check for outdated packages**: `npm outdated`

#### Monthly Security Assessment
1. **Comprehensive dependency audit**
2. **Review and update security policies**
3. **Assess new dependencies added during the month**
4. **Update security documentation**

## Update Procedures

### Standard Update Process

#### 1. **Preparation Phase**
```bash
# Create update branch
git checkout -b dependency-updates-$(date +%Y%m%d)

# Backup current package files
cp package.json package.json.backup
cp package-lock.json package-lock.json.backup

# Document current versions
npm list --depth=0 > pre-update-versions.txt
```

#### 2. **Security Assessment**
```bash
# Check current vulnerabilities
npm audit > pre-update-audit.txt

# Check for outdated packages
npm outdated > outdated-packages.txt

# Review security advisories
npm audit --audit-level moderate
```

#### 3. **Update Execution**
```bash
# Update non-breaking patches
npm update

# Update major versions (requires manual review)
npm install package@latest

# Verify no new vulnerabilities introduced
npm audit
```

#### 4. **Testing Phase**
```bash
# Install updated dependencies
npm ci

# Run security tests
npm run test:security

# Run full test suite
npm test

# Test application functionality
npm run dev
```

#### 5. **Documentation and Commit**
```bash
# Document changes
npm list --depth=0 > post-update-versions.txt
npm audit > post-update-audit.txt

# Create update summary
echo "# Dependency Update Summary" > DEPENDENCY_UPDATE.md
echo "Date: $(date)" >> DEPENDENCY_UPDATE.md
echo "## Vulnerabilities Fixed:" >> DEPENDENCY_UPDATE.md
# ... add details

# Commit changes
git add .
git commit -m "security: update dependencies - $(date +%Y%m%d)"
```

### Emergency Security Updates

For critical vulnerabilities that require immediate attention:

#### 1. **Immediate Assessment**
```bash
# Identify affected packages
npm audit --audit-level critical

# Check for available fixes
npm audit fix --dry-run

# Assess impact on application
npm ls affected-package
```

#### 2. **Rapid Update Process**
```bash
# Create emergency update branch
git checkout -b emergency-security-update-$(date +%Y%m%d)

# Apply security fixes
npm audit fix --force

# Test critical functionality
npm run test:security
npm run test:smoke
```

#### 3. **Expedited Deployment**
```bash
# Emergency commit
git add .
git commit -m "SECURITY: Emergency fix for CVE-XXXX-XXXX"

# Create pull request with security label
gh pr create --title "SECURITY: Emergency dependency update" --label security

# Deploy immediately after review
npm run deploy:emergency
```

## Dependency Overrides

### When to Use Overrides

1. **Transitive dependency vulnerabilities**
2. **Incompatible version requirements**
3. **Supply chain security issues**
4. **Performance or stability fixes**

### Override Configuration

```json
{
  "overrides": {
    "form-data": "^4.0.0",
    "tough-cookie": "^4.1.3",
    "xml2js": "^0.6.2",
    "nth-check": "^2.1.1",
    "css-select": "^5.1.0"
  }
}
```

### Override Documentation

Each override should be documented with:
- **Reason for override**
- **CVE or security issue addressed**
- **Date override was added**
- **Planned removal date**
- **Impact assessment**

Example:
```markdown
## Dependency Overrides

### form-data ^4.0.0
- **Reason**: CVE-2022-29622 - Unsafe random function vulnerability
- **Added**: 2024-12-01
- **Removal**: When upstream dependencies update
- **Impact**: None - API compatible
```

## Security Assessment Process

### New Dependency Evaluation

Before adding any new dependency, assess:

#### 1. **Package Security**
```bash
# Check package security
snyk test package-name

# Review package on npm
npm info package-name

# Check GitHub repository
gh repo view package-owner/package-name
```

#### 2. **Maintainer Assessment**
- **Active maintenance**: Recent commits and releases
- **Community trust**: GitHub stars, downloads, contributors
- **Security track record**: Past vulnerabilities and response
- **Documentation quality**: README, security policy, changelog

#### 3. **Alternatives Analysis**
- Compare multiple packages that solve the same problem
- Evaluate trade-offs between functionality and security
- Consider in-house implementation for critical functionality

### Risk Matrix

| Risk Level | Criteria | Action Required |
|------------|----------|-----------------|
| **Critical** | RCE, Auth bypass, Data exposure | Immediate update/removal |
| **High** | Command injection, Path traversal | Update within 24 hours |
| **Medium** | Information disclosure, DoS | Update within 1 week |
| **Low** | Minor security improvements | Update in next release |

## Lock File Management

### Package-lock.json Security

1. **Always commit lock files** to ensure reproducible builds
2. **Regularly update lock files** with `npm ci` instead of `npm install`
3. **Review lock file changes** in pull requests
4. **Verify integrity** with `npm audit`

### Lock File Verification

```bash
# Verify lock file integrity
npm ci --audit

# Compare installed vs locked versions
npm ls --depth=0
cat package-lock.json | grep -A1 '"version":'

# Regenerate lock file if needed
rm package-lock.json
npm install
```

## Automated Dependency Management

### GitHub Actions Integration

```yaml
# .github/workflows/dependency-updates.yml
name: Dependency Security Updates

on:
  schedule:
    - cron: '0 2 * * 1'  # Weekly on Monday at 2 AM
  workflow_dispatch:

jobs:
  security-updates:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '16'
          cache: 'npm'
      
      - name: Audit dependencies
        run: |
          npm audit --audit-level=moderate
          npm audit --json > audit-results.json
      
      - name: Update dependencies
        run: |
          npm update
          npm audit fix
      
      - name: Run security tests
        run: |
          npm ci
          npm run test:security
      
      - name: Create pull request
        if: success()
        uses: peter-evans/create-pull-request@v4
        with:
          title: 'security: automated dependency updates'
          commit-message: 'security: update dependencies for security fixes'
          branch: dependency-updates-${{ github.run_number }}
          labels: security, dependencies
```

### Dependabot Configuration

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
      day: "monday"
      time: "02:00"
    reviewers:
      - "jordolang"
    labels:
      - "dependencies"
      - "security"
    commit-message:
      prefix: "security"
      include: "scope"
    open-pull-requests-limit: 5
    allow:
      - dependency-type: "direct"
        update-type: "security"
      - dependency-type: "indirect"
        update-type: "security"
```

## Incident Response for Dependency Vulnerabilities

### Discovery Phase

1. **Vulnerability Notification**
   - GitHub security advisory
   - npm audit results
   - Third-party security service alert
   - Manual discovery during review

2. **Initial Assessment**
   ```bash
   # Assess vulnerability impact
   npm audit --json | jq '.vulnerabilities'
   
   # Check if vulnerability affects our usage
   npm ls vulnerable-package
   
   # Review CVE details and CVSS score
   ```

### Response Phase

1. **Impact Analysis**
   - Determine if vulnerable code paths are used
   - Assess potential data exposure or system compromise
   - Evaluate attack vector feasibility

2. **Mitigation Strategy**
   ```bash
   # Option 1: Update to fixed version
   npm install vulnerable-package@fixed-version
   
   # Option 2: Use dependency override
   # Add to package.json overrides section
   
   # Option 3: Remove dependency if possible
   npm uninstall vulnerable-package
   
   # Option 4: Replace with secure alternative
   npm uninstall vulnerable-package
   npm install secure-alternative
   ```

### Communication

1. **Internal Communication**
   - Notify development team immediately
   - Update security incident tracking
   - Document remediation steps

2. **External Communication** (if applicable)
   - User notification for critical vulnerabilities
   - Security advisory publication
   - CVE acknowledgment

## Monitoring and Metrics

### Key Performance Indicators

1. **Vulnerability Metrics**
   - Time to detect new vulnerabilities
   - Time to remediate vulnerabilities
   - Number of open vulnerabilities by severity
   - Percentage of dependencies with known vulnerabilities

2. **Update Metrics**
   - Frequency of dependency updates
   - Success rate of automated updates
   - Number of dependencies behind latest version
   - Time spent on dependency management

### Reporting

Generate monthly security reports:
```bash
# Create dependency security report
npm audit --json > monthly-audit.json
npm outdated --json > outdated-packages.json
npm ls --depth=0 --json > current-dependencies.json

# Generate summary report
node scripts/generate-dependency-report.js
```

## Best Practices Summary

### DO
- ✅ Keep dependencies updated regularly
- ✅ Monitor for security vulnerabilities continuously
- ✅ Use lock files for reproducible builds
- ✅ Document all dependency overrides
- ✅ Test thoroughly after updates
- ✅ Assess new dependencies before adding
- ✅ Automate vulnerability scanning
- ✅ Have an incident response plan

### DON'T
- ❌ Ignore security warnings
- ❌ Update dependencies without testing
- ❌ Add dependencies without security review
- ❌ Commit lock files with vulnerabilities
- ❌ Use deprecated or unmaintained packages
- ❌ Ignore transitive dependency vulnerabilities
- ❌ Deploy without security validation
- ❌ Skip documentation of security changes

---

**Document Version**: 1.0  
**Last Updated**: December 2024  
**Next Review**: March 2025
