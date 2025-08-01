"""
Code Block Analyzer
Analyzes code blocks for dependencies and classifies them as independent or dependent.
"""

import re
import os
from typing import Dict, List, Set, Union, Any
from enum import Enum


class DependencyType(Enum):
    """Types of dependencies that can be detected in code blocks."""
    IMPORT = "import"
    FILE_PATH = "file_path"
    ENVIRONMENT_VARIABLE = "environment_variable"
    EXTERNAL_COMMAND = "external_command"


class CodeBlockClassification(Enum):
    """Classification of code blocks based on dependency analysis."""
    INDEPENDENT = "independent"
    DEPENDENT = "dependent"


class CodeAnalyzer:
    """Main analyzer class for detecting dependencies in code blocks."""
    
    def __init__(self):
        self.language_patterns = {
            'python': {
                'imports': [
                    r'^import\s+([a-zA-Z_][a-zA-Z0-9_]*(?:\.[a-zA-Z_][a-zA-Z0-9_]*)*)',
                    r'^from\s+([a-zA-Z_][a-zA-Z0-9_]*(?:\.[a-zA-Z_][a-zA-Z0-9_]*)*)\s+import',
                ],
                'file_paths': [
                    r'["\']([^"\']*\.[a-zA-Z0-9]+)["\']',  # Files with extensions
                    r'["\']([^"\']+/[^"\']*)["\']',  # Directory paths with content
                ],
                'env_vars': [
                    r'os\.environ\[["\']([^"\']+)["\']\]',
                    r'os\.getenv\(["\']([^"\']+)["\']',
                    r'getenv\(["\']([^"\']+)["\']',
                ],
                'commands': [
                    r'subprocess\.(?:run|call|Popen)\(["\']([^"\']+)["\']',
                    r'os\.system\(["\']([^"\']+)["\']',
                    r'os\.popen\(["\']([^"\']+)["\']',
                ],
            },
            'javascript': {
                'imports': [
                    r'import\s+.*\s+from\s+["\']([^"\']+)["\']',
                    r'require\(["\']([^"\']+)["\']\)',
                    r'import\(["\']([^"\']+)["\']\)',
                ],
                'file_paths': [
                    r'["\']([^"\']*\.[a-zA-Z0-9]+)["\']',
                    r'["\'](\./[^"\']+)["\']',
                    r'["\'](\.\./[^"\']+)["\']',
                ],
                'env_vars': [
                    r'process\.env\.([a-zA-Z_][a-zA-Z0-9_]*)',
                    r'process\.env\[["\']([^"\']+)["\']\]',
                ],
                'commands': [
                    r'exec\(["\']([^"\']+)["\']',
                    r'spawn\(["\']([^"\']+)["\']',
                    r'execSync\(["\']([^"\']+)["\']',
                ],
            },
            'bash': {
                'imports': [
                    r'source\s+([^\s]+)',
                    r'\.\s+([^\s]+)',
                ],
                'file_paths': [
                    r'["\']([^"\']*\.[a-zA-Z0-9]+)["\']',
                    r'([^\s]+\.[a-zA-Z0-9]+)',
                ],
                'env_vars': [
                    r'\$\{([a-zA-Z_][a-zA-Z0-9_]*)\}',
                    r'\$([a-zA-Z_][a-zA-Z0-9_]*)',
                ],
                'commands': [
                    r'([a-zA-Z_][a-zA-Z0-9_-]*)\s+',  # Basic command detection
                ],
            },
        }
    
    def detect_language(self, code: str) -> str:
        """Detect the programming language of the code block."""
        # Simple heuristics for language detection
        if 'import ' in code or 'from ' in code and 'def ' in code:
            return 'python'
        elif 'require(' in code or 'import ' in code and ('function' in code or '=>' in code):
            return 'javascript'
        elif '#!/bin/bash' in code or 'echo ' in code or 'if [' in code:
            return 'bash'
        else:
            return 'unknown'
    
    def analyze_imports(self, code: str, language: str) -> Set[str]:
        """Analyze import statements in the code."""
        imports = set()
        if language in self.language_patterns:
            patterns = self.language_patterns[language].get('imports', [])
            for pattern in patterns:
                matches = re.findall(pattern, code, re.MULTILINE)
                imports.update(matches)
        return imports
    
    def analyze_file_paths(self, code: str, language: str) -> Set[str]:
        """Analyze file path references in the code."""
        file_paths = set()
        if language in self.language_patterns:
            patterns = self.language_patterns[language].get('file_paths', [])
            for pattern in patterns:
                matches = re.findall(pattern, code, re.MULTILINE)
                file_paths.update(matches)
        return file_paths
    
    def analyze_environment_variables(self, code: str, language: str) -> Set[str]:
        """Analyze environment variable usage in the code."""
        env_vars = set()
        if language in self.language_patterns:
            patterns = self.language_patterns[language].get('env_vars', [])
            for pattern in patterns:
                matches = re.findall(pattern, code, re.MULTILINE)
                env_vars.update(matches)
        return env_vars
    
    def analyze_external_commands(self, code: str, language: str) -> Set[str]:
        """Analyze external command calls in the code."""
        commands = set()
        if language in self.language_patterns:
            patterns = self.language_patterns[language].get('commands', [])
            for pattern in patterns:
                matches = re.findall(pattern, code, re.MULTILINE)
                commands.update(matches)
        return commands
    
    def analyze_dependencies(self, code: str) -> Dict[str, Any]:
        """Perform comprehensive dependency analysis on a code block."""
        language = self.detect_language(code)
        
        analysis = {
            'language': language,
            'dependencies': {
                DependencyType.IMPORT.value: self.analyze_imports(code, language),
                DependencyType.FILE_PATH.value: self.analyze_file_paths(code, language),
                DependencyType.ENVIRONMENT_VARIABLE.value: self.analyze_environment_variables(code, language),
                DependencyType.EXTERNAL_COMMAND.value: self.analyze_external_commands(code, language),
            }
        }
        
        return analysis
    
    def check_user_input_needed(self, dependencies: Dict[str, Set[str]]) -> Dict[str, List[str]]:
        """Check which dependencies might need user input or configuration."""
        user_input_needed = {}
        
        # Check environment variables
        env_vars = dependencies.get(DependencyType.ENVIRONMENT_VARIABLE.value, set())
        missing_env_vars = []
        for var in env_vars:
            if not os.getenv(var):
                missing_env_vars.append(var)
        if missing_env_vars:
            user_input_needed['missing_environment_variables'] = missing_env_vars
        
        # Check file paths
        file_paths = dependencies.get(DependencyType.FILE_PATH.value, set())
        missing_files = []
        for path in file_paths:
            if not os.path.exists(path):
                missing_files.append(path)
        if missing_files:
            user_input_needed['missing_files'] = missing_files
        
        # External commands might need installation
        commands = dependencies.get(DependencyType.EXTERNAL_COMMAND.value, set())
        if commands:
            user_input_needed['external_commands_to_verify'] = list(commands)
        
        return user_input_needed
    
    def classify_code_block(self, code: str) -> Dict[str, Any]:
        """Classify a code block as independent or dependent."""
        analysis = self.analyze_dependencies(code)
        dependencies = analysis['dependencies']
        user_input_needed = self.check_user_input_needed(dependencies)
        
        # Determine if code block has any dependencies
        has_dependencies = any(
            len(deps) > 0 for deps in dependencies.values()
        )
        
        # Determine if user input is needed
        needs_user_input = len(user_input_needed) > 0
        
        # Classification logic
        if not has_dependencies:
            classification = CodeBlockClassification.INDEPENDENT
        elif needs_user_input:
            classification = CodeBlockClassification.DEPENDENT
        else:
            # Has dependencies but they're satisfied
            classification = CodeBlockClassification.INDEPENDENT
        
        result = {
            'classification': classification.value,
            'analysis': analysis,
            'user_input_needed': user_input_needed,
            'has_dependencies': has_dependencies,
            'needs_user_input': needs_user_input,
        }
        
        return result


