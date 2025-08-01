#!/usr/bin/env python3
"""
Test script with dependencies to demonstrate the user interaction system.
This script contains various types of dependencies that would trigger prompts.
"""

import os
import json
import subprocess
from pathlib import Path

# Environment variable dependency
api_key = os.getenv("MY_API_KEY")
database_url = os.environ["DATABASE_URL"]

# File path dependencies
config_file = "config.json"
data_file = "/path/to/data.csv"
log_file = "./logs/app.log"

# External command dependencies
result = subprocess.run("git status", shell=True, capture_output=True)
output = subprocess.Popen("curl -s http://api.example.com", shell=True)

# Configuration values that might need user input
settings = {
    "port": 8080,
    "host": "localhost",
    "debug": True
}

def main():
    print("Running application with dependencies...")
    
    # Use the dependencies
    if api_key:
        print(f"Using API key: {api_key[:8]}...")
    
    if os.path.exists(config_file):
        with open(config_file) as f:
            config = json.load(f)
        print(f"Loaded config: {config}")
    
    print("Application completed successfully!")

if __name__ == "__main__":
    main()
