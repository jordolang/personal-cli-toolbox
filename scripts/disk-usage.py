#!/usr/bin/env python3

"""
Disk Usage Script
Shows disk usage information for all mounted drives
"""

import os
import shutil
import sys
from datetime import datetime

def get_size_format(bytes, suffix="B"):
    """Convert bytes to human readable format"""
    for unit in ["", "K", "M", "G", "T", "P"]:
        if bytes < 1024.0:
            return f"{bytes:.2f}{unit}{suffix}"
        bytes /= 1024.0
    return f"{bytes:.2f}E{suffix}"

def get_disk_usage():
    """Get disk usage for all drives"""
    print("💿 Disk Usage Information")
    print("=" * 60)
    
    # Get current working directory stats
    try:
        cwd = os.getcwd()
        total, used, free = shutil.disk_usage(cwd)
        
        print(f"\n📁 Current Directory: {cwd}")
        print(f"Total Space: {get_size_format(total)}")
        print(f"Used Space:  {get_size_format(used)}")
        print(f"Free Space:  {get_size_format(free)}")
        print(f"Usage:       {(used / total) * 100:.2f}%")
        
        # Visual bar
        bar_length = 50
        used_bars = int((used / total) * bar_length)
        free_bars = bar_length - used_bars
        bar = "█" * used_bars + "░" * free_bars
        print(f"[{bar}]")
        
    except Exception as e:
        print(f"❌ Error getting disk usage: {e}")
    
    # Try to get additional drive information (works better on Windows)
    if sys.platform == "win32":
        try:
            import string
            print(f"\n🖥️  Windows Drive Information:")
            print("-" * 40)
            
            for drive in string.ascii_uppercase:
                drive_path = f"{drive}:\\"
                if os.path.exists(drive_path):
                    try:
                        total, used, free = shutil.disk_usage(drive_path)
                        usage_percent = (used / total) * 100
                        print(f"Drive {drive}: {get_size_format(free)} free of {get_size_format(total)} ({usage_percent:.1f}% used)")
                    except:
                        continue
        except ImportError:
            pass
    
    # Unix-like systems
    elif sys.platform in ["linux", "darwin"]:
        try:
            print(f"\n🐧 Mount Points:")
            print("-" * 40)
            
            # Read from /proc/mounts (Linux) or use common mount points
            mount_points = ["/", "/home", "/var", "/tmp", "/usr"]
            
            for mount_point in mount_points:
                if os.path.exists(mount_point):
                    try:
                        total, used, free = shutil.disk_usage(mount_point)
                        usage_percent = (used / total) * 100
                        print(f"{mount_point}: {get_size_format(free)} free of {get_size_format(total)} ({usage_percent:.1f}% used)")
                    except:
                        continue
        except:
            pass
    
    print(f"\n📊 Report generated at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("✅ Disk usage analysis completed!")

if __name__ == "__main__":
    get_disk_usage()
