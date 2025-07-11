import { SystemUtils } from '../src/core/utils';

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

  it('should get config and data paths', () => {
    const { FileUtils } = require('../src/core/utils');
    const configPath = FileUtils.getConfigPath();
    const dataPath = FileUtils.getDataPath();
    
    expect(configPath).toBeDefined();
    expect(dataPath).toBeDefined();
    expect(typeof configPath).toBe('string');
    expect(typeof dataPath).toBe('string');
  });
});
