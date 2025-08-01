"""
Gist Order Handler Module

Handles ordering of multiple files within a gist.
Ensures correct execution order for files that have dependencies on one another.
"""

from typing import List, Dict, Set, Tuple
from collections import OrderedDict, defaultdict
from dataclasses import dataclass
from pathlib import Path
import re


@dataclass
class OrderedGist:
    """Represents an ordered collection of files in a gist"""
    files: OrderedDict[str, str]
    execution_order: List[str]
    dependency_graph: Dict[str, List[str]]


class GistOrderHandler:
    """Handles ordering of files within a gist"""
    
    # File type execution priority (lower number = higher priority)
    FILE_PRIORITIES = {
        '.dockerfile': 1,
        'dockerfile': 1,
        '.env': 2,
        '.json': 3,
        '.yaml': 3,
        '.yml': 3,
        '.toml': 3,
        '.ini': 3,
        '.cfg': 3,
        '.py': 10,
        '.js': 10,
        '.ts': 10,
        '.sh': 10,
        '.bash': 10,
        '.ps1': 10,
        '.rb': 10,
        '.pl': 10,
        '.php': 10,
        '.go': 10,
        '.rs': 10,
        '.java': 10,
        '.cpp': 10,
        '.c': 10,
        '.cs': 10,
        '.md': 20,
        '.txt': 20,
    }

    def order_files_by_dependency(self, files: Dict[str, str]) -> OrderedGist:
        """
        Order files by dependencies inferred from their content and type

        Args:
            files: A dictionary of filenames to their content

        Returns:
            OrderedGist: An ordered collection with dependency information
        """
        if len(files) <= 1:
            # Single file or empty, no ordering needed
            ordered_files = OrderedDict(files)
            return OrderedGist(
                files=ordered_files,
                execution_order=list(files.keys()),
                dependency_graph={}
            )
        
        # Build dependency graph
        dependency_graph = self._build_dependency_graph(files)
        
        # Perform topological sort
        execution_order = self._topological_sort(list(files.keys()), dependency_graph)
        
        # Create ordered dictionary based on execution order
        ordered_files = OrderedDict()
        for filename in execution_order:
            ordered_files[filename] = files[filename]
        
        return OrderedGist(
            files=ordered_files,
            execution_order=execution_order,
            dependency_graph=dependency_graph
        )
    
    def _build_dependency_graph(self, files: Dict[str, str]) -> Dict[str, List[str]]:
        """
        Build a dependency graph by analyzing file content and types
        
        Returns:
            Dict mapping filename to list of files it depends on
        """
        graph = defaultdict(list)
        filenames = set(files.keys())
        
        for filename, content in files.items():
            dependencies = self._extract_dependencies(filename, content, filenames)
            graph[filename] = dependencies
        
        return dict(graph)
    
    def _extract_dependencies(self, filename: str, content: str, available_files: Set[str]) -> List[str]:
        """
        Extract dependencies from file content
        """
        dependencies = []
        file_ext = Path(filename).suffix.lower()
        
        # Python imports
        if file_ext == '.py':
            # Look for relative imports that might reference other files
            import_patterns = [
                r'from\s+\.([\w_]+)\s+import',  # from .module import
                r'import\s+([\w_]+)',           # import module
            ]
            
            for pattern in import_patterns:
                matches = re.findall(pattern, content)
                for match in matches:
                    # Check if there's a corresponding .py file
                    potential_file = f"{match}.py"
                    if potential_file in available_files:
                        dependencies.append(potential_file)
        
        # JavaScript/Node.js requires
        elif file_ext in ['.js', '.ts']:
            # Look for require statements and ES6 imports
            patterns = [
                r"require\(['\"]\./([^'\"]+)['\"]\)",  # require('./module')
                r"import.*from\s+['\"]\./([^'\"]+)['\"]"  # import from './module'
            ]
            
            for pattern in patterns:
                matches = re.findall(pattern, content)
                for match in matches:
                    # Try different extensions
                    for ext in ['.js', '.ts', '.json']:
                        potential_file = f"{match}{ext}"
                        if potential_file in available_files:
                            dependencies.append(potential_file)
        
        # Shell scripts
        elif file_ext in ['.sh', '.bash']:
            # Look for source commands
            patterns = [
                r"source\s+['\"]?([^'\"\s]+)['\"]?",  # source file
                r"\.\s+['\"]?([^'\"\s]+)['\"]?"      # . file
            ]
            
            for pattern in patterns:
                matches = re.findall(pattern, content)
                for match in matches:
                    if match in available_files:
                        dependencies.append(match)
        
        return dependencies
    
    def _topological_sort(self, nodes: List[str], graph: Dict[str, List[str]]) -> List[str]:
        """
        Perform topological sort with fallback to priority-based ordering
        """
        # Calculate in-degrees
        in_degree = {node: 0 for node in nodes}
        for node in nodes:
            for dep in graph.get(node, []):
                if dep in in_degree:
                    in_degree[dep] += 1
        
        # Start with nodes that have no dependencies
        queue = [node for node in nodes if in_degree[node] == 0]
        
        # Sort queue by priority (file type and name)
        queue.sort(key=lambda x: (self._get_file_priority(x), x))
        
        result = []
        
        while queue:
            # Process node with highest priority
            current = queue.pop(0)
            result.append(current)
            
            # Update in-degrees for dependent nodes
            for node in nodes:
                if current in graph.get(node, []):
                    in_degree[node] -= 1
                    if in_degree[node] == 0:
                        queue.append(node)
            
            # Maintain priority order
            queue.sort(key=lambda x: (self._get_file_priority(x), x))
        
        # Check for circular dependencies
        if len(result) != len(nodes):
            # Circular dependency detected, fall back to priority ordering
            remaining = [node for node in nodes if node not in result]
            remaining.sort(key=lambda x: (self._get_file_priority(x), x))
            result.extend(remaining)
        
        return result
    
    def _get_file_priority(self, filename: str) -> int:
        """
        Get execution priority for a file based on its type and name
        """
        # Check exact filename matches first
        if filename.lower() in self.FILE_PRIORITIES:
            return self.FILE_PRIORITIES[filename.lower()]
        
        # Check extension
        ext = Path(filename).suffix.lower()
        if ext in self.FILE_PRIORITIES:
            return self.FILE_PRIORITIES[ext]
        
        # Special naming conventions
        filename_lower = filename.lower()
        if any(name in filename_lower for name in ['setup', 'install', 'config']):
            return 5  # Higher priority for setup files
        elif any(name in filename_lower for name in ['main', 'app', 'index']):
            return 15  # Main files should run after dependencies
        elif any(name in filename_lower for name in ['test', 'spec']):
            return 25  # Tests should run last
        
        return 10  # Default priority