class DependencyDetectionSystem:
    """System for detecting and managing code block dependencies."""
    
    def __init__(self):
        self.analyzer = CodeAnalyzer()
    
    def analyze_code_blocks(self, code_blocks: List[str]) -> List[Dict[str, Any]]:
        """Analyze multiple code blocks for dependencies."""
        results = []
        for i, code in enumerate(code_blocks):
            result = self.analyzer.classify_code_block(code)
            result['block_index'] = i
            results.append(result)
        return results
    
    def get_dependency_summary(self, results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Generate a summary of dependency analysis results."""
        total_blocks = len(results)
        independent_blocks = sum(1 for r in results if r['classification'] == 'independent')
        dependent_blocks = total_blocks - independent_blocks
        
        all_user_input_needed = {}
        for result in results:
            user_input = result.get('user_input_needed', {})
            for key, values in user_input.items():
                if key not in all_user_input_needed:
                    all_user_input_needed[key] = set()
                all_user_input_needed[key].update(values)
        
        # Convert sets back to lists for JSON serialization
        for key in all_user_input_needed:
            all_user_input_needed[key] = list(all_user_input_needed[key])
        
        summary = {
            'total_blocks': total_blocks,
            'independent_blocks': independent_blocks,
            'dependent_blocks': dependent_blocks,
            'dependency_ratio': dependent_blocks / total_blocks if total_blocks > 0 else 0,
            'aggregated_user_input_needed': all_user_input_needed,
        }
        
        return summary
