"""
Example usage of the Code Block Analyzer
Demonstrates how to use the analyzer to detect dependencies and classify code blocks.
"""

from code_analyzer import CodeAnalyzer, DependencyDetectionSystem
import json


def main():
    """Demonstrate the code block analyzer functionality."""
    
    # Initialize the systems
    analyzer = CodeAnalyzer()
    detection_system = DependencyDetectionSystem()
    
    # Example code blocks to analyze
    example_code_blocks = [
        # 1. Independent Python code
        """
def fibonacci(n):
    \"\"\"Calculate fibonacci number.\"\"\"
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)

# Calculate and print fibonacci numbers
for i in range(10):
    print(f"F({i}) = {fibonacci(i)}")
        """,
        
        # 2. Dependent Python code with imports and env vars
        """
import os
import requests
import json
from datetime import datetime

# Get API key from environment
api_key = os.environ['WEATHER_API_KEY']
base_url = os.getenv('WEATHER_API_URL', 'https://api.openweathermap.org/data/2.5')

def get_weather(city):
    \"\"\"Get weather data for a city.\"\"\"
    url = f"{base_url}/weather?q={city}&appid={api_key}"
    response = requests.get(url)
    
    if response.status_code == 200:
        return response.json()
    return None

# Save weather data to file
weather_data = get_weather('London')
if weather_data:
    with open('weather_data.json', 'w') as f:
        json.dump(weather_data, f, indent=2)
        """,
        
        # 3. JavaScript code with dependencies
        """
const fs = require('fs');
const path = require('path');

// Read configuration
const configPath = path.join(__dirname, 'config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

// Environment variables
const port = process.env.PORT || 3000;
const dbUrl = process.env.DATABASE_URL;

function startServer() {
    console.log(`Server starting on port ${port}`);
    console.log(`Database URL: ${dbUrl}`);
}

startServer();
        """,
        
        # 4. Bash script with external commands
        """
#!/bin/bash

# Environment variables
API_KEY=${API_KEY}
LOG_FILE=${LOG_FILE:-"/var/log/deploy.log"}

# External commands and file operations
git pull origin main
npm install
npm run build

# Check if deployment was successful
if [ $? -eq 0 ]; then
    echo "Deployment successful" >> "$LOG_FILE"
    curl -X POST "https://api.example.com/deploy" -H "Authorization: Bearer $API_KEY"
else
    echo "Deployment failed" >> "$LOG_FILE"
    exit 1
fi
        """,
        
        # 5. Independent JavaScript function
        """
function calculateTax(income, rate) {
    if (income <= 0 || rate <= 0) {
        return 0;
    }
    return income * (rate / 100);
}

function calculateNetIncome(income, taxRate) {
    const tax = calculateTax(income, taxRate);
    return income - tax;
}

// Example usage
const grossIncome = 50000;
const taxRate = 20;
const netIncome = calculateNetIncome(grossIncome, taxRate);
console.log(`Net income: $${netIncome}`);
        """
    ]
    
    print("=" * 60)
    print("CODE BLOCK ANALYZER DEMONSTRATION")
    print("=" * 60)
    
    # Analyze each code block individually
    for i, code in enumerate(example_code_blocks, 1):
        print(f"\n--- ANALYZING CODE BLOCK {i} ---")
        result = analyzer.classify_code_block(code)
        
        print(f"Language: {result['analysis']['language']}")
        print(f"Classification: {result['classification'].upper()}")
        print(f"Has dependencies: {result['has_dependencies']}")
        print(f"Needs user input: {result['needs_user_input']}")
        
        # Show detected dependencies
        dependencies = result['analysis']['dependencies']
        for dep_type, deps in dependencies.items():
            if deps:
                print(f"  {dep_type.replace('_', ' ').title()}: {', '.join(sorted(deps))}")
        
        # Show user input needed
        if result['user_input_needed']:
            print("  User input needed:")
            for category, items in result['user_input_needed'].items():
                print(f"    {category.replace('_', ' ').title()}: {', '.join(items)}")
    
    print("\n" + "=" * 60)
    print("BULK ANALYSIS SUMMARY")
    print("=" * 60)
    
    # Analyze all code blocks together
    results = detection_system.analyze_code_blocks(example_code_blocks)
    summary = detection_system.get_dependency_summary(results)
    
    print(f"Total code blocks analyzed: {summary['total_blocks']}")
    print(f"Independent blocks: {summary['independent_blocks']}")
    print(f"Dependent blocks: {summary['dependent_blocks']}")
    print(f"Dependency ratio: {summary['dependency_ratio']:.2%}")
    
    # Show aggregated user input needed
    if summary['aggregated_user_input_needed']:
        print("\nAggregated user input needed across all blocks:")
        for category, items in summary['aggregated_user_input_needed'].items():
            if items:
                print(f"  {category.replace('_', ' ').title()}: {', '.join(items)}")
    
    print("\n" + "=" * 60)
    print("DETAILED RESULTS (JSON)")
    print("=" * 60)
    
    # Output detailed results as JSON for programmatic use
    detailed_results = {
        'individual_results': results,
        'summary': summary
    }
    
    print(json.dumps(detailed_results, indent=2, default=str))


if __name__ == '__main__':
    main()
