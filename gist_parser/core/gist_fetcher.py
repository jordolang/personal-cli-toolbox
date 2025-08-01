"""
GitHub Gist Fetcher Module

Handles fetching gist content from GitHub API using HTTPS authentication.
Supports both public and private gists based on user authentication.
"""

import requests
import json
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
from urllib.parse import urlparse
import re


@dataclass
class GistFile:
    """Represents a single file within a gist"""
    filename: str
    content: str
    language: Optional[str]
    size: int
    raw_url: str
    type: str


@dataclass
class GistMetadata:
    """Metadata for a GitHub gist"""
    id: str
    description: str
    public: bool
    created_at: str
    updated_at: str
    owner: str
    html_url: str
    git_pull_url: str
    git_push_url: str
    files: Dict[str, GistFile]


class GitHubGistFetcher:
    """
    Fetches gist content from GitHub API with HTTPS authentication
    """
    
    def __init__(self, username: str = "jordolang", token: Optional[str] = None):
        """
        Initialize the gist fetcher
        
        Args:
            username: GitHub username for authentication
            token: Personal access token for GitHub API (optional for public gists)
        """
        self.username = username
        self.token = token
        self.base_url = "https://api.github.com"
        self.session = requests.Session()
        
        # Set up authentication headers
        if token:
            self.session.headers.update({
                'Authorization': f'token {token}',
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': f'gist-parser/{username}'
            })
        else:
            self.session.headers.update({
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': f'gist-parser/{username}'
            })
    
    def extract_gist_id(self, gist_url_or_id: str) -> str:
        """
        Extract gist ID from various input formats
        
        Args:
            gist_url_or_id: Can be a full URL, shortened URL, or just the gist ID
            
        Returns:
            The gist ID string
            
        Raises:
            ValueError: If the gist ID cannot be extracted
        """
        # If it's already just an ID (alphanumeric string)
        if re.match(r'^[a-f0-9]+$', gist_url_or_id):
            return gist_url_or_id
        
        # Extract from various URL formats
        patterns = [
            r'gist\.github\.com/(?:[^/]+/)?([a-f0-9]+)',  # Standard gist URL
            r'gist\.github\.com/([a-f0-9]+)',             # Direct gist URL
            r'/gists?/([a-f0-9]+)',                       # API or relative URL
        ]
        
        for pattern in patterns:
            match = re.search(pattern, gist_url_or_id)
            if match:
                return match.group(1)
        
        raise ValueError(f"Could not extract gist ID from: {gist_url_or_id}")
    
    def fetch_gist(self, gist_url_or_id: str) -> GistMetadata:
        """
        Fetch a gist from GitHub API
        
        Args:
            gist_url_or_id: Gist URL or ID
            
        Returns:
            GistMetadata object containing all gist information
            
        Raises:
            requests.RequestException: If API request fails
            ValueError: If gist ID cannot be extracted or gist not found
        """
        gist_id = self.extract_gist_id(gist_url_or_id)
        url = f"{self.base_url}/gists/{gist_id}"
        
        try:
            response = self.session.get(url)
            response.raise_for_status()
            
            gist_data = response.json()
            return self._parse_gist_response(gist_data)
            
        except requests.RequestException as e:
            if hasattr(e, 'response') and e.response.status_code == 404:
                raise ValueError(f"Gist not found: {gist_id}")
            raise
    
    def fetch_user_gists(self, username: Optional[str] = None, 
                        per_page: int = 30, page: int = 1) -> List[GistMetadata]:
        """
        Fetch gists for a specific user
        
        Args:
            username: GitHub username (defaults to authenticated user)
            per_page: Number of gists per page (max 100)
            page: Page number to fetch
            
        Returns:
            List of GistMetadata objects
        """
        if username:
            url = f"{self.base_url}/users/{username}/gists"
        else:
            url = f"{self.base_url}/gists"
        
        params = {
            'per_page': min(per_page, 100),
            'page': page
        }
        
        response = self.session.get(url, params=params)
        response.raise_for_status()
        
        gists_data = response.json()
        return [self._parse_gist_response(gist) for gist in gists_data]
    
    def _parse_gist_response(self, gist_data: Dict) -> GistMetadata:
        """
        Parse GitHub API gist response into GistMetadata object
        
        Args:
            gist_data: Raw gist data from GitHub API
            
        Returns:
            GistMetadata object
        """
        files = {}
        for filename, file_data in gist_data.get('files', {}).items():
            files[filename] = GistFile(
                filename=filename,
                content=file_data.get('content', ''),
                language=file_data.get('language'),
                size=file_data.get('size', 0),
                raw_url=file_data.get('raw_url', ''),
                type=file_data.get('type', 'text/plain')
            )
        
        return GistMetadata(
            id=gist_data['id'],
            description=gist_data.get('description', ''),
            public=gist_data.get('public', True),
            created_at=gist_data.get('created_at', ''),
            updated_at=gist_data.get('updated_at', ''),
            owner=gist_data.get('owner', {}).get('login', ''),
            html_url=gist_data.get('html_url', ''),
            git_pull_url=gist_data.get('git_pull_url', ''),
            git_push_url=gist_data.get('git_push_url', ''),
            files=files
        )
    
    def get_file_content(self, raw_url: str) -> str:
        """
        Fetch raw file content directly from GitHub
        
        Args:
            raw_url: Direct URL to raw file content
            
        Returns:
            File content as string
        """
        response = self.session.get(raw_url)
        response.raise_for_status()
        return response.text
