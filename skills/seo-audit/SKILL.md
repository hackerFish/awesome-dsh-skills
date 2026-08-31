---
name: seo-audit
description: 分析一个网站并给出带优先级的 SEO 行动计划时使用：技术 SEO、页面内优化、结构化数据/JSON-LD、E-E-A-T、GEO/AI 概览、本地 SEO/商家资料、外链、电商、hreflang/国际化、站点地图、图片 SEO、内容简报、关键词聚类、排名漂移与 Google API 报告。
whenToUse: 用户要求“做 SEO 审计”“检查网站排名”“优化技术 SEO / schema / E-E-A-T / 本地 SEO”“分析内容质量”“做关键词聚类”时。
---

# SEO 审计（完整工具箱）

## 用法

运行一个完整审计并交付带优先级的行动计划：

- 先 `./seo audit <url>`，再针对影响最大的发现深入
- 用 `./seo <cmd>` 跑单项测量：`technical` `page` `schema` `local` `visual` `sitemap` `content` `hreflang` `backlinks` `cluster` `content-brief` `drift` `google`
- 测量由本地 Python 工具包完成（53 个脚本 + `lib/`），判断由子技能 + Agent 完成

## 关键约定

- 每条建议带 4 个字段：观察 → 依赖 → 失败信号 → 早期指标（字段 2 定顺序，字段 3 是成败判据）
- 先宽后深：用 `./seo audit` 起步，优先处理根因，不优化表象
- 安装：`git clone https://github.com/Haniubub/seo-toolkit && cd seo-toolkit && ./setup.sh`，把技能指过去；若 `./seo doctor` 报错请重试

## 质量门控

- 30+ 地区页 → 警告（60% 唯一内容），50+ → 硬停止
- 不推荐 HowTo 结构化数据（已废弃）；FAQ 富结果自 2026-05-07 撤下，真实问答用 QAPage；Core Web Vitals 用 INP

## 诚实限制

- 无 Google Key：加载耗时仅为实验室估算，无 CrUX/PSI/GSC
- 无第三方索引：无搜索量/外链（DataForSEO/Ahrefs 需各自 Key）
- 扩展（DataForSEO/Firecrawl/Ahrefs/Bing/Banana 等）已移植，需凭据才能运行
