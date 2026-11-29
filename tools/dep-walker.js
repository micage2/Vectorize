const fs = require('fs');
const path = require('path');

const root = process.argv[2] || '.';
const entry = process.argv[3] || path.join(root, 'index.js');

// Parse arguments: find --include, then collect globs after it
let includeGlobs = ['*.js', '*.ts'];
let ignoreArg = '';
const includeIdx = process.argv.indexOf('--include');
if (includeIdx !== -1) {
    includeGlobs = process.argv.slice(includeIdx + 1);
    const ignoreIdx = process.argv.indexOf('--ignore');
    if (ignoreIdx !== -1 && ignoreIdx > includeIdx) {
        ignoreArg = process.argv.slice(ignoreIdx + 1).join(',');
    }
} else {
    const ignoreIdx = process.argv.indexOf('--ignore');
    if (ignoreIdx !== -1) {
        ignoreArg = process.argv.slice(ignoreIdx + 1).join(',');
    }
}

const ignorePaths = ignoreArg ? ignoreArg.split(',').map(p => path.resolve(root, p)) : [];

const includePatterns = includeGlobs.map(g => {
    const ext = g.replace('*', '');
    return ext; // e.g. '.js', '.ts'
});

function isIncluded(relPath) {
    const ext = path.extname(relPath);
    return includePatterns.includes(ext);
}

function walk(dir, files = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.relative(root, path.resolve(dir, entry.name));
        if (entry.isDirectory()) {
            if (entry.name === 'node_modules' || entry.name === '.git') continue;
            walk(full, files);
        } else {
            if (!isIgnored(full) && isIncluded(full)) files.push(full);
        }
    }
    return files;
}

function isIgnored(relPath) {
    const abs = path.resolve(root, relPath);
    return ignorePaths.some(p => abs === p || abs.startsWith(p + path.sep));
}

function resolveImport(importPath, fromFile) {
    if (!importPath.startsWith('.')) return null;
    const base = path.resolve(path.dirname(fromFile), importPath);
    const rel = path.relative(root, base);
    for (const ext of ['', '.js', '.ts', '.jsx', '.tsx', '.mjs', '.cjs']) {
        if (fs.existsSync(rel + ext)) return rel + ext;
    }
    const indexPath = path.join(rel, 'index.js');
    if (fs.existsSync(indexPath)) return indexPath;
    return null;
}

function buildGraph(entry) {
    const visited = new Set();
    const queue = [entry];
    while (queue.length) {
        const file = queue.shift();
        if (!fs.existsSync(file)) continue;
        if (visited.has(file)) continue;
        visited.add(file);
        const content = fs.readFileSync(file, 'utf8');
        const importRegex = /import\s+['"]([^'"]+)['"]|import\s+.*?from\s+['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
        let match;
        while ((match = importRegex.exec(content)) !== null) {
            const importPath = match[1] || match[2] || match[3];
            if (!importPath) continue;
            const resolved = resolveImport(importPath, file);
            if (resolved && !visited.has(resolved)) queue.push(resolved);
        }
    }
    return visited;
}

const allFiles = walk(root);
const reachable = buildGraph(entry);

const unreachable = allFiles.filter(f => !reachable.has(f));
if (unreachable.length === 0) {
    console.log('All files are reachable.');
} else {
    console.log(`\n${unreachable.length} unreachable files:\n`);
    unreachable.forEach(f => console.log('  ', f));
}
