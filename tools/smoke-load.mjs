#!/usr/bin/env node
// 加载冒烟（质量门 #2）：用真实 DSH 的 @deepseek-ai/dsh-skill-filesystem provider
// 在隔离 DSH_HOME 中加载全部技能，断言每个磁盘技能目录都注册成功、无多余/缺失/空 description。
// 用法:
//   node tools/smoke-load.mjs                                  # 自动解析已安装包（cwd 向上）
//   node tools/smoke-load.mjs --pkg <dsh 安装里的 dsh-skill-filesystem/lib/index.js>
//   DSH_SKILL_FS_PKG=<同上> node tools/smoke-load.mjs
// 本机 DSH 示例: D:\CY\dsh\dsh\node_modules\@deepseek-ai\dsh-skill-filesystem
// 零依赖；包路径只在本机找，不写死仓库内。
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SKILLS_DIR = join(ROOT, 'skills')
const argv = process.argv.slice(2)
const pkgFlag = argv.indexOf('--pkg')
let pkgPath = pkgFlag >= 0 ? argv[pkgFlag + 1] : (process.env.DSH_SKILL_FS_PKG || '')

function findInstalledPkg() {
  // 从 cwd 向上 require.resolve 官方包（在已装 DSH 的 checkout/node_modules 里运行时生效）
  try {
    const req = createRequire(join(process.cwd(), 'noop.js'))
    return req.resolve('@deepseek-ai/dsh-skill-filesystem/lib/index.js')
  } catch { return '' }
}

// 递归复制（Windows 下 cpSync 对含中文的 Temp 路径偶发 EIO，用手动复制兜底）
function copyDir(src, dst) {
  mkdirSync(dst, { recursive: true })
  for (const name of readdirSync(src)) {
    const s = join(src, name), d = join(dst, name)
    statSync(s).isDirectory() ? copyDir(s, d) : copyFileSync(s, d)
  }
}

if (!pkgPath) pkgPath = await findInstalledPkg()
if (!pkgPath) {
  console.error('未找到 @deepseek-ai/dsh-skill-filesystem。在已装 DSH 的目录里运行，或显式传 --pkg <lib/index.js 路径>')
  process.exit(2)
}

const home = mkdtempSync(join(process.env.LOCALAPPDATA || process.env.TMPDIR || '.', 'dsh-smoke-'))
copyDir(SKILLS_DIR, join(home, 'skills'))
const pkgJson = JSON.parse(readFileSync(join(pkgPath, '..', '..', 'package.json'), 'utf8'))
console.log(`被测官方包: ${pkgJson.name}@${pkgJson.version}`)
console.log(`隔离 DSH_HOME: ${home}`)

const { FileSystemSkillProvider } = await import(pathToFileURL(pkgPath).href)
const ctx = { logger: { warn: (...a) => { console.log('  ⚠️ WARN:', ...a); process.exitCode = 1 }, info() {}, debug() {} }, get: () => undefined }
const control = { invalidate() {}, signal: { addEventListener() {}, removeEventListener() {} } }
const provider = new FileSystemSkillProvider(ctx, control, {
  providerName: 'smoke', includeDefaultRoots: true,
  dshHome: home, agentsHome: join(home, '.agents'),
  customSkillDirs: [], watch: false,
})

try {
  const got = await provider.list({ cwd: undefined })
  const list = Array.isArray(got) ? got : got.candidates
  const names = list.map((s) => s.name).sort()
  const onDisk = readdirSync(join(home, 'skills')).filter((d) => d !== '.system')
  const missing = onDisk.filter((d) => !names.includes(d))
  const extra = names.filter((n) => !onDisk.includes(n))
  const badDesc = list.filter((s) => !s.description || !s.description.length)

  console.log(`\n注册技能数: ${names.length} / 磁盘技能目录数: ${onDisk.length}`)
  if (missing.length) { console.error('  ❌ 未注册:', missing.join(', ')); process.exitCode = 1 }
  if (extra.length) { console.error('  ❌ 多余注册:', extra.join(', ')); process.exitCode = 1 }
  if (badDesc.length) { console.error('  ❌ 空 description:', badDesc.map((s) => s.name).join(', ')); process.exitCode = 1 }
  for (const n of names) console.log('  ✅', n)
  if (!process.exitCode) console.log('\n冒烟通过: 全部技能被官方 provider 接受，无解析拒绝')
} finally {
  await provider.dispose()
  rmSync(home, { recursive: true, force: true })
}
process.exit(process.exitCode ?? 0)
