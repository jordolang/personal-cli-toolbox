#!/usr/bin/env node

/**
 * System Information Script
 * Displays comprehensive system information
 */

const os = require('os');
const fs = require('fs');
const path = require('path');

console.log('🖥️  System Information Report');
console.log('='.repeat(50));

console.log('\n📊 Basic System Info:');
console.log(`Platform: ${os.platform()}`);
console.log(`Architecture: ${os.arch()}`);
console.log(`Hostname: ${os.hostname()}`);
console.log(`OS Release: ${os.release()}`);
console.log(`OS Version: ${os.version()}`);

console.log('\n💾 Memory Information:');
const totalMem = os.totalmem();
const freeMem = os.freemem();
const usedMem = totalMem - freeMem;
console.log(`Total Memory: ${(totalMem / 1024 / 1024 / 1024).toFixed(2)} GB`);
console.log(`Free Memory: ${(freeMem / 1024 / 1024 / 1024).toFixed(2)} GB`);
console.log(`Used Memory: ${(usedMem / 1024 / 1024 / 1024).toFixed(2)} GB`);
console.log(`Memory Usage: ${((usedMem / totalMem) * 100).toFixed(2)}%`);

console.log('\n🔧 CPU Information:');
const cpus = os.cpus();
console.log(`CPU Model: ${cpus[0].model}`);
console.log(`CPU Cores: ${cpus.length}`);
console.log(`CPU Speed: ${cpus[0].speed} MHz`);

console.log('\n⏱️  System Uptime:');
const uptime = os.uptime();
const days = Math.floor(uptime / 86400);
const hours = Math.floor((uptime % 86400) / 3600);
const minutes = Math.floor((uptime % 3600) / 60);
console.log(`Uptime: ${days}d ${hours}h ${minutes}m`);

console.log('\n🌐 Network Interfaces:');
const interfaces = os.networkInterfaces();
Object.keys(interfaces).forEach(name => {
  const iface = interfaces[name];
  const external = iface.find(addr => !addr.internal);
  if (external) {
    console.log(`${name}: ${external.address} (${external.family})`);
  }
});

console.log('\n👤 User Information:');
console.log(`Username: ${os.userInfo().username}`);
console.log(`Home Directory: ${os.userInfo().homedir}`);
console.log(`Shell: ${os.userInfo().shell || 'N/A'}`);

console.log('\n📁 Directory Information:');
console.log(`Current Directory: ${process.cwd()}`);
console.log(`Script Directory: ${__dirname}`);
console.log(`Node.js Version: ${process.version}`);

console.log('\n🔋 Load Average:');
const loadAvg = os.loadavg();
console.log(`1 min: ${loadAvg[0].toFixed(2)}`);
console.log(`5 min: ${loadAvg[1].toFixed(2)}`);
console.log(`15 min: ${loadAvg[2].toFixed(2)}`);

console.log('\n✅ System information report completed!');
