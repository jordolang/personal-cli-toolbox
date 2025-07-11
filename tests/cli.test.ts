import { CLI } from '../src/cli/index';
import { SystemUtils } from '../src/core/utils';

describe('CLI', () => {
  it('should create a CLI instance', () => {
    const cli = new CLI();
    expect(cli).toBeDefined();
  });
});

describe('SystemUtils', () => {
  it('should get system information', () => {
    const info = SystemUtils.getSystemInfo();
    expect(info).toBeDefined();
    expect(info.platform).toBeDefined();
    expect(info.arch).toBeDefined();
    expect(info.nodeVersion).toBeDefined();
  });

  it('should detect platform correctly', () => {
    const isWindows = SystemUtils.isWindows();
    const isMacOS = SystemUtils.isMacOS();
    const isLinux = SystemUtils.isLinux();
    
    // At least one should be true
    expect(isWindows || isMacOS || isLinux).toBe(true);
  });
});
