import chalk from 'chalk';
import * as fs from 'fs';
import * as path from 'path';

export interface NpmCommandInfo {
  name: string;
  command: string;
  description?: string;
  category?: 'notable' | 'package';
}

function getHardcodedCommands(): NpmCommandInfo[] {
  return [
    {
      name: 'Create Docs (Fumadocs)',
      command: 'npx @fumadocs/cli',
      description: 'Initialize Fumadocs in the current project',
      category: 'notable'
    },
    {
      name: 'Add Fumadocs UI Components',
      command: 'npx @fumadocs/cli add',
      description: 'Install Fumadocs UI components into the project',
      category: 'notable'
    },
    {
      name: 'Customize Fumadocs Layouts',
      command: 'npx @fumadocs/cli customise',
      description: 'Customize Fumadocs layouts/presets',
      category: 'notable'
    },
    {
      name: 'Create My Docs (Workflow)',
      command: 'npx create-my-docs {project_folder}',
      description: 'Add Fumadocs documentation into any folder or project',
      category: 'notable'
    }
  ];
}

function loadPackageJsonScripts(cwd: string): NpmCommandInfo[] {
  const pkgPath = path.join(cwd, 'package.json');
  const results: NpmCommandInfo[] = [];

  if (!fs.existsSync(pkgPath)) return results;

  try {
    const raw = fs.readFileSync(pkgPath, 'utf8');
    const pkg = JSON.parse(raw);
    const scripts = pkg?.scripts || {};

    for (const [name, cmd] of Object.entries<string>(scripts)) {
      results.push({
        name: name,
        command: `npm run ${name}`,
        description: cmd,
        category: 'package'
      });
    }
  } catch (err) {
    // If parsing fails, just return empty; caller will handle messaging
  }

  return results;
}

export async function showNpmCommands(): Promise<void> {
  const cwd = process.cwd();
  const notable = getHardcodedCommands();
  const packageScripts = loadPackageJsonScripts(cwd);

  const hasPackage = packageScripts.length > 0;

  console.log(chalk.cyan('📦 NPM Command Discovery'));
  console.log(chalk.gray('═'.repeat(60)));

  // Notable commands section
  console.log(chalk.bold('\n⭐ Notable Commands'));
  console.log(chalk.gray('─'.repeat(20)));
  for (const cmd of notable) {
    const name = chalk.bold(cmd.name);
    const desc = cmd.description ? chalk.gray(` - ${cmd.description}`) : '';
    console.log(`• ${name}${desc}`);
    console.log(chalk.dim(`  ${cmd.command}`));
  }

  // package.json scripts section (optional)
  console.log(chalk.bold('\n🧰 package.json Scripts'));
  console.log(chalk.gray('─'.repeat(20)));
  if (hasPackage) {
    for (const s of packageScripts) {
      const name = chalk.green(s.name);
      const desc = s.description ? chalk.gray(` - ${s.description}`) : '';
      console.log(`• ${name}${desc}`);
      console.log(chalk.dim(`  ${s.command}`));
    }
  } else {
    console.log(chalk.yellow('No package.json found or no scripts defined in this directory.'));
  }

  console.log(chalk.gray('\n═'.repeat(60)));
  console.log(chalk.cyan(`📊 Total: ${notable.length + packageScripts.length} items`));
}
